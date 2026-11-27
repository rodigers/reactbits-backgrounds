// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IDeWebHub} from "./interfaces/IDeWebHub.sol";

/// @title SiliconSafeHerald
/// @notice Coordinates TapeSend (DeWebHub) encrypted proposal & signature relays for SiliconSafe vaults.
contract SiliconSafeHerald {
    error Unauthorized();

    event EncryptedProposalRelayed(
        address indexed vault,
        bytes32 indexed recipientEndpoint,
        bytes32 indexed proposalRef,
        bytes32 digest
    );

    address public immutable deWebHub;
    address public immutable admin;
    mapping(address => bool) public authorizedRelayers;

    constructor(address _deWebHub, address _admin) {
        deWebHub = _deWebHub;
        admin = _admin;
        authorizedRelayers[_admin] = true;
    }

    function setRelayer(address relayer, bool allowed) external {
        if (msg.sender != admin) revert Unauthorized();
        authorizedRelayers[relayer] = allowed;
    }

    /// @notice Broadcasts an X25519+XChaCha20Poly1305 sealed EIP-712 proposal bundle via DeWebHub
    function relayEncryptedProposal(
        address vault,
        address circuits,
        uint256 tokenId,
        bytes32 toEndpoint,
        bytes32 proposalRef,
        bytes calldata sealedPayload
    ) external {
        if (!authorizedRelayers[msg.sender]) revert Unauthorized();
        IDeWebHub(deWebHub).send(circuits, tokenId, toEndpoint, proposalRef, sealedPayload);
        bytes32 digest = IDeWebHub(deWebHub).digestOf(proposalRef, sealedPayload);
        emit EncryptedProposalRelayed(vault, toEndpoint, proposalRef, digest);
    }
}
