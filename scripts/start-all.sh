#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
LOGS_DIR="$ROOT_DIR/logs"
PID_FILE="$LOGS_DIR/pids.txt"

mkdir -p "$LOGS_DIR"
rm -f "$PID_FILE"

DAEMON_MODE=false
if [ "$1" = "--daemon" ] || [ "$1" = "-d" ]; then
  DAEMON_MODE=true
fi

echo "=========================================================="
echo " Starting Full-Stack Event-Driven E-Commerce Application"
echo "=========================================================="

# 1. Start core docker infrastructure
echo "[1/3] Ensuring Docker backing infrastructure is online..."
cd "$ROOT_DIR"
if [ -f "$ROOT_DIR/.env/app.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT_DIR/.env/app.env"
  set +a
else
  for env_file in "$ROOT_DIR"/.env/*.env; do
    if [ -f "$env_file" ]; then
      set -a
      # shellcheck disable=SC1090
      source "$env_file"
      set +a
    fi
  done
fi
docker compose up -d

# Array to store background PIDs
PIDS=()

cleanup() {
  echo ""
  echo "Terminating application processes..."
  for pid in "${PIDS[@]}"; do
    if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null || true
    fi
  done
  rm -f "$PID_FILE"
  exit 0
}

if [ "$DAEMON_MODE" = false ]; then
  trap cleanup EXIT SIGINT SIGTERM
fi

JAVA_OPTS="-Xms48m -Xmx160m"

services=(
  "auth-service:8081"
  "product-service:8082"
  "order-service:8083"
  "payment-service:8084"
  "inventory-service:8085"
  "notification-service:8086"
  "api-gateway:8080"
)

echo "[2/3] Starting backend microservices in background..."
for s in "${services[@]}"; do
  IFS=":" read -r name port <<< "$s"
  jar_path="$ROOT_DIR/services/$name/build/libs/$name-0.0.1-SNAPSHOT.jar"
  log_path="$LOGS_DIR/$name.log"

  if [ -f "$jar_path" ]; then
    echo "  -> Starting $name on port $port (logs: logs/$name.log)..."
    nohup java $JAVA_OPTS -jar "$jar_path" > "$log_path" 2>&1 &
    pid=$!
    PIDS+=("$pid")
    echo "$pid" >> "$PID_FILE"
  else
    echo "  [ERROR] JAR not found: $jar_path"
  fi
done

# 3. Start React frontend
echo "[3/3] Starting React Vite frontend..."
cd "$ROOT_DIR/frontend"
nohup npm run dev -- --port 5173 --host > "$LOGS_DIR/frontend.log" 2>&1 &
frontend_pid=$!
PIDS+=("$frontend_pid")
echo "$frontend_pid" >> "$PID_FILE"

echo ""
echo "=========================================================="
echo " All processes launched!"
echo "=========================================================="
echo "  Web Frontend:       http://localhost:5173"
echo "  API Gateway:        http://localhost:8080"
echo "  Kafka Web UI:       http://localhost:8090"
echo "  Grafana Dashboards: http://localhost:3001 (admin / admin)"
echo "  Zipkin Tracing:     http://localhost:9411"
echo "  Prometheus Metrics: http://localhost:9090"
echo "  pgAdmin Database:   http://localhost:5050"
echo "=========================================================="

if [ "$DAEMON_MODE" = true ]; then
  echo " Launched in daemon mode. PIDs saved to logs/pids.txt."
  echo " Use './scripts/stop-all.sh' to stop all services."
else
  echo " Running in foreground. Press Ctrl+C to terminate all services."
  wait
fi
