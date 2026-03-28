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

Wildaddy assumes the agent wallet is created up front and then funded directly.
