// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title ITapeOutFactory — X Layer Processor Factory (0x1f09DAeFA827f02CBb40967cc91b259763760761)
interface ITapeOutFactory {
    function cpuCount() external view returns (uint256);
    function cpuAt(uint256 i) external view returns (address);
    function isCPU(address cpu) external view returns (bool);
}
