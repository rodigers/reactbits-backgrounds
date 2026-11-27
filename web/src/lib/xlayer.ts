import { createPublicClient, defineChain, fallback, formatEther, formatUnits, http, parseAbi } from 'viem';

export const XLAYER_CHAIN_ID = 196;
export const XLAYER_RPC_URL = 'https://rpc.xlayer.tech';
export const XLAYER_RPC_FALLBACK = 'https://xlayerrpc.okx.com';
export const XLAYER_EXPLORER = 'https://www.oklink.com/xlayer';

export const xLayerMainnet = defineChain({
  id: XLAYER_CHAIN_ID,
  name: 'X Layer Mainnet',
  nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 },
  rpcUrls: {
    default: { http: [XLAYER_RPC_URL] },
  },
  blockExplorers: {
    default: { name: 'OKLink', url: XLAYER_EXPLORER },
  },
});

export const XLAYER_CONTRACTS = {
  processorFactory: '0x1f09DAeFA827f02CBb40967cc91b259763760761' as `0x${string}`,
  containerOpener: '0x536adD8F30f03b69f6fbF29d425A816A0dC50106' as `0x${string}`,
  siteRegistry: '0xd6EFb7adCc9c83dC4924Ad56f6a8E4e969b9ADB6' as `0x${string}`,
  domainBinding: '0x68809Fd2fb343aA57D0aeB7f33Defe477c9666f9' as `0x${string}`,
  deWebHub: '0xe61A9C7213a6Aa616C246a2B569e555B417b25ee' as `0x${string}`,
  usdt0: '0x779Ded0c9e1022225f8E0630b35a9b54bE713736' as `0x${string}`,
} as const;

export const FACTORY_ABI = parseAbi([
  'function cpuCount() view returns (uint256)',
  'function cpuAt(uint256 i) view returns (address)',
  'function isCPU(address cpu) view returns (bool)',
]);

export const PROCESSOR_ABI = parseAbi([
  'function nextId() view returns (uint256)',
  'function circuitInfo(uint256 id) view returns (uint32 nIn, uint32 nOut, uint32 nState, uint32 gateCount)',
  'function netlist(uint256 id) view returns (bytes)',
  'function eval(uint256 id, bytes inputs) view returns (bytes)',
  'function step(uint256 id, bytes state, bytes inputs) view returns (bytes newState, bytes outputs)',
]);

export const DEWEB_HUB_ABI = parseAbi([
  'function endpointOf(address container) view returns (bytes32)',
  'function inboxCount(bytes32 to) view returns (uint256)',
  'function outboxCount(address from) view returns (uint256)',
  'function digestOf(bytes32 ref, bytes payload) pure returns (bytes32)',
]);

export const ERC20_ABI = parseAbi([
  'function balanceOf(address owner) view returns (uint256)',
  'function decimals() view returns (uint8)',
]);

export const xLayerClient = createPublicClient({
  chain: xLayerMainnet,
  transport: fallback([
    http(XLAYER_RPC_URL, { timeout: 10_000, retryCount: 2 }),
    http(XLAYER_RPC_FALLBACK, { timeout: 10_000, retryCount: 2 }),
  ]),
});

export interface LiveXLayerTelemetry {
  blockNumber: number | null;
  cpuCount: number | null;
  gasPriceGwei: string | null;
  rpcHealthy: boolean;
  fetchedAt: number | null;
}

export interface LiveProcessorSummary {
  index: number;
  address: `0x${string}`;
  circuitCount: number;
}

export async function fetchLiveXLayerTelemetry(): Promise<LiveXLayerTelemetry> {
  try {
    const [blockNum, cpuCnt, gasPrice] = await Promise.all([
      xLayerClient.getBlockNumber(),
      xLayerClient.readContract({
        address: XLAYER_CONTRACTS.processorFactory,
        abi: FACTORY_ABI,
        functionName: 'cpuCount',
      }),
      xLayerClient.getGasPrice(),
    ]);
    return {
      blockNumber: Number(blockNum),
      cpuCount: Number(cpuCnt),
      gasPriceGwei: Number(formatUnits(gasPrice, 9)).toFixed(3),
      rpcHealthy: true,
      fetchedAt: Date.now(),
    };
  } catch {
    return {
      blockNumber: null,
      cpuCount: null,
      gasPriceGwei: null,
      rpcHealthy: false,
      fetchedAt: null,
    };
  }
}

export async function fetchWalletBalances(address: `0x${string}`): Promise<{
  okb: string;
  usdt0: string;
}> {
  try {
    const [nativeWei, usdtRaw] = await Promise.all([
      xLayerClient.getBalance({ address }),
      xLayerClient.readContract({
        address: XLAYER_CONTRACTS.usdt0,
        abi: ERC20_ABI,
        functionName: 'balanceOf',
        args: [address],
      }),
    ]);
    return {
      okb: Number(formatEther(nativeWei)).toFixed(4),
      usdt0: Number(formatUnits(usdtRaw, 6)).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    };
  } catch {
    return { okb: '0.0000', usdt0: '0.00' };
  }
}

export async function fetchLiveProcessorsSample(cpuCount: number): Promise<LiveProcessorSummary[]> {
  const indices = Array.from(
    new Set([0, 1, 272, Math.max(0, cpuCount - 2), Math.max(0, cpuCount - 1)])
  ).filter((i) => i < cpuCount);

  const results = await Promise.all(
    indices.map(async (idx) => {
      try {
        const address = await xLayerClient.readContract({
          address: XLAYER_CONTRACTS.processorFactory,
          abi: FACTORY_ABI,
          functionName: 'cpuAt',
          args: [BigInt(idx)],
        });
        const nextId = await xLayerClient.readContract({
          address,
          abi: PROCESSOR_ABI,
          functionName: 'nextId',
        });
        return {
          index: idx,
          address,
          circuitCount: Math.max(0, Number(nextId) - 1),
        };
      } catch {
        return null;
      }
    })
  );
  return results.filter((r): r is LiveProcessorSummary => r !== null);
}

export interface LiveMainnetCircuit {
  processorIndex: number;
  processorAddress: `0x${string}`;
  circuitId: number;
  canonicalName: string;
  nIn: number;
  nOut: number;
  nState: number;
  gateCount: number;
  netlistHex: `0x${string}`;
}

export async function fetchLiveMainnetCircuit(
  processorIndex: number,
  circuitId: number
): Promise<LiveMainnetCircuit> {
  const processorAddress = await xLayerClient.readContract({
    address: XLAYER_CONTRACTS.processorFactory,
    abi: FACTORY_ABI,
    functionName: 'cpuAt',
    args: [BigInt(processorIndex)],
  });

  const [info, netlistHex] = await Promise.all([
    xLayerClient.readContract({
      address: processorAddress,
      abi: PROCESSOR_ABI,
      functionName: 'circuitInfo',
      args: [BigInt(circuitId)],
    }),
    xLayerClient.readContract({
      address: processorAddress,
      abi: PROCESSOR_ABI,
      functionName: 'netlist',
      args: [BigInt(circuitId)],
    }),
  ]);

  return {
    processorIndex,
    processorAddress,
    circuitId,
    canonicalName: `${circuitId}.2.${processorIndex}.tape`,
    nIn: Number(info[0]),
    nOut: Number(info[1]),
    nState: Number(info[2]),
    gateCount: Number(info[3]),
    netlistHex,
  };
}

export async function callLiveMainnetEvalOrStep(
  processorAddress: `0x${string}`,
  circuitId: number,
  nState: number,
  stateHex: `0x${string}`,
  inputHex: `0x${string}`
): Promise<{ outputsHex: `0x${string}`; newStateHex: `0x${string}` }> {
  if (nState === 0) {
    const out = await xLayerClient.readContract({
      address: processorAddress,
      abi: PROCESSOR_ABI,
      functionName: 'eval',
      args: [BigInt(circuitId), inputHex],
    });
    return { outputsHex: out, newStateHex: '0x' };
  }
  const [newStateHex, outputsHex] = await xLayerClient.readContract({
    address: processorAddress,
    abi: PROCESSOR_ABI,
    functionName: 'step',
    args: [BigInt(circuitId), stateHex, inputHex],
  });
  return { outputsHex, newStateHex };
}

export async function queryDeWebHubContainer(container: `0x${string}`) {
  const endpoint = await xLayerClient.readContract({
    address: XLAYER_CONTRACTS.deWebHub,
    abi: DEWEB_HUB_ABI,
    functionName: 'endpointOf',
    args: [container],
  });
  const [inbox, outbox] = await Promise.all([
    xLayerClient.readContract({
      address: XLAYER_CONTRACTS.deWebHub,
      abi: DEWEB_HUB_ABI,
      functionName: 'inboxCount',
      args: [endpoint],
    }),
    xLayerClient.readContract({
      address: XLAYER_CONTRACTS.deWebHub,
      abi: DEWEB_HUB_ABI,
      functionName: 'outboxCount',
      args: [container],
    }),
  ]);
  return {
    container,
    endpoint,
    inboxCount: Number(inbox),
    outboxCount: Number(outbox),
  };
}
