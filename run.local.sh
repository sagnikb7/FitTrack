#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"

# --- preflight checks ---
if [ ! -f "$ROOT/server/.env" ]; then
  echo "Missing server/.env — copy from the example and fill in your values:"
  echo "  cp server/.env.example server/.env"
  exit 1
fi

if [ ! -d "$ROOT/server/node_modules" ]; then
  echo "Installing server dependencies..."
  (cd "$ROOT/server" && npm install)
fi

if [ ! -d "$ROOT/node_modules" ]; then
  echo "Installing frontend dependencies..."
  (cd "$ROOT" && npm install)
fi

# --- start both processes ---
cleanup() {
  echo ""
  echo "Shutting down..."
  kill $SERVER_PID $VITE_PID 2>/dev/null || true
  wait $SERVER_PID $VITE_PID 2>/dev/null || true
  exit 0
}
trap cleanup SIGINT SIGTERM

echo "Starting backend on :3001..."
(cd "$ROOT/server" && node --watch index.js) &
SERVER_PID=$!

echo "Starting frontend on :5173..."
(cd "$ROOT" && npm run dev -- --clearScreen false) &
VITE_PID=$!

echo ""
echo "  App     → http://localhost:5173"
echo "  API     → http://localhost:3001/api/auth"
echo "  Ctrl+C  → stop both"
echo ""

wait
