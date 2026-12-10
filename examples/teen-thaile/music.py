# ---- "तीन थैले": one score, one theme (Bhupali) all the way through; one twist (the sting on "jail") ----
if 'mystic' not in globals():   # the older synth kit (reel.sh audio) lacks these moods; fall back so the draft still builds
    mystic, royal, wisdom, finale = night, warm, warm, ending
MUSIC_DB = -19
royal(0, ST(1), .6)            # the durbar
wisdom(ST(1), ST(4), .6)       # the forest: all three ministers, one continuous piece
royal(ST(4), ST(5), .6)        # back at court
sting(CUE['jail4'])            # the twist
mystic(ST(5), ST(9), .75)      # the jail, the months passing
finale(ST(9), 71.6, .65)       # the moral
