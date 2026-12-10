#!/usr/bin/env bash
# tell the studio page which step is running.  usage: tools/progress.sh <id> <scripts|frames|render> <step number>
set -euo pipefail
state=working; [ "$2" = render ] && state=rendering; [ "$2" = scripts ] && state=writing
STAGE="$2:$3" bash "$(dirname "$0")/set_status.sh" "$1" "$state" >/dev/null 2>&1 || echo "(progress not saved, continuing)"
