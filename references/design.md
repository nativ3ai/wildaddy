# Design Notes

Wildaddy is intentionally small.

It separates three concerns:

1. operational wallet bootstrap
2. local key material management
3. settlement adapter execution

It does not try to become:

- a universal crypto wallet
- an account abstraction stack
- a DeFi platform
- a replacement for WildMesh trust and coordination

The walletless later-claim pattern should be built only after WildMesh exposes a stable identity that smart contracts can verify directly.
