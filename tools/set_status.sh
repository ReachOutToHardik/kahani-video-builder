#!/usr/bin/env bash
# record a job's state for the studio page: status/<id>.json  (id = reel name or request id)
#   usage: tools/set_status.sh <id> <queued|writing|working|preview|rendering|done|failed> [video_url] [note]
#   With STAGE=<plan>:<n> in the environment (plan = scripts | frames | render) it also records which step is
#   running, so the page can show "step 3 of 5" and the time left. tools/progress.sh sets it for you.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
mkdir -p status
RUN_URL="${GITHUB_SERVER_URL:-https://github.com}/${GITHUB_REPOSITORY:-}/actions/runs/${GITHUB_RUN_ID:-}"
python - "$1" "$2" "${3:-}" "${4:-}" "$RUN_URL" "${STAGE:-}" "${GITHUB_RUN_ID:-}" <<'EOF'
import json, sys, time
i, state, video, note, run, stage, run_id = sys.argv[1:8]
# the steps of each kind of run, with typical minutes (the page turns these into "about N min left")
PLANS = {
  'scripts': [['Writing the scripts', 2]],
  'frames':  [['Setting up the machine', 2], ['Reading the voice and the script', 4], ['Designing places and people', 15],
              ['Checking the frames and fixing them', 12], ['Saving the preview', 3]],
  'render':  [['Setting up the machine', 2], ['Sound effects and music', 8], ['Rendering the video on 18 machines', 9], ['Joining and publishing', 2]],
}
now = int(time.time())
try: old = json.load(open(f"status/{i}.json"))
except Exception: old = {}
out = {"id": i, "state": state, "video": video, "note": note, "run": run, "updated": now}
if stage:
    plan, n = stage.split(':'); n = int(n)
    out.update(plan=plan, steps=[s[0] for s in PLANS[plan]], est=[s[1] for s in PLANS[plan]], step=n, step_started=now,
               run_started=old.get('run_started') if old.get('run_id') == run_id and old.get('plan') == plan else now, run_id=run_id)
    if not note: out['note'] = PLANS[plan][n - 1][0]
elif old.get('run_id') == run_id and state in ('working', 'rendering', 'writing'):
    for k in ('plan', 'steps', 'est', 'step', 'step_started', 'run_started', 'run_id'):
        if k in old: out[k] = old[k]
import os
pub = os.environ.get('PUBLISH') or ''
if pub and os.path.exists(pub):
    try: out['publish'] = json.load(open(pub, encoding='utf-8'))
    except Exception: pass
elif state == 'done' and old.get('publish'): out['publish'] = old['publish']
json.dump(out, open(f"status/{i}.json", "w", encoding='utf-8'), indent=1, ensure_ascii=False)
EOF
git add "status/$1.json"
bash tools/push.sh "status $1: $2${STAGE:+ ($STAGE)}"
