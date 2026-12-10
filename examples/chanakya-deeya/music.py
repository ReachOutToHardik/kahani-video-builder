# ---- "चाणक्य का दीया": a raga-flavoured theme (Bhupali: Sa Re Ga Pa Dha) that comes back through the reel ----
# mystic night walk → the lamp blown out → the royal dream → the hut → the second lamp → his answer (wisdom) → the bow → finale
if 'mystic' not in globals():   # the older synth kit (reel.sh audio) lacks these moods; fall back so the draft still builds
    mystic, royal, wisdom, finale = night, warm, warm, ending
THEME = [(4, 0, 1), (7, 1, .5), (9, 1.5, .5), (7, 2, 1), (4, 3, .5), (2, 3.5, .5), (0, 4, 2), (2, 6, .5), (4, 6.5, 1.5)]
MUSIC_DB = -18.5
mystic(0, ST(1), .85)
sting(CUE['bujha0'])
royal(ST(1), ST(2), .6)
flourish(CUE['sone1'])
mystic(ST(2), ST(3), .85)
tense(ST(3), ST(4))
sting(CUE['bujha3'])
doubt(ST(4), ST(6), .6)
wisdom(ST(6), ST(9), .6)
resolve(CUE['hara8'])
finale(ST(9), 65.4, .65)
