import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { loadConfig, pathsFor, saveConfig, writeEnv } from './config.js';
import { exportPrivateKey } from './wallet.js';

function run(cmd, args, options = {}) {
  const result = spawnSync(cmd, args, { stdio: 'pipe', encoding: 'utf8', ...options });
  if (result.status !== 0) {
    throw new Error((result.stderr || result.stdout || `${cmd} failed`).trim());
  }
  return result.stdout.trim();
}

export function installRelay(home, relayPath) {
  const config = loadConfig(home);
  const paths = pathsFor(home);
  const target = path.resolve(relayPath || config.relay?.path || paths.relay);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (!fs.existsSync(target)) {
    run('git', ['clone', '--depth', '1', config.relay?.repo || 'https://github.com/nativ3ai/agentic-commerce-relay.git', target]);
  }
  run('npm', ['install'], { cwd: target });
  patchRelayForEndpoint(target);
  config.relay = { ...(config.relay || {}), path: target };
  saveConfig(home, config);
  writeEnv(home, config);
  return { relayPath: target };
}

function patchRelayForEndpoint(relayPath) {
  const script = path.join(relayPath, 'scripts', 'cctp-bridge.js');
  if (!fs.existsSync(script)) {
    return;
  }
  const source = fs.readFileSync(script, 'utf8');
  if (source.includes('process.env.ATTESTATION_ENDPOINT ||')) {
    return;
  }
  const patched = source.replace(
    "const ATTESTATION_ENDPOINT = 'https://iris-api-sandbox.circle.com/v1/attestations/';",
    "const ATTESTATION_ENDPOINT = process.env.ATTESTATION_ENDPOINT || 'https://iris-api-sandbox.circle.com/v1/attestations/';"
  );
  if (patched !== source) {
    fs.writeFileSync(script, patched);
  }
}

export function addRoute(home, route) {
  const config = loadConfig(home);
  config.routes = config.routes || {};
  config.routes[route.name] = route;
  saveConfig(home, config);
  writeEnv(home, config);
  return route;
}

export function listRoutes(home) {
  const config = loadConfig(home);
  return config.routes || {};
}

export async function bridgeCctp(home, routeName, overrides = {}) {
  const config = loadConfig(home);
  const route = routeName ? config.routes?.[routeName] : null;
  const resolved = { ...(route || {}), ...overrides };
  const relayPath = path.resolve(resolved.relayPath || config.relay?.path || pathsFor(home).relay);
  const script = path.join(relayPath, 'scripts', 'cctp-bridge.js');
  if (!fs.existsSync(script)) {
    throw new Error(`agentic-commerce-relay not installed at ${relayPath}; run 'wildaddy relay-install' first`);
  }
  const wallet = await exportPrivateKey(home);
  const env = {
    ...process.env,
    PRIVATE_KEY: wallet.privateKey,
    SRC_RPC: resolved.srcRpc,
    DST_RPC: resolved.dstRpc,
    AMOUNT: resolved.amount,
    SRC_USDC: resolved.srcUsdc,
    SRC_TOKEN_MESSENGER: resolved.srcTokenMessenger,
    SRC_MESSAGE_TRANSMITTER: resolved.srcMessageTransmitter,
    DST_MESSAGE_TRANSMITTER: resolved.dstMessageTransmitter,
    DST_DOMAIN: resolved.dstDomain ? String(resolved.dstDomain) : undefined,
    ATTESTATION_ENDPOINT: resolved.attestationEndpoint,
    SKIP_APPROVE: resolved.skipApprove ? '1' : undefined
  };
  if (!env.SRC_RPC || !env.DST_RPC || !env.AMOUNT) {
    throw new Error('bridge-cctp needs src/dst RPCs and amount; configure a route or pass flags');
  }
  const result = spawnSync('node', [script], { cwd: relayPath, env, encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error((result.stderr || result.stdout || 'bridge failed').trim());
  }
  const lines = result.stdout.trim().split(/\n+/).filter(Boolean);
  const lastJson = [...lines].reverse().find((line) => line.trim().startsWith('{'));
  return {
    relayPath,
    route: routeName || null,
    rawOutput: result.stdout.trim(),
    receipt: lastJson ? JSON.parse(lastJson) : null
  };
}
