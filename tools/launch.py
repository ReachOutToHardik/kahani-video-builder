"""Starts Reel Studio and restarts it whenever it updates itself (exit code 3 after a git pull brings new code).
"Reel Studio.bat" only calls this file, so the .bat never has to change."""
import subprocess, sys
from pathlib import Path

studio = Path(__file__).resolve().parent / 'studio.py'
args = []
print('Starting Reel Studio... (close this window to stop it)')
while True:
    code = subprocess.call([sys.executable, str(studio), *args])
    if code != 3:
        sys.exit(code)
    args = ['--no-browser']   # the page is already open; it keeps working
