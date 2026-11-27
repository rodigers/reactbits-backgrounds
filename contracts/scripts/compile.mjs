import fs from 'node:fs';
import path from 'node:path';
import solc from 'solc';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'artifacts');

function collectSources(dir, prefix = '') {
  const sources = {};
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      Object.assign(sources, collectSources(full, rel));
    } else if (entry.name.endsWith('.sol')) {
      sources[rel] = { content: fs.readFileSync(full, 'utf8') };
    }
  }
  return sources;
}

const sources = collectSources(SRC);
const input = {
  language: 'Solidity',
  sources,
  settings: {
    viaIR: true,
    optimizer: { enabled: true, runs: 200 },
    evmVersion: 'paris',
    outputSelection: {
      '*': {
        '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object'],
      },
    },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));

let errors = 0;
if (output.errors) {
  for (const err of output.errors) {
    console.log(err.formattedMessage);
    if (err.severity === 'error') errors++;
  }
}
if (errors > 0) {
  process.exit(1);
}

fs.mkdirSync(OUT, { recursive: true });
const summary = [];
for (const [file, contracts] of Object.entries(output.contracts ?? {})) {
  for (const [name, artifact] of Object.entries(contracts)) {
    const outFile = path.join(OUT, `${name}.json`);
    const payload = {
      contractName: name,
      sourceName: file,
      abi: artifact.abi,
      bytecode: '0x' + (artifact.evm?.bytecode?.object ?? ''),
    };
    fs.writeFileSync(outFile, JSON.stringify(payload, null, 2));
    summary.push({ name, file, bytecodeBytes: (payload.bytecode.length - 2) / 2 });
  }
}

console.log('Compiled Solidity artifacts (solc 0.8.28):');
for (const item of summary) {
  console.log(`  ${item.name.padEnd(22)} (${item.file}) -> ${item.bytecodeBytes} bytes`);
}
