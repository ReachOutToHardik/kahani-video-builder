#!/usr/bin/env bash
# Mix and master: voice chain (rumble cut, de-mud, presence, air, de-ess, compression, levelled),
# music ducked under the voice by a sidechain, sfx and street ambience under it all, then a limiter
# and -14 LUFS for Reels. Writes audio/mix.wav.
set -euo pipefail
cd "$(dirname "$0")"
ffmpeg -v error -y -i audio/vo.wav -i audio/music.wav -i audio/sfx.wav -i audio/amb.wav -filter_complex "
[0:a]aresample=44100,highpass=f=85,lowpass=f=15500,
 equalizer=f=220:t=q:w=1.1:g=-3,equalizer=f=3400:t=q:w=1.3:g=2.5,equalizer=f=10500:t=q:w=0.9:g=1.5,
 deesser=i=0.35:m=0.5:f=0.5,
 acompressor=threshold=-21dB:ratio=3:attack=5:release=90:makeup=2,
 loudnorm=I=-17:TP=-2:LRA=7,aformat=channel_layouts=stereo,asplit=2[vo][key];
[1:a]equalizer=f=320:t=q:w=1:g=-2,equalizer=f=2800:t=q:w=1.4:g=-2.5[mus];
[mus][key]sidechaincompress=threshold=0.03:ratio=6:attack=30:release=420:knee=4[musd];
[vo][musd][2:a][3:a]amix=inputs=4:normalize=0:weights=1 0.62 0.75 0.8,
 alimiter=limit=0.9:attack=4:release=60:level=disabled,
 loudnorm=I=-14:TP=-1.5:LRA=9[out]" -map "[out]" -ar 48000 -c:a pcm_s16le audio/mix.wav
echo "mastered: audio/mix.wav"
