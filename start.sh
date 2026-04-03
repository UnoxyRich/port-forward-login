#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
ENV_FILE="$ROOT_DIR/.env"
ENV_EXAMPLE_FILE="$ROOT_DIR/.env.example"

if [[ ! -f "$ENV_EXAMPLE_FILE" ]]; then
	echo "Missing .env.example in project root."
	exit 1
fi

if [[ ! -f "$ENV_FILE" ]]; then
	cp "$ENV_EXAMPLE_FILE" "$ENV_FILE"
	echo "Created .env from .env.example"
fi

get_env_value() {
	local key="$1"
	local from_file=""

	from_file="$(grep -E "^${key}=" "$ENV_FILE" 2>/dev/null | tail -n 1 | cut -d'=' -f2- || true)"
	if [[ -n "$from_file" ]]; then
		printf "%s" "$from_file"
		return
	fi

	from_file="$(grep -E "^${key}=" "$ENV_EXAMPLE_FILE" 2>/dev/null | tail -n 1 | cut -d'=' -f2- || true)"
	printf "%s" "$from_file"
}

sanitize_single_line() {
	local value="$1"
	value="${value//$'\r'/}"
	value="${value//$'\n'/}"
	printf "%s" "$value"
}

prompt_value() {
	local key="$1"
	local label="$2"
	local current="$3"
	local input=""

	if [[ "$key" == "ADMIN_BOOTSTRAP_PASS" ]]; then
		read -r -s -p "$label [$current]: " input
		echo ""
	else
		read -r -p "$label [$current]: " input
	fi

	if [[ -n "$input" ]]; then
		sanitize_single_line "$input"
	else
		sanitize_single_line "$current"
	fi
}

prompt_secret_keepable() {
	local label="$1"
	local input=""
	read -r -s -p "$label [hidden, press Enter to keep]: " input
	echo ""
	sanitize_single_line "$input"
}

random_secret() {
	if command -v openssl >/dev/null 2>&1; then
		openssl rand -hex 32
	else
		date +%s | shasum | awk '{print $1}'
	fi
}

check_port_availability() {
  local port=$1
  if lsof -i :$port >/dev/null 2>&1; then
    return 1 # Port is in use
  else
    return 0 # Port is available
  fi
}

find_available_port() {
  local base_port=$1
  local max_attempts=100
  local attempt=0
  while (( attempt < max_attempts )); do
    if check_port_availability $base_port; then
      echo $base_port
      return
    fi
    base_port=$((base_port + 1))
    attempt=$((attempt + 1))
  done
  echo "" # No available port found
}

PORT="$(get_env_value "PORT")"
NODE_ENV="$(get_env_value "NODE_ENV")"
COOKIE_SECRET="$(get_env_value "COOKIE_SECRET")"
SESSION_TTL="$(get_env_value "SESSION_TTL")"
UPSTREAM_ORIGIN="$(get_env_value "UPSTREAM_ORIGIN")"
ADMIN_BOOTSTRAP_USER="$(get_env_value "ADMIN_BOOTSTRAP_USER")"
ADMIN_BOOTSTRAP_PASS="$(get_env_value "ADMIN_BOOTSTRAP_PASS")"
NEXT_PUBLIC_API_BASE_URL="$(get_env_value "NEXT_PUBLIC_API_BASE_URL")"

if [[ -z "$PORT" ]]; then PORT="4000"; fi
if [[ -z "$NODE_ENV" ]]; then NODE_ENV="development"; fi
if [[ -z "$SESSION_TTL" ]]; then SESSION_TTL="8h"; fi
if [[ -z "$UPSTREAM_ORIGIN" ]]; then UPSTREAM_ORIGIN="http://127.0.0.1:8080"; fi
if [[ -z "$ADMIN_BOOTSTRAP_USER" ]]; then ADMIN_BOOTSTRAP_USER="admin"; fi
if [[ -z "$ADMIN_BOOTSTRAP_PASS" ]]; then ADMIN_BOOTSTRAP_PASS="change-me-now"; fi
if [[ -z "$NEXT_PUBLIC_API_BASE_URL" ]]; then NEXT_PUBLIC_API_BASE_URL="http://localhost:${PORT}"; fi

if [[ -z "$COOKIE_SECRET" || "$COOKIE_SECRET" == "replace-with-a-long-random-secret" || "$COOKIE_SECRET" == "local-dev-change-me" ]]; then
	COOKIE_SECRET="$(random_secret)"
fi

if ! check_port_availability $PORT; then
  echo "Port $PORT is in use. Searching for an available port..."
  PORT=$(find_available_port $PORT)
  if [[ -z "$PORT" ]]; then
    echo "Error: Could not find an available port."
    exit 1
  fi
  echo "Using available port $PORT."
fi

echo ""
echo "Configure current settings (press Enter to keep existing value):"

PORT="$(prompt_value "PORT" "Server port" "$PORT")"
NODE_ENV="$(prompt_value "NODE_ENV" "Node environment" "$NODE_ENV")"
UPSTREAM_ORIGIN="$(prompt_value "UPSTREAM_ORIGIN" "Upstream origin" "$UPSTREAM_ORIGIN")"
ADMIN_BOOTSTRAP_USER="$(prompt_value "ADMIN_BOOTSTRAP_USER" "Admin username" "$ADMIN_BOOTSTRAP_USER")"
NEW_ADMIN_PASSWORD="$(prompt_secret_keepable "Admin password")"
if [[ -n "$NEW_ADMIN_PASSWORD" ]]; then
	ADMIN_BOOTSTRAP_PASS="$NEW_ADMIN_PASSWORD"
fi
SESSION_TTL="$(prompt_value "SESSION_TTL" "Session TTL (example: 8h)" "$SESSION_TTL")"
NEXT_PUBLIC_API_BASE_URL_DEFAULT="http://localhost:${PORT}"
if [[ -z "$NEXT_PUBLIC_API_BASE_URL" || "$NEXT_PUBLIC_API_BASE_URL" == "http://localhost:4000" ]]; then
	NEXT_PUBLIC_API_BASE_URL="$NEXT_PUBLIC_API_BASE_URL_DEFAULT"
fi
NEXT_PUBLIC_API_BASE_URL="$(prompt_value "NEXT_PUBLIC_API_BASE_URL" "Client API base URL" "$NEXT_PUBLIC_API_BASE_URL")"

PORT="$(sanitize_single_line "$PORT")"
NODE_ENV="$(sanitize_single_line "$NODE_ENV")"
UPSTREAM_ORIGIN="$(sanitize_single_line "$UPSTREAM_ORIGIN")"
ADMIN_BOOTSTRAP_USER="$(sanitize_single_line "$ADMIN_BOOTSTRAP_USER")"
ADMIN_BOOTSTRAP_PASS="$(sanitize_single_line "$ADMIN_BOOTSTRAP_PASS")"
SESSION_TTL="$(sanitize_single_line "$SESSION_TTL")"
NEXT_PUBLIC_API_BASE_URL="$(sanitize_single_line "$NEXT_PUBLIC_API_BASE_URL")"

if [[ "$SESSION_TTL" =~ ^[0-9]+$ ]]; then
	SESSION_TTL="${SESSION_TTL}h"
fi

if [[ -z "$COOKIE_SECRET" ]]; then
	COOKIE_SECRET="$(random_secret)"
fi

if [[ -z "$ADMIN_BOOTSTRAP_PASS" ]]; then
	ADMIN_BOOTSTRAP_PASS="change-me-now"
fi

cat > "$ENV_FILE" <<EOF
# Server
PORT=${PORT}
NODE_ENV=${NODE_ENV}
COOKIE_SECRET=${COOKIE_SECRET}
SESSION_TTL=${SESSION_TTL}
UPSTREAM_ORIGIN=${UPSTREAM_ORIGIN}
ADMIN_BOOTSTRAP_USER=${ADMIN_BOOTSTRAP_USER}
ADMIN_BOOTSTRAP_PASS=${ADMIN_BOOTSTRAP_PASS}

# Client
NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}
EOF

echo ""
echo "Saved settings to .env"
echo "Installing dependencies if needed..."
npm install

echo ""
echo "Starting backend server..."
npm run dev:server
