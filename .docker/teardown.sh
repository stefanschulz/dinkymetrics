#!/usr/bin/env bash
# Remove all of this project's Docker stacks, volumes included. The data is gone for
# good; ./setup.sh (and ./setup-j6.sh) build everything again from the repository.
# The shared dev-proxy network and the images stay.
set -euo pipefail
cd "$(dirname "$0")"

docker compose -f docker-compose.yml down -v --remove-orphans
docker compose -f docker-compose.j6.yml down -v --remove-orphans
docker compose -f ci-compose.yml down -v --remove-orphans
