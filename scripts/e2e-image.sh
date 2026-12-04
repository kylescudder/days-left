#!/usr/bin/env bash
# Builds the production image, serves it on a free loopback port with the same
# hardening and limits as compose.site.yaml, and runs the Caddy checks plus the
# browser suite against it. The container and image are always removed.
# Usage: bash scripts/e2e-image.sh [revision]
set -euo pipefail

revision="${1:-$(git rev-parse HEAD)}"
name="days-left-e2e-$$"
image="days-left:e2e-$$"
out="artifacts/e2e-image"

cleanup() {
  docker rm -f "$name" >/dev/null 2>&1 || true
  docker image rm "$image" >/dev/null 2>&1 || true
}
trap cleanup EXIT

rm -rf "$out"
mkdir -p "$out"
docker build -t "$image" --build-arg DAYS_LEFT_REVISION="$revision" .
docker run -d --name "$name" --read-only --cap-drop ALL \
  --security-opt no-new-privileges:true --memory 64m --cpus 0.5 --pids-limit 64 \
  -p 127.0.0.1::8080 "$image" >/dev/null
port="$(docker port "$name" 8080/tcp | awk 'NR == 1' | sed 's/.*://')"
base="http://127.0.0.1:$port"

fail() {
  echo "Production server check failed: $1" >&2
  docker logs "$name" >&2 || true
  exit 1
}

healthy=
for _ in $(seq 1 30); do
  curl -fsS "$base/healthz" >/dev/null 2>&1 && healthy=1 && break
  sleep 1
done
[ -n "$healthy" ] || fail 'the server did not become healthy within 30 seconds'

header() { curl -sS -o /dev/null -D - "$base$1" | tr -d '\r'; }

[ "$(curl -fsS "$base/healthz")" = "{\"ok\":true,\"revision\":\"$revision\"}" ] ||
  fail '/healthz does not report the built revision'
header /healthz | grep -qix 'cache-control: no-store' ||
  fail '/healthz is cacheable'
header / | grep -qix "x-days-left-revision: $revision" ||
  fail 'pages do not carry the revision header'
asset="$(curl -fsS "$base/" | grep -o '/_astro/[^"'"'"' )]*' | awk 'NR == 1' || true)"
[ -n "$asset" ] || fail 'home page references no /_astro/ asset'
header "$asset" | grep -qi '^cache-control: .*immutable' ||
  fail "$asset is not cached as immutable"
header /missing-page | grep -q '^HTTP/[0-9.]* 404' ||
  fail 'unknown paths do not return 404'
echo 'Production server checks passed.'

PLAYWRIGHT_BASE_URL="$base" \
  E2E_RESULTS_FILE="$out/results.json" \
  E2E_REPORT_DIR="$out/playwright-report" \
  E2E_OUTPUT_DIR="$out/test-results" \
  bun run test:e2e
