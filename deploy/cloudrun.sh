#!/usr/bin/env bash
set -euo pipefail

# Deploy Atoms Lite to Google Cloud Run from source.
# Prerequisites:
#   1. gcloud auth login
#   2. gcloud config set project <YOUR_GCP_PROJECT_ID>
#   3. Enable Cloud Run & Cloud Build APIs:
#      gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
#
# Usage:
#   LLM_API_KEY="sk-..." DATABASE_URL="postgresql://..." ./deploy/cloudrun.sh

SERVICE_NAME="${SERVICE_NAME:-atoms-lite}"
REGION="${REGION:-asia-east1}"

ENV_VARS="LLM_BASE_URL=${LLM_BASE_URL:-https://api.deepseek.com/v1},LLM_MODEL=${LLM_MODEL:-deepseek-chat},LLM_MOCK_MODE=${LLM_MOCK_MODE:-false}"

if [[ -n "${LLM_API_KEY:-}" ]]; then
  ENV_VARS="${ENV_VARS},LLM_API_KEY=${LLM_API_KEY}"
fi

if [[ -n "${BACKUP_LLM_API_KEY:-}" ]]; then
  ENV_VARS="${ENV_VARS},BACKUP_LLM_API_KEY=${BACKUP_LLM_API_KEY},BACKUP_LLM_BASE_URL=${BACKUP_LLM_BASE_URL:-},BACKUP_LLM_MODEL=${BACKUP_LLM_MODEL:-}"
fi

if [[ -n "${DATABASE_URL:-}" ]]; then
  ENV_VARS="${ENV_VARS},DATABASE_URL=${DATABASE_URL}"
fi

echo "Deploying ${SERVICE_NAME} to Google Cloud Run (${REGION})..."

gcloud run deploy "${SERVICE_NAME}" \
  --source . \
  --region "${REGION}" \
  --allow-unauthenticated \
  --port 3000 \
  --memory 1Gi \
  --timeout 300 \
  --set-env-vars "${ENV_VARS}"

echo "Done. Check health endpoint: <SERVICE_URL>/api/health"
