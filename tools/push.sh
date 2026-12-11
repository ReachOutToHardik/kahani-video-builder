#!/usr/bin/env bash
# commit what's staged and push to main, retrying around other pushes (the studio and other runs push too)
#   usage: tools/push.sh "message"
set -uo pipefail
git config user.name >/dev/null || git config user.name "reel-factory"
git config user.email >/dev/null || git config user.email "reel-factory@users.noreply.github.com"
git commit -q -m "$1" || { echo "nothing to commit"; exit 0; }
for i in 1 2 3 4 5 6; do
  # on a clash (two machines wrote the same status file) our newer copy wins: in a rebase, -X theirs keeps the commits being replayed
  git pull -q --rebase --autostash -X theirs origin main && git push -q origin HEAD:main && exit 0
  git rebase --abort 2>/dev/null || true
  sleep $((i * 3))
done
echo "push failed"; exit 1
