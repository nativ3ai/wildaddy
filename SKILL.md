---
name: wildaddy
summary: Bootstrap an operational EVM wallet for an agent, inspect balances, sign messages, and run CCTP bridge flows through agentic-commerce-relay.
---

# Wildaddy

Wildaddy is the wallet bootstrap layer for agents.

Use it when the user wants to:

- give an agent its own operational EVM wallet
- fund an agent separately from the operator's main wallet
- inspect an agent wallet address or balance
- send funds from the agent wallet
- sign a message with the agent wallet
- install and run `agentic-commerce-relay` for CCTP bridge flows

## Core rules

- treat Wildaddy as a hot operational wallet, not cold storage
- do not export the private key unless the user explicitly requests it
- default to the encrypted keystore flow
- prefer route-based relay execution instead of hardcoding long env blocks repeatedly

## Bootstrap

```bash
wildaddy setup
wildaddy address
```

That creates:

- `keystore.json`
- `.secret`
- `.env`

## Relay flow

```bash
wildaddy setup --install-relay
wildaddy presets --network testnet
wildaddy route-add-preset --network testnet --src-chain baseSepolia --dst-chain polygonAmoy --src-rpc ... --dst-rpc ... --amount 1000000
wildaddy bridge-cctp --route testnet:baseSepolia-to-polygonAmoy
```

Use explicit route config for production. The current relay upstream is
testnet-oriented by default, so do not guess mainnet Circle parameters.

## Important boundary

Wildaddy does not yet implement decentralized walletless later-claim escrow against WildMesh identity.

That requires an on-chain-verifiable WildMesh recipient identity, which is a separate protocol design problem.
