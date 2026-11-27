// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ITapeOutProcessor} from "./interfaces/ITapeOutProcessor.sol";

/// @title SiliconSafeVault
/// @notice Institutional multisig treasury vault gated by an immutable TapeOut TAP-02 NAND/LATCH circuit.
/// @dev Eliminates Bybit-style UI-injection & DELEGATECALL proxy-swap attacks by pinning the
///      expected TAP-02 netlist hash on-chain and stepping the silicon policy circuit prior to execution.
contract SiliconSafeVault {
    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------
    error NotSigner();
    error InvalidThreshold();
    error DuplicateSigner();
    error InvalidSignatureLength();
    error InvalidSignatureS();
    error InvalidSignerOrder();
    error Reentrancy();
    error NetlistIntegrityMismatch(bytes32 expected, bytes32 actual);
    error DelegateCallBlockedBySilicon();
    error VaultFrozenByLatch();
    error SiliconPolicyRejected(uint8 outputMask);
    error ExecutionFailed(bytes returnData);

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------
    event VaultExecuted(
        uint256 indexed nonce,
        address indexed target,
        uint256 value,
        uint8 callType,
        bytes32 indexed txHash,
        bytes newLatchState
    );
    event SiliconPolicyEvaluated(
        uint256 indexed nonce,
        bool allowed,
        uint8 outputMask,
        bytes newLatchState
    );
    event WhitelistUpdated(uint256 indexed nonce, address indexed target, bool allowed);
    event EmergencyFreezeTripped(address indexed caller, bytes newLatchState);
    event EpochResetAndUnfrozen(uint256 indexed nonce, bytes newLatchState);

    // -------------------------------------------------------------------------
    // EIP-712 & EIP-2 Constants
    // -------------------------------------------------------------------------
    uint256 private constant HALF_SECP256K1_N =
        0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0;

    bytes32 public constant DOMAIN_TYPEHASH =
        keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)");
    bytes32 public constant TX_TYPEHASH =
        keccak256(
            "SiliconTx(address to,uint256 value,bytes32 dataHash,uint8 operation,uint16 amountTier,uint256 nonce)"
        );
    bytes32 public constant WHITELIST_TYPEHASH =
        keccak256("WhitelistUpdate(address target,bool allowed,uint256 nonce)");
    bytes32 public constant RESET_TYPEHASH =
        keccak256("ResetEpochAndUnfreeze(uint256 nonce)");

    bytes32 private constant NAME_HASH = keccak256("SiliconSafeVault");
    bytes32 private constant VERSION_HASH = keccak256("1");

    // -------------------------------------------------------------------------
    // Immutable Hardware Binding
    // -------------------------------------------------------------------------
    address public immutable tapeOutProcessor;
    uint256 public immutable policyCircuitId;
    bytes32 public immutable expectedNetlistHash;

    // -------------------------------------------------------------------------
    // Mutable Vault State
    // -------------------------------------------------------------------------
    uint256 private _locked = 1;

    address[] public signers;
    mapping(address => bool) public isSigner;
    uint8 public threshold;
    bool public require3of5;
    uint8 public epochCapTier;
    uint256 public nonce;

    /// @notice Stateful TAP-02 LATCH vector persisted across executions
    bytes public policyLatchState;

    /// @notice On-chain destination whitelist checked by the silicon circuit
    mapping(address => bool) public whitelistedTargets;

    mapping(address => uint8) public signerBitIndex;

    modifier nonReentrant() {
        if (_locked != 1) revert Reentrancy();
        _locked = 2;
        _;
        _locked = 1;
    }

    constructor(
        address _tapeOutProcessor,
        uint256 _policyCircuitId,
        bytes32 _expectedNetlistHash,
        address[] memory _signers,
        uint8 _threshold,
        uint8 _epochCapTier,
        address[] memory _initialWhitelist
    ) {
        if (_signers.length == 0 || _signers.length > 5) revert InvalidThreshold();
        if (_threshold == 0 || _threshold > _signers.length) revert InvalidThreshold();

        tapeOutProcessor = _tapeOutProcessor;
        policyCircuitId = _policyCircuitId;
        expectedNetlistHash = _expectedNetlistHash;
        threshold = _threshold;
        require3of5 = _threshold >= 3;
        epochCapTier = _epochCapTier;

        for (uint256 i = 0; i < _signers.length; i++) {
            address s = _signers[i];
            if (s == address(0) || isSigner[s]) revert DuplicateSigner();
            isSigner[s] = true;
            signerBitIndex[s] = uint8(i);
            signers.push(s);
        }

        for (uint256 i = 0; i < _initialWhitelist.length; i++) {
            whitelistedTargets[_initialWhitelist[i]] = true;
            emit WhitelistUpdated(0, _initialWhitelist[i], true);
        }

        // CompositeTreasuryBIOS uses 9 LATCHes -> ceil(9 / 8) = 2 bytes initialized to 0
        policyLatchState = new bytes(2);
    }

    receive() external payable {}

    function domainSeparator() public view returns (bytes32) {
        return keccak256(abi.encode(DOMAIN_TYPEHASH, NAME_HASH, VERSION_HASH, block.chainid, address(this)));
    }

    function getTxHash(
        address to,
        uint256 value,
        bytes calldata data,
        uint8 operation,
        uint16 amountTier,
        uint256 _nonce
    ) public view returns (bytes32) {
        bytes32 structHash = keccak256(
            abi.encode(TX_TYPEHASH, to, value, keccak256(data), operation, amountTier, _nonce)
        );
        return keccak256(abi.encodePacked("\x19\x01", domainSeparator(), structHash));
    }

    function getWhitelistHash(address target, bool allowed, uint256 _nonce) public view returns (bytes32) {
        bytes32 structHash = keccak256(abi.encode(WHITELIST_TYPEHASH, target, allowed, _nonce));
        return keccak256(abi.encodePacked("\x19\x01", domainSeparator(), structHash));
    }

    function getResetHash(uint256 _nonce) public view returns (bytes32) {
        bytes32 structHash = keccak256(abi.encode(RESET_TYPEHASH, _nonce));
        return keccak256(abi.encodePacked("\x19\x01", domainSeparator(), structHash));
    }

    function getSigners() external view returns (address[] memory) {
        return signers;
    }

    /// @notice Update destination whitelist ONLY with verified M-of-N EIP-712 signer quorum
    function updateWhitelistWithQuorum(
        address target,
        bool allowed,
        bytes calldata packedSignatures
    ) external nonReentrant {
        uint256 currentNonce = nonce;
        bytes32 digest = getWhitelistHash(target, allowed, currentNonce);
        _verifySignaturesAndBuildMask(digest, packedSignatures);
        nonce = currentNonce + 1;
        whitelistedTargets[target] = allowed;
        emit WhitelistUpdated(currentNonce, target, allowed);
    }

    /// @notice Any single signer can immediately trip the sticky LATCH freeze bit (fail-safe emergency brake)
    function tripEmergencyFreeze() external {
        if (!isSigner[msg.sender]) revert NotSigner();
        _verifyNetlistIntegrity();
        bytes memory inputs = _packCompositeInputs(false, true, 0, 0, true, false);
        (bytes memory nextState,) = ITapeOutProcessor(tapeOutProcessor).step(
            policyCircuitId,
            policyLatchState,
            inputs
        );
        policyLatchState = nextState;
        emit EmergencyFreezeTripped(msg.sender, nextState);
    }

    /// @notice Clear sticky freeze LATCH and zero 8-bit epoch accumulator ONLY with M-of-N quorum
    function resetEpochAndUnfreeze(bytes calldata packedSignatures) external nonReentrant {
        _verifyNetlistIntegrity();
        uint256 currentNonce = nonce;
        bytes32 digest = getResetHash(currentNonce);
        uint8 signerMask = _verifySignaturesAndBuildMask(digest, packedSignatures);

        bytes memory inputs = _packCompositeInputs(false, true, 0, signerMask, false, true);
        (bytes memory nextState,) = ITapeOutProcessor(tapeOutProcessor).step(
            policyCircuitId,
            policyLatchState,
            inputs
        );
        nonce = currentNonce + 1;
        policyLatchState = nextState;
        emit EpochResetAndUnfrozen(currentNonce, nextState);
    }

    /// @notice Execute a multisig transaction only if EIP-712 quorum AND TapeOut silicon circuit allow
    /// @param operation 0 = CALL, 1 = DELEGATECALL (blocked at silicon gate level)
    function executeProposal(
        address to,
        uint256 value,
        bytes calldata data,
        uint8 operation,
        uint8 amountTier,
        bytes calldata packedSignatures
    ) external nonReentrant returns (bytes memory result) {
        // 1. Verify TAP-02 Netlist Integrity against pinned hash
        _verifyNetlistIntegrity();

        // 2. Verify EIP-712 Signatures & build 5-bit signer mask for hardware popcount
        uint256 currentNonce = nonce;
        bytes32 txHash = getTxHash(to, value, data, operation, amountTier, currentNonce);
        uint8 signerMask = _verifySignaturesAndBuildMask(txHash, packedSignatures);

        // 3. Evaluate TapeOut TAP-02 Silicon Policy Circuit (LSB-first 26-bit input)
        bool isDelegate = operation == 1;
        bool isWhitelisted = whitelistedTargets[to];
        bytes memory inputs = _packCompositeInputs(
            isDelegate,
            isWhitelisted,
            amountTier,
            signerMask,
            false,
            false
        );

        (bytes memory nextState, bytes memory outputs) = ITapeOutProcessor(tapeOutProcessor).step(
            policyCircuitId,
            policyLatchState,
            inputs
        );

        uint8 outMask = outputs.length > 0 ? uint8(outputs[0]) : 0;
        bool allowExec = (outMask & 0x01) != 0;
        bool errDelegate = (outMask & 0x02) != 0;
        bool errFrozen = (outMask & 0x10) != 0;

        emit SiliconPolicyEvaluated(currentNonce, allowExec, outMask, nextState);

        if (errDelegate) revert DelegateCallBlockedBySilicon();
        if (errFrozen) revert VaultFrozenByLatch();
        if (!allowExec) revert SiliconPolicyRejected(outMask);

        // 4. Commit sequential LATCH state & increment nonce before external call (CEI)
        policyLatchState = nextState;
        nonce = currentNonce + 1;

        // 5. Execute CALL (DELEGATECALL is impossible past step 3)
        bool ok;
        (ok, result) = to.call{value: value}(data);
        if (!ok) revert ExecutionFailed(result);

        emit VaultExecuted(currentNonce, to, value, operation, txHash, nextState);
    }

    function _verifyNetlistIntegrity() internal view {
        bytes memory liveNetlist = ITapeOutProcessor(tapeOutProcessor).netlist(policyCircuitId);
        bytes32 actual = keccak256(liveNetlist);
        if (actual != expectedNetlistHash) {
            revert NetlistIntegrityMismatch(expectedNetlistHash, actual);
        }
    }

    function _verifySignaturesAndBuildMask(bytes32 digest, bytes calldata sigs)
        internal
        view
        returns (uint8 mask)
    {
        if (sigs.length < uint256(threshold) * 65 || sigs.length % 65 != 0) {
            revert InvalidSignatureLength();
        }
        uint256 count = sigs.length / 65;
        address lastSigner = address(0);
        uint256 validCount = 0;

        for (uint256 i = 0; i < count; i++) {
            uint256 offset = i * 65;
            bytes32 r;
            bytes32 s;
            uint8 v;
            assembly {
                r := calldataload(add(sigs.offset, offset))
                s := calldataload(add(sigs.offset, add(offset, 32)))
                v := byte(0, calldataload(add(sigs.offset, add(offset, 64))))
            }
            if (uint256(s) > HALF_SECP256K1_N) revert InvalidSignatureS();
            if (v < 27) v += 27;
            address recovered = ecrecover(digest, v, r, s);
            if (recovered == address(0) || !isSigner[recovered]) revert NotSigner();
            if (recovered <= lastSigner) revert InvalidSignerOrder();
            lastSigner = recovered;
            mask |= uint8(1 << signerBitIndex[recovered]);
            validCount++;
        }
        if (validCount < threshold) revert InvalidThreshold();
    }

    /// @dev Packs 26 bits LSB-first per TAP-02 §5 for CompositeTreasuryBIOS:
    ///   [0] isDelegateCall, [1] isWhitelisted, [2..9] txAmount, [10..17] epochCap,
    ///   [18..22] signerMask, [23] require3of5, [24] triggerFreeze, [25] resetEpochOrUnfreeze
    function _packCompositeInputs(
        bool isDelegateCall,
        bool isWhitelisted,
        uint8 txAmountTier,
        uint8 signerMask,
        bool triggerFreeze,
        bool resetEpochOrUnfreeze
    ) internal view returns (bytes memory buf) {
        uint256 bits = 0;
        if (isDelegateCall) bits |= (1 << 0);
        if (isWhitelisted) bits |= (1 << 1);
        bits |= (uint256(txAmountTier) << 2);
        bits |= (uint256(epochCapTier) << 10);
        bits |= (uint256(signerMask & 0x1f) << 18);
        if (require3of5) bits |= (1 << 23);
        if (triggerFreeze) bits |= (1 << 24);
        if (resetEpochOrUnfreeze) bits |= (1 << 25);

        buf = new bytes(4);
        buf[0] = bytes1(uint8(bits & 0xff));
        buf[1] = bytes1(uint8((bits >> 8) & 0xff));
        buf[2] = bytes1(uint8((bits >> 16) & 0xff));
        buf[3] = bytes1(uint8((bits >> 24) & 0xff));
    }
}
