
# ---- this reel's sound effects and ambience, placed in voiceover seconds ----
# put(buffer, sound, at_seconds, gain, pan) ; pan -1 left .. +1 right. Effects available: whoosh, thud, clang, chime,
# sparkle_sfx, tick, pop, boing, tweet, scribble, riser, waves, heartbeat, clink, coin_sfx, ding, step, stamp_hit,
# scan_hum, alarm, keys (typing), murmur (crowd), crickets. Write new ones here (see references/audio.md).
sfx = stereo()
for i in range(1, len(SENT)): put(sfx, whoosh(.36), ST(i) - .22, .28, .15)        # a soft whoosh on every whip
put(sfx, ding(), ST(len(SENT) - 1) + .3, .35)                                       # the end card

amb = stereo()
rt = lp(G.standard_normal(N), 250) * .3; amb[:, 0] += rt; amb[:, 1] += np.roll(rt, 700)   # room tone under everything
put(amb, murmur(ST(4) - ST(3)), ST(3), 1.0, -.2)                                    # street at the bus stop
amb = amb / (np.sqrt(np.mean(amb ** 2)) + 1e-9) * 10 ** (-36 / 20)
