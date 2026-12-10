
# ================= sound kit part 3: music moods (acoustic guitar presets) =================
# Call these from the reel's music.py with times in voiceover seconds (ST(i), EN(i), CUE['word']).
# One mood per story beat; a sting or a resolve on the turning-point word. Chords live in CH (guitar.py).

def carefree(t0, t1, vel=.55):          # bouncy, happy-go-lucky: the hero before the trouble
    strummed(t0, t1, ['G', 'D', 'C', 'D'], vel, dense=True, shake=True)
def warm(t0, t1, vel=.34):              # gentle fingerpicking: home, family, calm narration
    picked(t0, t1, ['G', 'D', 'Em', 'C'], vel, .62)
def doubt(t0, t1, vel=.3):              # a little unease: something is off
    picked(t0, t1, ['Em', 'B7'], vel, .6)
def night(t0, t1, vel=.28):             # quiet, late, alone
    picked(t0, t1, ['Am', 'Em'], vel, .7)
def sad(t0, t1, vel=.3):                # loss, regret: slow and low (pair with the SAD face)
    picked(t0, t1, ['Am', 'F', 'C', 'G'], vel, .82)
def tense(t0, t1, vel=.5):              # pressure building: a muted, pulsing line that climbs
    t, k, line_ = t0, 0, [40, 40, 43, 43, 45, 45, 47, 48]
    while t < t1 - .05:
        note(line_[k % 8], t, .25, vel, .4, mute=True); note(line_[k % 8] + 12, t + BT / 2, .2, vel * .6, .4, mute=True); t += BT; k += 1
def searching(t0, t1, vel=.34):         # figuring it out, an investigation, an expert at work
    picked(t0, t1, ['Em', 'C', 'Am', 'B7'], vel, .62)
def fixing(t0, t1, vel=.5):             # things getting better: driving strum
    strummed(t0, t1, ['G', 'D', 'Em', 'C'], vel, dense=True, shake=True)
def ending(t0, t1, vel=.5):             # the happy ending into the end card, closing on a held G
    strummed(t0, t1 - 1.4, ['G', 'D', 'C', 'G'], vel, dense=True, shake=True)
    note(43, t1 - 1.35, 2.2, .8, .5); strum('G', t1 - 1.35, True, .65, 2.2)

def stab(at, ch='Am', vel=.5):          # one chord hit, e.g. on each bad notification
    strum(ch, at, True, vel, .8)
def sting(at):                          # the shock: a dark chord, a low note, a falling line
    strum('Bb', at, True, .6, 1.8); note(34, at, 2.4, .7, .3)
    for k, m in enumerate([64, 62, 60, 59, 57]): note(m, at + .9 + k * .38, 1.4, .3, .4)
def resolve(at):                        # the relief: a bright chord and a rising arpeggio
    strum('G', at, True, .62, 2.0)
    for k, m in enumerate([67, 71, 74, 79, 83]): note(m, at + .1 + k * .12, 2.0, .38, .7)
def flourish(at):                       # a short happy flourish (a cut, a win, a joke landing)
    strum('G', at, True, .55, 1.0)
    for k, m in enumerate([67, 71, 74, 79]): note(m, at + .3 + k * .12, 1.2, .35, .7)
