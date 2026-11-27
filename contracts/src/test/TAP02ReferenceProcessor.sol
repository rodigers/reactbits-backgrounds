// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ITapeOutProcessor} from "../interfaces/ITapeOutProcessor.sol";
import {ITapeOutFactory} from "../interfaces/ITapeOutFactory.sol";

/// @title TAP02ReferenceProcessor
/// @notice Exact in-Solidity TAP-02 (§2-§5) NAND + LATCH evaluator used by local EVM unit tests
///         to execute real compiled SiliconSafe TAP-02 binary netlists inside the EVM.
contract TAP02ReferenceProcessor is ITapeOutProcessor {
    struct StoredCircuit {
        bytes data;
        uint32 nIn;
        uint32 nOut;
        uint32 nState;
        uint32 gateCount;
    }

    uint256 private _nextId = 1;
    mapping(uint256 => StoredCircuit) private _circuits;

    function nextId() external view returns (uint256) {
        return _nextId;
    }

    function circuitInfo(uint256 id)
        external
        view
        returns (uint32 nIn, uint32 nOut, uint32 nState, uint32 gateCount)
    {
        StoredCircuit storage c = _circuits[id];
        require(c.nOut > 0, "no circuit");
        return (c.nIn, c.nOut, c.nState, c.gateCount);
    }

    function netlist(uint256 id) external view returns (bytes memory) {
        StoredCircuit storage c = _circuits[id];
        require(c.nOut > 0, "no circuit");
        return c.data;
    }

    function tapeout(bytes calldata netlist_, uint32 nIn, uint32 nOut)
        external
        payable
        returns (uint256 id)
    {
        require(nOut > 0, "no outputs");
        uint256 pos = 0;
        uint32 nState = 0;
        uint32 gates = 0;
        while (pos < netlist_.length) {
            uint8 op = uint8(netlist_[pos++]);
            if (op == 0x00) {
                pos += 6;
                gates++;
            } else if (op == 0x01) {
                pos += 3;
                nState++;
                gates++;
            } else {
                revert("unsupported op in local test vm");
            }
        }
        id = _nextId++;
        _circuits[id] = StoredCircuit({
            data: netlist_,
            nIn: nIn,
            nOut: nOut,
            nState: nState,
            gateCount: gates
        });
    }

    function eval(uint256 id, bytes calldata inputs) external view returns (bytes memory) {
        StoredCircuit storage c = _circuits[id];
        require(c.nOut > 0, "no circuit");
        require(c.nState == 0, "has latch: use step");
        (, bytes memory out) = _runBeat(c, new bytes(0), inputs);
        return out;
    }

    function step(uint256 id, bytes calldata state, bytes calldata inputs)
        external
        view
        returns (bytes memory newState, bytes memory outputs)
    {
        StoredCircuit storage c = _circuits[id];
        require(c.nOut > 0, "no circuit");
        return _runBeat(c, state, inputs);
    }

    function beat(address, uint256, bytes calldata) external pure {
        revert("use step");
    }

    function _runBeat(StoredCircuit storage c, bytes memory state, bytes calldata inputs)
        internal
        view
        returns (bytes memory newState, bytes memory outputs)
    {
        bytes memory nl = c.data;
        uint256 totalSigs = 2 + uint256(c.nIn) + uint256(c.gateCount);
        uint8[] memory sigs = new uint8[](totalSigs);
        sigs[0] = 0;
        sigs[1] = 1;

        for (uint256 i = 0; i < c.nIn; i++) {
            uint256 byteIdx = i >> 3;
            if (byteIdx < inputs.length) {
                sigs[2 + i] = (uint8(inputs[byteIdx]) >> (i & 7)) & 1;
            }
        }

        uint256[] memory latchD = new uint256[](c.nState);
        uint256 pos = 0;
        uint256 sigCursor = 2 + uint256(c.nIn);
        uint256 stateCursor = 0;

        while (pos < nl.length) {
            uint8 op = uint8(nl[pos++]);
            if (op == 0x00) {
                uint256 a = (uint256(uint8(nl[pos])) << 16) | (uint256(uint8(nl[pos + 1])) << 8) | uint256(uint8(nl[pos + 2]));
                uint256 b = (uint256(uint8(nl[pos + 3])) << 16) | (uint256(uint8(nl[pos + 4])) << 8) | uint256(uint8(nl[pos + 5]));
                pos += 6;
                sigs[sigCursor++] = 1 - (sigs[a] & sigs[b]);
            } else if (op == 0x01) {
                uint256 d = (uint256(uint8(nl[pos])) << 16) | (uint256(uint8(nl[pos + 1])) << 8) | uint256(uint8(nl[pos + 2]));
                pos += 3;
                uint256 byteIdx = stateCursor >> 3;
                uint8 prev = byteIdx < state.length ? (uint8(state[byteIdx]) >> (stateCursor & 7)) & 1 : 0;
                sigs[sigCursor++] = prev;
                latchD[stateCursor++] = d;
            }
        }

        newState = new bytes((uint256(c.nState) + 7) / 8);
        for (uint256 i = 0; i < c.nState; i++) {
            if (sigs[latchD[i]] == 1) {
                newState[i >> 3] = bytes1(uint8(newState[i >> 3]) | uint8(1 << (i & 7)));
            }
        }

        outputs = new bytes((uint256(c.nOut) + 7) / 8);
        uint256 outStart = totalSigs - uint256(c.nOut);
        for (uint256 i = 0; i < c.nOut; i++) {
            if (sigs[outStart + i] == 1) {
                outputs[i >> 3] = bytes1(uint8(outputs[i >> 3]) | uint8(1 << (i & 7)));
            }
        }
    }
}

contract MockTapeOutFactory is ITapeOutFactory {
    address[] private _cpus;
    mapping(address => bool) public isCPU;

    function registerCPU(address cpu) external {
        if (!isCPU[cpu]) {
            isCPU[cpu] = true;
            _cpus.push(cpu);
        }
    }

    function cpuCount() external view returns (uint256) {
        return _cpus.length;
    }

    function cpuAt(uint256 i) external view returns (address) {
        return _cpus[i];
    }
}
