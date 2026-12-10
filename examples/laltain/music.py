# ---- "लालटेन": one score. A quiet night; tension at the stalled car; a thriller cue that builds through the run and cuts dead on the brakes;
#      silence while the train screams to a stop; then the theme resolves, warm, into the moral ----
if 'mystic' not in globals():   # the older synth kit (reel.sh audio) lacks these moods; fall back so the draft still builds
    mystic, royal, wisdom, finale, thriller = night, warm, warm, ending, tense
MUSIC_DB = -18.5
mystic(0, ST(2), 1.0)                      # 2 a.m., the crossing, the old man and his lantern
tense(ST(2), ST(4), .55)                  # the car won't start; the dead phone; the push
thriller(ST(4), CUE['brake6'] - .05, .8)  # the whistle closer; he grabs the lantern and runs at the light
resolve(CUE['ruki7'] + .35)               # (silence through the brakes) — the train has stopped
wisdom(ST(8), ST(9), .6)                  # she touches his feet; "go home, child"
finale(ST(9), 60.8, .65)                  # the moral, at dawn
