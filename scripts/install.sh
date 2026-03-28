#!/usr/bin/env bash
set -euo pipefail

RUN_SETUP=1
INSTALL_RELAY=0
CHAIN="base"
NETWORK="mainnet"
RPC_URL=""
HOME_PATH=""

usage() {
  cat <<'EOF'
Wildaddy bootstrap installer

Usage:
  install.sh [options]

Options:
  --no-setup
  --install-relay
  --chain <chain>
  --network <network>
  --rpc-url <url>
  --home <path>
  -h, --help

Examples:
  ./scripts/install.sh
  ./scripts/install.sh --install-relay
  curl -fsSL https://raw.githubusercontent.com/nativ3ai/wildaddy/main/scripts/install.sh | bash
  ./scripts/install.sh --chain base --network mainnet --rpc-url https://base-mainnet.g.alchemy.com/v2/XXX
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --no-setup)
      RUN_SETUP=0
      shift
      ;;
    --install-relay)
      INSTALL_RELAY=1
      shift
      ;;
    --chain)
      CHAIN="${2:-}"
      shift 2
      ;;
    --network)
      NETWORK="${2:-}"
      shift 2
      ;;
    --rpc-url)
      RPC_URL="${2:-}"
      shift 2
      ;;
    --home)
      HOME_PATH="${2:-}"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "unknown argument: $1" >&2
      usage
      exit 1
      ;;
  esac
done

REPO_URL="https://github.com/nativ3ai/wildaddy.git"
WORKDIR="$(pwd)"
TEMP_CLONE=""

if [[ ! -f "$WORKDIR/package.json" ]] || ! grep -q '"name": "wildaddy"' "$WORKDIR/package.json"; then
  TEMP_CLONE="$(mktemp -d)"
  git clone --depth 1 "$REPO_URL" "$TEMP_CLONE/wildaddy"
  WORKDIR="$TEMP_CLONE/wildaddy"
fi

cleanup() {
  if [[ -n "$TEMP_CLONE" ]] && [[ -d "$TEMP_CLONE" ]]; then
    rm -rf "$TEMP_CLONE"
  fi
}
trap cleanup EXIT

cd "$WORKDIR"
npm install
npm link

if [[ "$RUN_SETUP" -eq 1 ]]; then
  setup_cmd=(wildaddy setup --chain "$CHAIN" --network "$NETWORK")
  if [[ -n "$RPC_URL" ]]; then
    setup_cmd+=(--rpc-url "$RPC_URL")
  fi
  if [[ "$INSTALL_RELAY" -eq 1 ]]; then
    setup_cmd+=(--install-relay)
  fi
  if [[ -n "$HOME_PATH" ]]; then
    setup_cmd=(wildaddy --home "$HOME_PATH" setup --chain "$CHAIN" --network "$NETWORK")
    if [[ -n "$RPC_URL" ]]; then
      setup_cmd+=(--rpc-url "$RPC_URL")
    fi
    if [[ "$INSTALL_RELAY" -eq 1 ]]; then
      setup_cmd+=(--install-relay)
    fi
  fi
  "${setup_cmd[@]}"
else
  echo "Wildaddy installed. Run 'wildaddy setup' next."
fi
