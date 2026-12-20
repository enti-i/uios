#!/usr/bin/env bash
# Compatibility entry for earlier UIDE 4 releases.
set -euo pipefail
cd "$(dirname "$0")"
exec bash update-desktop.sh
