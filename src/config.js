import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function defaultHome() {
  return process.env.WILDADDY_HOME || path.join(os.homedir(), '.wildaddy');
}

export function resolveHome(home) {
  return path.resolve(home || defaultHome());
}

export function pathsFor(home) {
  const root = resolveHome(home);
  return {
    root,
    config: path.join(root, 'config.json'),
    env: path.join(root, '.env'),
    secret: path.join(root, '.secret'),
    keystore: path.join(root, 'keystore.json'),
    vendor: path.join(root, 'vendor'),
    relay: path.join(root, 'vendor', 'agentic-commerce-relay')
  };
}

export function ensureHome(home) {
  const paths = pathsFor(home);
  fs.mkdirSync(paths.root, { recursive: true });
  return paths;
}

export function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export function writeJson(file, payload) {
  fs.writeFileSync(file, JSON.stringify(payload, null, 2) + '\n');
}

export function chmod600(file) {
  try {
    fs.chmodSync(file, 0o600);
  } catch {
  }
}

export function loadConfig(home) {
  const paths = pathsFor(home);
  if (!fs.existsSync(paths.config)) {
    throw new Error(`wildaddy config missing at ${paths.config}; run 'wildaddy init' first`);
  }
  return readJson(paths.config);
}

export function saveConfig(home, config) {
  const paths = ensureHome(home);
  writeJson(paths.config, config);
  chmod600(paths.config);
  return paths;
}

export function writeEnv(home, config) {
  const paths = pathsFor(home);
  const envText = [
    `WILDADDY_HOME=${paths.root}`,
    `WILDADDY_ADDRESS=${config.address}`,
    `WILDADDY_CHAIN=${config.chain}`,
    `WILDADDY_NETWORK=${config.network}`,
    `WILDADDY_KEYSTORE_PATH=${paths.keystore}`,
    `WILDADDY_SECRET_PATH=${paths.secret}`,
    `WILDADDY_RELAY_PATH=${config.relay?.path || paths.relay}`,
    config.rpcUrl ? `WILDADDY_RPC_URL=${config.rpcUrl}` : null
  ].filter(Boolean).join('\n') + '\n';
  fs.writeFileSync(paths.env, envText);
  chmod600(paths.env);
}
