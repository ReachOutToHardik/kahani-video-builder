"""Make the voiceover with the ElevenLabs API: python tts.py <voice_id> [model]   (run from the reel folder)
Reads script.json (one sentence per entry), writes audio/vo_take.mp3. Needs ELEVENLABS_API_KEY in the environment.
Note: library/community voices need a paid ElevenLabs plan over the API; on the free plan make the take on the
website instead and pass the mp3 to `reel.sh align`. The free plan also doesn't allow commercial use (ads)."""
import json, os, sys, requests

voice = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('ELEVENLABS_VOICE_ID')
model = sys.argv[2] if len(sys.argv) > 2 else 'eleven_multilingual_v2'
if not voice: sys.exit('usage: tts.py <voice_id> [model]  (or set ELEVENLABS_VOICE_ID)')
key = os.environ.get('ELEVENLABS_API_KEY')
if not key: sys.exit('ELEVENLABS_API_KEY is not set (set it as a Windows user environment variable, never in a file)')
lines = json.load(open('script.json', encoding='utf-8'))
text = '\n'.join(lines)
if len(text) > 1000: print(f'warning: {len(text)} characters (the free plan limit per take is about 1000)')
r = requests.post(f'https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128',
                  headers={'xi-api-key': key, 'Content-Type': 'application/json'},
                  json={'text': text, 'model_id': model,
                        'voice_settings': {'stability': .45, 'similarity_boost': .8, 'style': .3, 'use_speaker_boost': True}}, timeout=300)
if r.status_code != 200: sys.exit(f'ElevenLabs error {r.status_code}: {r.text[:400]}')
os.makedirs('audio', exist_ok=True); open('audio/vo_take.mp3', 'wb').write(r.content)
print('wrote audio/vo_take.mp3', len(text), 'characters')
