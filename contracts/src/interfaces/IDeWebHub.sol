// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title IDeWebHub — TapeSend Encrypted Messaging Hub (0xe61A9C7213a6Aa616C246a2B569e555B417b25ee)
interface IDeWebHub {
    struct KeyRecord {
        bytes32 key;
        address holder;
        uint64 chains;
        uint32 version;
        uint16 keyIndex;
        uint8 suite;
    }

    struct Entry {
        address from;
        bytes32 ref;
        bytes32 digest;
        uint64 timestamp;
        uint64 blockNumber;
    }

    struct OutEntry {
        bytes32 to;
        bytes32 ref;
        bytes32 digest;
        uint64 timestamp;
        uint64 blockNumber;
    }

    struct KeyView {
        address container;
        bytes32 endpoint;
        address holder;
        address current;
        bool usable;
        bytes32 key;
        uint64 chains;
        uint32 version;
        uint16 keyIndex;
        uint8 suite;
    }

    function send(address circuits, uint256 tokenId, bytes32 to, bytes32 ref, bytes calldata payload) external;
    function publishKey(address circuits, uint256 tokenId, uint8 suite, uint16 keyIndex, bytes32 key, uint64 chains) external;
    function revokeKey(address circuits, uint256 tokenId) external;
    function inboxCount(bytes32 to) external view returns (uint256);
    function inboxPage(bytes32 to, uint256 start, uint256 n) external view returns (Entry[] memory page);
    function outboxCount(address from) external view returns (uint256);
    function outboxPage(address from, uint256 start, uint256 n) external view returns (OutEntry[] memory page);
    function digestOf(bytes32 ref, bytes calldata payload) external pure returns (bytes32);
    function endpointOf(address container) external view returns (bytes32);
    function accountOf(address circuits, uint256 tokenId) external view returns (address);
    function keyOf(address container) external view returns (KeyRecord memory);
    function keyFor(address circuits, uint256 tokenId) external view returns (KeyView memory);
}
