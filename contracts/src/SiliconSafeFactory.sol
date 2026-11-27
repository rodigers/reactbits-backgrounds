// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {SiliconSafeVault} from "./SiliconSafeVault.sol";
import {ITapeOutFactory} from "./interfaces/ITapeOutFactory.sol";
import {ITapeOutProcessor} from "./interfaces/ITapeOutProcessor.sol";

/// @title SiliconSafeFactory
/// @notice Deploys institutional SiliconSafeVault instances bound to verified TapeOut Processors on X Layer.
contract SiliconSafeFactory {
    error ProcessorNotRegistered(address processor);
    error NetlistHashMismatch(bytes32 expected, bytes32 actual);

    event VaultCreated(
        address indexed vault,
        address indexed creator,
        address indexed tapeOutProcessor,
        uint256 policyCircuitId,
        bytes32 netlistHash,
        uint8 threshold
    );

    address public immutable tapeOutFactory;
    address public immutable referenceProcessor;
    address[] public allVaults;

    constructor(address _tapeOutFactory, address _referenceProcessor) {
        tapeOutFactory = _tapeOutFactory;
        referenceProcessor = _referenceProcessor;
    }

    function vaultCount() external view returns (uint256) {
        return allVaults.length;
    }

    function createVault(
        address tapeOutProcessor,
        uint256 policyCircuitId,
        bytes32 expectedNetlistHash,
        address[] calldata signers,
        uint8 threshold,
        uint8 epochCapTier,
        address[] calldata initialWhitelist
    ) external returns (address vault) {
        if (
            tapeOutProcessor != referenceProcessor &&
            !ITapeOutFactory(tapeOutFactory).isCPU(tapeOutProcessor)
        ) {
            revert ProcessorNotRegistered(tapeOutProcessor);
        }
        bytes memory nl = ITapeOutProcessor(tapeOutProcessor).netlist(policyCircuitId);
        bytes32 actual = keccak256(nl);
        if (actual != expectedNetlistHash) {
            revert NetlistHashMismatch(expectedNetlistHash, actual);
        }

        SiliconSafeVault deployed = new SiliconSafeVault(
            tapeOutProcessor,
            policyCircuitId,
            expectedNetlistHash,
            signers,
            threshold,
            epochCapTier,
            initialWhitelist
        );
        vault = address(deployed);
        allVaults.push(vault);
        emit VaultCreated(vault, msg.sender, tapeOutProcessor, policyCircuitId, expectedNetlistHash, threshold);
    }
}
