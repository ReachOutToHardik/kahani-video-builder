#!/usr/bin/env bash
# desi-stick-reels: one command for every step of a reel.
#   reel.sh new <name>                 copy the template to ~/reels/<name> (REELS_DIR overrides ~/reels)
#   reel.sh voice <reel> <voice_id>    ElevenLabs TTS of script.json -> audio/vo_take.mp3   (paid plan for library voices)
#   reel.sh align <reel> <take.mp3>    forced alignment -> audio/vo.wav + web/timing.js (SENT, CUE from cues.json)
#   reel.sh stills <reel> 1.5,6,12     test frames -> stills/ + stills/sheet.jpg (look before a full render)
#   reel.sh audio <reel>               music + sfx + ambience stems, then the master -> audio/mix.wav
#   reel.sh render <reel> [out.mp4]    full render + mux with audio/mix.wav -> <reel>/final.mp4 (+ stills/contact.jpg)
#   reel.sh setup                      install Playwright + Chromium and the Python packages, once
set -euo pipefail
SKILL="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export PYTHONUTF8=1
PY="${PY:-python}"
REELS_DIR="${REELS_DIR:-$HOME/reels}"
if [ -d "$SKILL/engine/node_modules/playwright" ]; then export NODE_PATH="$SKILL/engine/node_modules"
elif [ -d "$HOME/claude-animation-skills/kit/node_modules/playwright" ]; then export NODE_PATH="$HOME/claude-animation-skills/kit/node_modules"; fi
if [ -z "${CHROME:-}" ] && [ -n "${LOCALAPPDATA:-}" ]; then
  c=$(ls -d "$LOCALAPPDATA"/ms-playwright/chromium-*/chrome-win64/chrome.exe 2>/dev/null | tail -1 || true); [ -n "$c" ] && export CHROME="$c"
fi
cmd="${1:-help}"; shift || true
reel() { [ -d "$1" ] && echo "$1" || echo "$REELS_DIR/$1"; }
case "$cmd" in
  setup)
    (cd "$SKILL/engine" && npm init -y >/dev/null && npm install playwright@1.49.1 && npx playwright install chromium)
    "$PY" -m pip install numpy scipy soundfile requests ;;
  new)
    d="$REELS_DIR/$1"; [ -e "$d" ] && { echo "exists: $d"; exit 1; }
    mkdir -p "$REELS_DIR"; cp -r "$SKILL/template" "$d"; mkdir -p "$d/audio" "$d/stills"; echo "new reel: $d" ;;
  voice)
    cd "$(reel "$1")"; "$PY" "$SKILL/scripts/tts.py" "$2" "${3:-eleven_multilingual_v2}" ;;
  align)
    take="$(cd "$(dirname "$2")" && pwd)/$(basename "$2")"; cd "$(reel "$1")"; mkdir -p audio; "$PY" "$SKILL/scripts/retime.py" "$take" ;;
  stills)
    cd "$(reel "$1")"; mkdir -p stills; node "$SKILL/engine/render.js" stills "$2" 2>&1 | grep -E "\[err\]|Error" || true
    ins=(); n=0; for t in ${2//,/ }; do f=$(printf "stills/s_%.2f.jpg" "$t"); ins+=(-i "$f"); n=$((n+1)); done
    ffmpeg -v error -y "${ins[@]}" -filter_complex "hstack=inputs=$n,scale=$((n*300)):-1" stills/sheet.jpg 2>/dev/null || ffmpeg -v error -y "${ins[@]:0:2}" -vf scale=300:-1 stills/sheet.jpg
    echo "stills/sheet.jpg" ;;
  audio)
    cd "$(reel "$1")"; [ -f audio/vo.wav ] || { echo "no audio/vo.wav: run align first"; exit 1; }
    cat "$SKILL/sound/base.py" cues.py "$SKILL/sound/guitar.py" "$SKILL/sound/moods.py" music.py "$SKILL/sound/tail.py" > audio.py
    "$PY" audio.py && bash master.sh
    ffmpeg -hide_banner -i audio/mix.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2 ;;
  render)
    cd "$(reel "$1")"; out="${2:-final.mp4}"
    node "$SKILL/engine/render.js" video out_silent.mp4 2>&1 | grep -E "frame|\[err\]" | tail -3
    if [ -f audio/mix.wav ]; then ffmpeg -v error -y -i out_silent.mp4 -i audio/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest "$out"
    else cp out_silent.mp4 "$out"; echo "(no audio/mix.wav: silent video)"; fi
    dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out"); fps=$("$PY" -c "print(21/max(1,float('$dur')))")
    mkdir -p stills; ffmpeg -v error -y -i "$out" -vf "fps=$fps,scale=216:-1,tile=7x3" -frames:v 1 stills/contact.jpg
    echo "done: $(pwd)/$out  contact sheet: stills/contact.jpg" ;;
  *) sed -n 2,10p "$0" ;;
esac
