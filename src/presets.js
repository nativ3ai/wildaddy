export const ATTESTATION_ENDPOINTS = {
  mainnet: 'https://iris-api.circle.com/v1/attestations/',
  testnet: 'https://iris-api-sandbox.circle.com/v1/attestations/'
};

// Circle docs used for these facts:
// - CCTP V1 EVM contracts/domains
// - USDC contract addresses
// Official refs:
// https://developers.circle.com/cctp/v1/evm-smart-contracts
// https://developers.circle.com/stablecoins/usdc-contract-addresses
export const CCTP_V1_PRESETS = {
  mainnet: {
    ethereum: {
      domain: 0,
      usdc: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
      tokenMessenger: '0xBd3fa81B58Ba92a82136038B25aDec7066af3155',
      messageTransmitter: '0x0a992d191DEeC32aFe36203Ad87D7d289a738F81'
    },
    avalanche: {
      domain: 1,
      usdc: '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E',
      tokenMessenger: '0x6B25532e1060CE10cc3B0A99e5683b91BFDe6982',
      messageTransmitter: '0x8186359aF5F57FbB40c6b14A588d2A59C0C29880'
    },
    optimism: {
      domain: 2,
      usdc: '0x0b2c639c533813f4aa9d7837caf62653d097ff85',
      tokenMessenger: '0x2B4069517957735bE00ceE0fadAE88a26365528f',
      messageTransmitter: '0x4D41f22c5a0e5c74090899E5a8Fb597a8842b3e8'
    },
    arbitrum: {
      domain: 3,
      usdc: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
      tokenMessenger: '0x19330d10D9Cc8751218eaf51E8885D058642E08A',
      messageTransmitter: '0xC30362313FBBA5cf9163F0bb16a0e01f01A896ca'
    },
    base: {
      domain: 6,
      usdc: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
      tokenMessenger: '0x1682Ae6375C4E4A97e4B583BC394c861A46D8962',
      messageTransmitter: '0xAD09780d193884d503182aD4588450C416D6F9D4'
    },
    polygon: {
      domain: 7,
      usdc: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',
      tokenMessenger: '0x9daF8c91AEFAE50b9c0E69629D3F6Ca40cA3B3FE',
      messageTransmitter: '0xF3be9355363857F3e001be68856A2f96b4C39Ba9'
    }
  },
  testnet: {
    sepolia: {
      domain: 0,
      usdc: '0x1c7d4b196cb0c7b01d743fbc6116a902379c7238',
      tokenMessenger: '0x9f3B8679c73C2Fef8b59B4f3444d4e156fb70AA5',
      messageTransmitter: '0x7865fAfC2db2093669d92c0F33AeEF291086BEFD'
    },
    avalancheFuji: {
      domain: 1,
      usdc: '0x5425890298aed601595a70AB815c96711a31Bc65',
      tokenMessenger: '0xeb08f243E5d3FCFF26A9E38Ae5520A669f4019d0',
      messageTransmitter: '0xa9f874c0f5A8897cDC2a5f6881b4457E37eAd3Ca'
    },
    optimismSepolia: {
      domain: 2,
      usdc: '0x5fd84259d66Cd46123540766Be93DFE6D43130D7',
      tokenMessenger: '0x9f3B8679c73C2Fef8b59B4f3444d4e156fb70AA5',
      messageTransmitter: '0x7865fAfC2db2093669d92c0F33AeEF291086BEFD'
    },
    arbitrumSepolia: {
      domain: 3,
      usdc: '0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d',
      tokenMessenger: '0x9f3B8679c73C2Fef8b59B4f3444d4e156fb70AA5',
      messageTransmitter: '0x7865fAfC2db2093669d92c0F33AeEF291086BEFD'
    },
    baseSepolia: {
      domain: 6,
      usdc: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
      tokenMessenger: '0x9f3B8679c73C2Fef8b59B4f3444d4e156fb70AA5',
      messageTransmitter: '0x7865fAfC2db2093669d92c0F33AeEF291086BEFD'
    },
    polygonAmoy: {
      domain: 7,
      usdc: '0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582',
      tokenMessenger: '0x9f3B8679c73C2Fef8b59B4f3444d4e156fb70AA5',
      messageTransmitter: '0x7865fAfC2db2093669d92c0F33AeEF291086BEFD'
    }
  }
};

export function listPresetChains(network) {
  return Object.keys(CCTP_V1_PRESETS[network] || {});
}

export function presetRoute({ network, srcChain, dstChain, amount, srcRpc, dstRpc }) {
  const source = CCTP_V1_PRESETS[network]?.[srcChain];
  const destination = CCTP_V1_PRESETS[network]?.[dstChain];
  if (!source) {
    throw new Error(`unknown ${network} source chain preset: ${srcChain}`);
  }
  if (!destination) {
    throw new Error(`unknown ${network} destination chain preset: ${dstChain}`);
  }
  return {
    name: `${network}:${srcChain}-to-${dstChain}`,
    network,
    srcChain,
    dstChain,
    srcRpc,
    dstRpc,
    amount,
    srcUsdc: source.usdc,
    srcTokenMessenger: source.tokenMessenger,
    srcMessageTransmitter: source.messageTransmitter,
    dstMessageTransmitter: destination.messageTransmitter,
    dstDomain: destination.domain,
    attestationEndpoint: ATTESTATION_ENDPOINTS[network]
  };
}
