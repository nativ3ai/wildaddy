# Usage

## Fast path

```bash
wildaddy setup
```

Wallet + relay:

```bash
wildaddy setup --install-relay
```

## Wallet commands

```bash
wildaddy address
wildaddy balance --rpc-url <rpc>
wildaddy send --rpc-url <rpc> --to <addr> --amount 0.001
wildaddy sign-message "hello"
```

## Relay commands

List presets:

```bash
wildaddy presets --network mainnet
wildaddy presets --network testnet
```

Add a preset route:

```bash
wildaddy route-add-preset \
  --network testnet \
  --src-chain baseSepolia \
  --dst-chain polygonAmoy \
  --src-rpc <src-rpc> \
  --dst-rpc <dst-rpc> \
  --amount 1000000
```

Bridge through the configured route:

```bash
wildaddy bridge-cctp --route testnet:baseSepolia-to-polygonAmoy
```
