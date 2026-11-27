// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title ITapeOutProcessor — TAP-02 §6 On-Chain Netlist Evaluator Interface
interface ITapeOutProcessor {
    function nextId() external view returns (uint256);

    function circuitInfo(uint256 id)
        external
        view
        returns (uint32 nIn, uint32 nOut, uint32 nState, uint32 gateCount);

    function netlist(uint256 id) external view returns (bytes memory);

    function eval(uint256 id, bytes calldata inputs) external view returns (bytes memory);

    function step(uint256 id, bytes calldata state, bytes calldata inputs)
        external
        view
        returns (bytes memory newState, bytes memory outputs);

    function beat(address cpu, uint256 id, bytes calldata inputs) external;

    function tapeout(bytes calldata netlist_, uint32 nIn, uint32 nOut)
        external
        payable
        returns (uint256 id);
}
