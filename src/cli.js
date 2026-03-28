import { Command } from 'commander';
import { initWallet, nativeBalance, tokenBalance, sendNative, sendToken, signMessage, exportPrivateKey } from './wallet.js';
import { addRoute, bridgeCctp, installRelay, listRoutes } from './relay.js';
import { loadConfig, resolveHome } from './config.js';
import { listPresetChains, presetRoute } from './presets.js';

function print(payload) {
  console.log(JSON.stringify(payload, null, 2));
}

export async function run(argv) {
  const program = new Command();
  program.name('wildaddy').description('Operational wallet bootstrap and CCTP relay adapter for agents.');
  program.option('--home <path>', 'wallet home directory');

  program.command('setup')
    .option('--chain <chain>', 'display chain label', 'base')
    .option('--network <network>', 'display network label', 'mainnet')
    .option('--rpc-url <url>', 'default RPC URL')
    .option('--install-relay', 'install agentic-commerce-relay into the Wildaddy home')
    .option('--relay-path <path>', 'local install path for agentic-commerce-relay')
    .action(async (opts, cmd) => {
      const home = resolveHome(cmd.parent.opts().home);
      const result = await initWallet({ home, chain: opts.chain, network: opts.network, rpcUrl: opts.rpcUrl });
      let relay = null;
      if (opts.installRelay) {
        relay = installRelay(home, opts.relayPath);
      }
      print({
        status: result.created ? 'created' : 'ready',
        home,
        address: result.config.address,
        chain: result.config.chain,
        network: result.config.network,
        relay,
        env_path: result.paths.env,
        keystore_path: result.paths.keystore,
        next: relay
          ? [
              'wildaddy address',
              'wildaddy presets',
              'wildaddy route-add-preset --network testnet --src-chain baseSepolia --dst-chain polygonAmoy --src-rpc <src> --dst-rpc <dst> --amount 1000000',
              'wildaddy bridge-cctp --route testnet:baseSepolia-to-polygonAmoy'
            ]
          : [
              'wildaddy address',
              'wildaddy balance --rpc-url <rpc>',
              'wildaddy relay-install'
            ]
      });
    });

  program.command('init')
    .option('--chain <chain>', 'display chain label', 'base')
    .option('--network <network>', 'display network label', 'mainnet')
    .option('--rpc-url <url>', 'default RPC URL')
    .action(async (opts, cmd) => {
      const home = resolveHome(cmd.parent.opts().home);
      const result = await initWallet({ home, chain: opts.chain, network: opts.network, rpcUrl: opts.rpcUrl });
      print({
        status: result.created ? 'created' : 'ready',
        home,
        address: result.config.address,
        chain: result.config.chain,
        network: result.config.network,
        env_path: result.paths.env,
        keystore_path: result.paths.keystore,
        next: ['wildaddy address', 'wildaddy balance --rpc-url <rpc>', 'wildaddy relay-install']
      });
    });

  program.command('address').action((opts, cmd) => {
    const config = loadConfig(resolveHome(cmd.parent.opts().home));
    print({ address: config.address, chain: config.chain, network: config.network });
  });

  program.command('balance')
    .requiredOption('--rpc-url <url>', 'RPC URL')
    .option('--token-address <address>', 'ERC20 token address')
    .option('--decimals <n>', 'token decimals hint', '6')
    .action(async (opts, cmd) => {
      const home = resolveHome(cmd.parent.opts().home);
      if (opts.tokenAddress) {
        print(await tokenBalance(home, opts.rpcUrl, opts.tokenAddress, Number(opts.decimals)));
      } else {
        print(await nativeBalance(home, opts.rpcUrl));
      }
    });

  program.command('send')
    .requiredOption('--rpc-url <url>', 'RPC URL')
    .requiredOption('--to <address>', 'recipient address')
    .requiredOption('--amount <amount>', 'human amount string')
    .option('--token-address <address>', 'ERC20 token address')
    .option('--decimals <n>', 'token decimals hint', '6')
    .action(async (opts, cmd) => {
      const home = resolveHome(cmd.parent.opts().home);
      if (opts.tokenAddress) {
        print(await sendToken(home, opts.rpcUrl, opts.tokenAddress, opts.to, opts.amount, Number(opts.decimals)));
      } else {
        print(await sendNative(home, opts.rpcUrl, opts.to, opts.amount));
      }
    });

  program.command('sign-message')
    .argument('<message>', 'message to sign')
    .action(async (message, opts, cmd) => {
      const home = resolveHome(cmd.parent.opts().home);
      print(await signMessage(home, message));
    });

  program.command('export-private-key')
    .option('--unsafe', 'print the raw private key')
    .action(async (opts, cmd) => {
      if (!opts.unsafe) {
        throw new Error('refusing to export the private key without --unsafe');
      }
      const home = resolveHome(cmd.parent.opts().home);
      print(await exportPrivateKey(home));
    });

  program.command('relay-install')
    .option('--relay-path <path>', 'local install path for agentic-commerce-relay')
    .action((opts, cmd) => {
      const home = resolveHome(cmd.parent.opts().home);
      print({ status: 'ready', ...installRelay(home, opts.relayPath) });
    });

  program.command('presets')
    .option('--network <network>', 'preset network family', 'mainnet')
    .action((opts) => {
      print({
        network: opts.network,
        chains: listPresetChains(opts.network),
        note: 'Use route-add-preset with explicit source and destination RPC URLs.'
      });
    });

  program.command('route-add')
    .requiredOption('--name <name>', 'route name')
    .requiredOption('--src-rpc <url>', 'source RPC URL')
    .requiredOption('--dst-rpc <url>', 'destination RPC URL')
    .requiredOption('--amount <raw>', 'USDC amount in base units (6 decimals)')
    .requiredOption('--dst-domain <n>', 'destination Circle domain')
    .option('--src-usdc <address>', 'source USDC address')
    .option('--src-token-messenger <address>', 'source TokenMessenger')
    .option('--src-message-transmitter <address>', 'source MessageTransmitter')
    .option('--dst-message-transmitter <address>', 'destination MessageTransmitter')
    .action((opts, cmd) => {
      const home = resolveHome(cmd.parent.opts().home);
      print(addRoute(home, {
        name: opts.name,
        srcRpc: opts.srcRpc,
        dstRpc: opts.dstRpc,
        amount: opts.amount,
        dstDomain: Number(opts.dstDomain),
        srcUsdc: opts.srcUsdc,
        srcTokenMessenger: opts.srcTokenMessenger,
        srcMessageTransmitter: opts.srcMessageTransmitter,
        dstMessageTransmitter: opts.dstMessageTransmitter
      }));
    });

  program.command('route-add-preset')
    .requiredOption('--network <network>', 'mainnet or testnet')
    .requiredOption('--src-chain <chain>', 'preset source chain')
    .requiredOption('--dst-chain <chain>', 'preset destination chain')
    .requiredOption('--src-rpc <url>', 'source RPC URL')
    .requiredOption('--dst-rpc <url>', 'destination RPC URL')
    .requiredOption('--amount <raw>', 'USDC amount in base units (6 decimals)')
    .option('--name <name>', 'custom route name')
    .action((opts, cmd) => {
      const home = resolveHome(cmd.parent.opts().home);
      const route = presetRoute({
        network: opts.network,
        srcChain: opts.srcChain,
        dstChain: opts.dstChain,
        srcRpc: opts.srcRpc,
        dstRpc: opts.dstRpc,
        amount: opts.amount
      });
      if (opts.name) {
        route.name = opts.name;
      }
      print(addRoute(home, route));
    });

  program.command('routes').action((opts, cmd) => {
    const home = resolveHome(cmd.parent.opts().home);
    print({ items: listRoutes(home) });
  });

  program.command('bridge-cctp')
    .option('--route <name>', 'named route from config')
    .option('--src-rpc <url>', 'source RPC URL')
    .option('--dst-rpc <url>', 'destination RPC URL')
    .option('--amount <raw>', 'USDC amount in base units (6 decimals)')
    .option('--dst-domain <n>', 'destination Circle domain')
    .option('--src-usdc <address>', 'source USDC address')
    .option('--src-token-messenger <address>', 'source TokenMessenger')
    .option('--src-message-transmitter <address>', 'source MessageTransmitter')
    .option('--dst-message-transmitter <address>', 'destination MessageTransmitter')
    .option('--relay-path <path>', 'local path to agentic-commerce-relay')
    .option('--skip-approve', 'skip USDC approve step in relay')
    .action(async (opts, cmd) => {
      const home = resolveHome(cmd.parent.opts().home);
      print(await bridgeCctp(home, opts.route, {
        srcRpc: opts.srcRpc,
        dstRpc: opts.dstRpc,
        amount: opts.amount,
        dstDomain: opts.dstDomain ? Number(opts.dstDomain) : undefined,
        srcUsdc: opts.srcUsdc,
        srcTokenMessenger: opts.srcTokenMessenger,
        srcMessageTransmitter: opts.srcMessageTransmitter,
        dstMessageTransmitter: opts.dstMessageTransmitter,
        relayPath: opts.relayPath,
        skipApprove: !!opts.skipApprove
      }));
    });

  await program.parseAsync(argv);
}
