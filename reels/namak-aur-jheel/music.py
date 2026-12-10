# ---- "नमक और झील": one calm score on a Bhupali theme. A mystic hook; a low, doubtful ashram while Mohan grumbles;
#      the theme on bansuri as the guru gives the glass; a small sting on the spit; wisdom for the walk; the lake opens
#      (mystic); a resolve on "ठंडा, मीठा"; wisdom for the teaching; finale into the fade on "झील बनो" ----
if 'mystic' not in globals():   # the older synth kit (reel.sh audio) lacks these moods; fall back so the draft still builds
    mystic, royal, wisdom, finale = night, warm, warm, ending
THEME = [(4, 0, 1), (7, 1, .5), (9, 1.5, .5), (7, 2, 1), (4, 3, .5), (2, 3.5, .5), (0, 4, 2), (2, 6, .5), (4, 6.5, 1.5)]
MUSIC_DB = -19
mystic(0, ST(1), .8)                     # the fistful of salt, the years of puja
doubt(ST(1), ST(2), .8)                  # Mohan's daily complaints
wisdom(ST(2), ST(3), .42)                # one morning: the glass and the salt
sting(CUE['thook3'])                     # he spits it out
doubt(ST(3) + 2.6, ST(4), .6)           # "it's bitter as poison!"
wisdom(ST(4), ST(5), .55)                # the guru smiles: "come with me"
mystic(ST(5), ST(7), .75)                # the forest path; the great still lake
resolve(CUE['thanda7'])                  # cold, sweet
wisdom(ST(7) + 2.0, ST(10), .6)          # the salt was the same; the mind is the vessel
finale(ST(10), 63.7, .45)                 # "गिलास मत बनो… झील बनो।"
