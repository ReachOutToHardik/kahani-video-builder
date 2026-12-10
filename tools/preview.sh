#!/usr/bin/env bash
# Make the approval preview: stills at the given times, saved small in reels/<name>/preview/ (committed, so the
# studio page can show them). Write reels/<name>/preview/shots.md yourself: one line per frame, what it shows.
#   usage: tools/preview.sh <name> 1.5,6.2,14,...
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NAME="$1"; TIMES="$2"; D="$ROOT/reels/$NAME"
REELS_DIR="$ROOT/reels" bash "$ROOT/.claude/skills/desi-stick-reels/scripts/reel.sh" stills "$NAME" "$TIMES" >/dev/null
rm -rf "$D/preview/"*.jpg; mkdir -p "$D/preview"
i=0; list=()
for t in ${TIMES//,/ }; do
  i=$((i + 1)); src=$(printf "$D/stills/s_%.2f.jpg" "$t"); out=$(printf "%02d_%.2f.jpg" "$i" "$t")
  ffmpeg -v error -y -i "$src" -vf scale=432:-1 -q:v 4 "$D/preview/$out"
  list+=("{\"t\": $t, \"file\": \"$out\"}")
done
( IFS=,; echo "[${list[*]}]" ) > "$D/preview/frames.json"
# keep the (possibly tightened) voice in git as FLAC: the render run starts on a fresh machine
[ -f "$D/audio/vo.wav" ] && ffmpeg -v error -y -i "$D/audio/vo.wav" "$D/audio/vo.flac"
echo "preview: $i frames in reels/$NAME/preview/ (now write preview/shots.md)"
