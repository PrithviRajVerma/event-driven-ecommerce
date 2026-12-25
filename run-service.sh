#!/bin/zsh

ROOT="$(cd "$(dirname "$0")" && pwd)"
SERVICE="$1"
SHARED_ENV_FILE="$ROOT/.env/app.env"
SERVICE_ENV_FILE="$ROOT/.env/$SERVICE.env"

if [[ -z "$SERVICE" ]]; then
    echo "Usage: ./run-service.sh <service-name>"
    echo
    echo "Available services:"
    find "$ROOT/services" -mindepth 1 -maxdepth 1 -type d -printf "  %f\n"
    exit 1
fi

SERVICE_PATH="$ROOT/services/$SERVICE"

if [[ ! -d "$SERVICE_PATH" ]]; then
    echo "Error: Service '$SERVICE' does not exist."
    exit 1
fi

if [[ -f "$SHARED_ENV_FILE" ]]; then
    ENV_FILE="$SHARED_ENV_FILE"
elif [[ -f "$SERVICE_ENV_FILE" ]]; then
    ENV_FILE="$SERVICE_ENV_FILE"
else
    echo "Error: Environment file not found:"
    echo "  $SHARED_ENV_FILE (copy from .env.example)"
    exit 1
fi

echo "Starting $SERVICE..."
echo "Loading: $ENV_FILE"

kgx -- zsh -c "
    cd '$ROOT'

    set -a
    source '$ENV_FILE'
    set +a

    ./gradlew :services:$SERVICE:bootRun

    echo
    echo '========================================'
    echo '  $SERVICE has stopped'
    echo '========================================'
    echo

    exec zsh
"