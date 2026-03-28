import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { initWallet } from '../src/wallet.js';
import { addRoute, listRoutes } from '../src/relay.js';

function tmpHome() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'wildaddy-'));
}

test('initWallet creates address and env files', async () => {
  const home = tmpHome();
  const result = await initWallet({ home, chain: 'base', network: 'mainnet', rpcUrl: 'https://rpc.example' });
  assert.equal(result.created, true);
  assert.match(result.config.address, /^0x[0-9a-fA-F]{40}$/);
  assert.ok(fs.existsSync(path.join(home, 'keystore.json')));
  assert.ok(fs.existsSync(path.join(home, '.secret')));
  assert.ok(fs.existsSync(path.join(home, '.env')));
});

test('route registry persists entries', async () => {
  const home = tmpHome();
  await initWallet({ home, chain: 'base', network: 'mainnet' });
  addRoute(home, {
    name: 'demo',
    srcRpc: 'https://src.example',
    dstRpc: 'https://dst.example',
    amount: '1000000',
    dstDomain: 7
  });
  const routes = listRoutes(home);
  assert.equal(routes.demo.dstDomain, 7);
  assert.equal(routes.demo.amount, '1000000');
});
