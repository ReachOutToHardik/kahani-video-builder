# Kahani Reel Factory

The story channel's reels: **moral**, **horror**, **raja** and **teaching** stories.
Generate a script → record it on ElevenLabs → drop the mp3 → check the frames → approve → get the video.
All the heavy work (Claude, rendering, music) runs on GitHub's machines, not your laptop. This repo is **public**, so
GitHub's machine time is unlimited. Everything in it (scripts, voice takes, code) can be seen by anyone; the Claude
key stays secret.

## Every day: Reel Studio
Use either one; they're the same page and both show the same reels:
- **Online** (phone or any computer): your Vercel link, which needs a password. Set it up once, as below.
- **On this laptop**: double-click **`Reel Studio.bat`**. It opens http://127.0.0.1:8765, and the black window must
  stay open while you use it.

## Using it
1. **Write scripts**: pick *Moral*, *Horror*, *Raja* or *Teaching*, optionally type an idea, then press *Write scripts*.
   They appear in 1–3 minutes, each about 800–900 characters (around 1 minute).
2. **Pick one**: you can edit the text, then press *Copy for ElevenLabs* and record it on the ElevenLabs website.
   Download the mp3, press *Use this script*, choose the mp3 and press *Make the frames*.
3. **Check the frames** (about 20–40 minutes later):
   - *Looks good, make the video* starts the sound and render, about 40–60 minutes on GitHub's machines. Then
     *Open the video* opens the GitHub release, where you download the MP4.
   - *Send changes* takes notes like "frame 03: the jungle should be greener" and makes new frames.

The page refreshes by itself. You can close it and come back later; the work keeps going on GitHub.

## Setup (one time)
1. The repo: `ReachOutToHardik/kahani-video-builder` (public). Claude pushed this folder to it.
2. Give the workflows a way to pay for Claude. On GitHub open the repo → **Settings → Secrets and variables → Actions →
   New repository secret**, and add one of these:
   - `ANTHROPIC_API_KEY`: a key from https://platform.claude.com (uses Console API credit), or
   - `CLAUDE_CODE_OAUTH_TOKEN`: run `claude setup-token` in a terminal (uses your Claude subscription).
   Paste it into GitHub yourself; never into a chat or a file. Secrets stay hidden even in a public repo.
3. Python must be installed (it already is on this PC).

## Online portal on Vercel (optional, about 10 minutes)
The same as the PrimeScore one, but a separate Vercel project pointing at this repo:
1. A fine-grained GitHub token: *Only select repositories* → `kahani-video-builder`, *Contents: Read and write*, nothing else.
2. Vercel → Add New → Project → import `kahani-video-builder`. **Root Directory: `portal`**. Framework Preset: **Other**.
   Environment Variables: `GITHUB_TOKEN` (the token), `GITHUB_REPO` = `ReachOutToHardik/kahani-video-builder`,
   `PORTAL_PASSWORD` (your password), `SESSION_SECRET` (any long random text). Deploy.

## Costs (estimates; check the first runs)
- Scripts: a few cents per batch.
- A reel: roughly $5–10 of Claude on Opus 5.5 across the frames run and the video run, more if you ask for many
  changes. Sonnet 5.5 (choose it under *Model*) costs about half.
- GitHub machine time: free and unlimited (public repo).

## Where things are
`inbox/` your uploads · `reels/` each reel's source and preview frames · `requests/` generated scripts ·
`status/` progress the page reads · `examples/` six finished reels from this channel · `.claude/skills/` the reel and
music skills · `CLAUDE.md` the rules Claude follows on GitHub.
