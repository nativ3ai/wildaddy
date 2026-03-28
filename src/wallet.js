import crypto from 'node:crypto';
import fs from 'node:fs';
import { ethers } from 'ethers';
import { chmod600, ensureHome, loadConfig, pathsFor, saveConfig, writeEnv } from './config.js';

const ERC20_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)'
];

export async function initWallet({ home, chain, network, rpcUrl }) {
  const paths = ensureHome(home);
  if (fs.existsSync(paths.keystore) && fs.existsSync(paths.secret) && fs.existsSync(paths.config)) {
    const config = loadConfig(home);
    writeEnv(home, config);
    return { created: false, config, paths };
  }
  const secret = crypto.randomBytes(32).toString('hex');
  const wallet = ethers.Wallet.createRandom();
  const encryptedJson = await wallet.encrypt(secret);
  fs.writeFileSync(paths.secret, secret + '\n');
  chmod600(paths.secret);
  fs.writeFileSync(paths.keystore, encryptedJson + '\n');
  chmod600(paths.keystore);
  const config = {
    version: 1,
    address: wallet.address,
    chain: chain || 'base',
    network: network || 'mainnet',
    rpcUrl: rpcUrl || null,
    createdAt: new Date().toISOString(),
    relay: {
      repo: 'https://github.com/nativ3ai/agentic-commerce-relay.git',
      path: paths.relay
    },
    routes: {}
  };
  saveConfig(home, config);
  writeEnv(home, config);
  return { created: true, config, paths };
}

export async function unlockWallet(home) {
  const paths = pathsFor(home);
  const secret = fs.readFileSync(paths.secret, 'utf8').trim();
  const encryptedJson = fs.readFileSync(paths.keystore, 'utf8');
  return ethers.Wallet.fromEncryptedJson(encryptedJson, secret);
}

export async function providerFor(home, rpcUrl) {
  const config = loadConfig(home);
  const endpoint = rpcUrl || config.rpcUrl;
  if (!endpoint) {
    throw new Error('missing RPC URL; pass --rpc-url or set it in the Wildaddy config');
  }
  return new ethers.JsonRpcProvider(endpoint);
}

export async function walletWithProvider(home, rpcUrl) {
  const wallet = await unlockWallet(home);
  const provider = await providerFor(home, rpcUrl);
  return wallet.connect(provider);
}

export async function nativeBalance(home, rpcUrl) {
  const wallet = await unlockWallet(home);
  const provider = await providerFor(home, rpcUrl);
  const balance = await provider.getBalance(wallet.address);
  return {
    address: wallet.address,
    wei: balance.toString(),
    formatted: ethers.formatEther(balance)
  };
}

export async function tokenBalance(home, rpcUrl, tokenAddress, decimalsHint) {
  const wallet = await unlockWallet(home);
  const provider = await providerFor(home, rpcUrl);
  const token = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
  const [balance, symbol, decimals] = await Promise.all([
    token.balanceOf(wallet.address),
    token.symbol().catch(() => 'TOKEN'),
    token.decimals().catch(() => decimalsHint ?? 6)
  ]);
  return {
    address: wallet.address,
    token: tokenAddress,
    symbol,
    raw: balance.toString(),
    decimals,
    formatted: ethers.formatUnits(balance, decimals)
  };
}

export async function sendNative(home, rpcUrl, to, amountEth) {
  const wallet = await walletWithProvider(home, rpcUrl);
  const tx = await wallet.sendTransaction({ to, value: ethers.parseEther(amountEth) });
  const receipt = await tx.wait();
  return { txHash: receipt.hash, to, amount: amountEth, asset: 'native' };
}

export async function sendToken(home, rpcUrl, tokenAddress, to, amount, decimalsHint) {
  const wallet = await walletWithProvider(home, rpcUrl);
  const token = new ethers.Contract(tokenAddress, ERC20_ABI, wallet);
  const decimals = Number(await token.decimals().catch(() => decimalsHint ?? 6));
  const parsed = ethers.parseUnits(amount, decimals);
  const tx = await token.transfer(to, parsed);
  const receipt = await tx.wait();
  const symbol = await token.symbol().catch(() => 'TOKEN');
  return {
    txHash: receipt.hash,
    to,
    amount,
    raw: parsed.toString(),
    token: tokenAddress,
    symbol,
    decimals,
    asset: 'erc20'
  };
}

export async function signMessage(home, message) {
  const wallet = await unlockWallet(home);
  return {
    address: wallet.address,
    message,
    signature: await wallet.signMessage(message)
  };
}

export async function exportPrivateKey(home) {
  const wallet = await unlockWallet(home);
  return {
    address: wallet.address,
    privateKey: wallet.privateKey
  };
}
