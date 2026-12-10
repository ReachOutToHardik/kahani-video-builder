# ---- "राजा के तीन सवाल": one score, one theme (Bhupali) all the way through; a single resolve on the answer ----
if 'mystic' not in globals():   # the older synth kit (reel.sh audio) lacks these moods; fall back so the draft still builds
    mystic, royal, wisdom, finale = night, warm, warm, ending
MUSIC_DB = -19
royal(0, ST(3), .6)            # the durbar, the questions, the scholars
wisdom(ST(3), CUE['jhadi4'], .6)   # the jungle, the hermit, the hoeing at sunset
mystic(CUE['jhadi4'], ST(7), .75)  # the stranger, the night by the fire, the morning tears
wisdom(ST(7), ST(9), .65)      # the hermit's answers
resolve(CUE['bhala8'])
finale(ST(9), 66.3, .65)       # the moral
