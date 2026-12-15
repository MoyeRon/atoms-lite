#!/usr/bin/env bash
set -euo pipefail

# Single-machine deployment script for Google Compute Engine (GCE VM) / Linux host
# Runs Next.js app + Nginx reverse proxy with persistent SQLite stored in ./data/atoms-lite.db

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "Created .env from .env.example — please fill LLM_API_KEY if using live DeepSeek."
fi

mkdir -p ./data

echo "Building and starting Atoms Lite + Nginx via Docker Compose..."
docker compose up -d --build

echo "Waiting for health check..."
sleep 3
curl -s http://127.0.0.1/api/health || true
echo ""
echo "Deployment complete. SQLite data is persisted at $(pwd)/data/atoms-lite.db"
