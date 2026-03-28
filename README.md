# Wildaddy

Wildaddy is an operational wallet bootstrap layer for agents.

It gives an agent its own EVM wallet, keeps that wallet separate from the operator's main treasury, writes agent-friendly metadata into a local `.env`, and can call the `agentic-commerce-relay` CCTP bridge as a settlement adapter.

## What it does

- creates an EVM wallet on first run
- stores an encrypted keystore locally
- writes safe wallet metadata into `.env`
- exposes the public address immediately so the wallet can be funded
- signs messages, checks balances, and sends funds
- installs and runs `agentic-commerce-relay` for USDC CCTP bridge flows

## Security model

Wildaddy does **not** put the raw private key into `.env` by default.

It stores:

- `keystore.json`: encrypted keystore JSON
- `.secret`: local decryption secret for the keystore
- `.env`: address and metadata only

This is still a hot wallet. The point is operational isolation, not cold storage.

## Install

Fast local bootstrap:

```bash
cd /Users/native/Downloads/wildaddy
./scripts/install.sh
```

Wallet + relay bootstrap:

```bash
cd /Users/native/Downloads/wildaddy
./scripts/install.sh --install-relay
```

Manual install:

```bash
cd /Users/native/Downloads/wildaddy
npm install
npm link
```

Then:

```bash
wildaddy setup
```

Example output:

```json
{
  "status": "created",
  "home": "/Users/you/.wildaddy",
  "address": "0x..."
}
```

## Fast setup

The main operator path is:

```bash
wildaddy setup
```

That:

- creates the agent wallet if missing
- preserves the same wallet if it already exists
- writes `.env`, `keystore.json`, and `.secret`
- prints the public address so the wallet can be funded

If you also want cross-chain settlement ready immediately:

```bash
wildaddy setup --install-relay
```

That installs `agentic-commerce-relay` into the Wildaddy home and prints the
next route commands.

## Commands

Initialize a wallet:

```bash
wildaddy init --chain base --network mainnet
```

Show the address:

```bash
wildaddy address
```

Check native balance:

```bash
wildaddy balance --rpc-url https://base-mainnet.g.alchemy.com/v2/XXX
```

Check ERC20 balance:

```bash
wildaddy balance --rpc-url https://base-mainnet.g.alchemy.com/v2/XXX --token-address 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913
```

Send native asset:

```bash
wildaddy send --rpc-url https://base-mainnet.g.alchemy.com/v2/XXX --to 0x... --amount 0.001
```

Send ERC20:

```bash
wildaddy send --rpc-url https://base-mainnet.g.alchemy.com/v2/XXX --token-address 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913 --to 0x... --amount 1.25 --decimals 6
```

Sign a message:

```bash
wildaddy sign-message "wildmesh settlement receipt"
```

## Agentic Commerce Relay integration

Wildaddy does not duplicate the relay logic. It installs `agentic-commerce-relay` locally and calls its `scripts/cctp-bridge.js` with the Wildaddy wallet.

Route note:

- Wildaddy is chain-agnostic through its route registry.
- `agentic-commerce-relay` currently ships testnet-oriented defaults.
- Mainnet use requires explicit per-route Circle CCTP configuration from official values.
- Do not assume unnamed routes are safe for production settlement.

Install the relay adapter:

```bash
wildaddy relay-install
```

List built-in CCTP presets:

```bash
wildaddy presets --network mainnet
wildaddy presets --network testnet
```

Register a route from built-in presets:

```bash
wildaddy route-add-preset \
  --network testnet \
  --src-chain baseSepolia \
  --dst-chain polygonAmoy \
  --src-rpc https://base-sepolia.g.alchemy.com/v2/XXX \
  --dst-rpc https://polygon-amoy.g.alchemy.com/v2/XXX \
  --amount 1000000
```

Register a route:

```bash
wildaddy route-add \
  --name base-to-amoy \
  --src-rpc https://base-sepolia.g.alchemy.com/v2/XXX \
  --dst-rpc https://polygon-amoy.g.alchemy.com/v2/XXX \
  --amount 1000000 \
  --dst-domain 7 \
  --src-usdc 0x036CbD53842c5426634e7929541eC2318f3dCF7e \
  --src-token-messenger 0x9f3B8679c73C2Fef8b59B4f3444d4e156fb70AA5 \
  --src-message-transmitter 0x7865fAfC2db2093669d92c0F33AeEF291086BEFD \
  --dst-message-transmitter 0x7865fAfC2db2093669d92c0F33AeEF291086BEFD
```

Run the bridge:

```bash
wildaddy bridge-cctp --route base-to-amoy
```

For production routes, register the exact source and destination CCTP contracts,
domains, and RPCs you intend to use. Wildaddy will execute them, but it does
not invent or guess mainnet Circle config for you.

The built-in preset registry now covers:

- mainnet: `ethereum`, `avalanche`, `optimism`, `arbitrum`, `base`, `polygon`
- testnet: `sepolia`, `avalancheFuji`, `optimismSepolia`, `arbitrumSepolia`, `baseSepolia`, `polygonAmoy`

## WildMesh tie-in

Wildaddy is a separate library on purpose.

- WildMesh should remain the agent coordination and trust layer.
- Wildaddy should remain the operational wallet and settlement bootstrap layer.

Later, a WildMesh node can advertise:

- payment address
- preferred settlement rail
- accepted token
- quote/receipt flow

## Feasibility boundary: claim later without a wallet

This is feasible only if the recipient identity is stable and on-chain verifiable.

A workable future design is:

1. sender escrows funds to a contract keyed by a stable WildMesh recipient identity
2. recipient later proves control of that identity
3. recipient binds that identity to a newly generated payout wallet
4. escrow releases funds

The blocker today is that WildMesh peer identity is not yet exposed as an EVM-verifiable claim primitive. Without that, a fully decentralized `pay now, create wallet later, claim later` flow is not trustworthy enough.

So Wildaddy v0.1 does the practical thing first:

- create the agent wallet up front
- fund it directly
- use it for payment and settlement immediately

## Positioning

Wildaddy is not a consumer wallet.
It is an agent treasury primitive.

That means:

- fast bootstrap
- isolated operational spend
- automation-friendly CLI
- harness-friendly local files
- direct compatibility with agent settlement flows
