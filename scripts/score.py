"""Render the two original instrumental loops. Needs Python, NumPy and FFmpeg."""
import wave
from mix import master
import tempfile
import numpy as np

RATE = 44100
TAU = np.pi * 2
rng = np.random.default_rng(1690)
# Root, fifth and a close voicing for each chord, in MIDI note numbers.
CHORDS = {
    'D': (38, 45, 57, 62, 66, 69), 'G': (43, 50, 59, 62, 67, 71),
    'A': (33, 40, 57, 61, 64, 69), 'B': (35, 42, 59, 62, 66, 71),
    'E': (40, 47, 59, 64, 67, 71), 'd': (38, 45, 57, 62, 65, 69),
    'b': (34, 41, 58, 62, 65, 70), 'C': (36, 43, 55, 60, 64, 67),
    'g': (43, 50, 58, 62, 67, 70), 'F': (41, 48, 57, 60, 65, 69),
}
# Two dotted beats per bar. A dash sustains the previous note, X rests.
NOTES = dict(zip('0123456789abc', [57, 59, 61, 62, 64, 66, 67, 69, 71, 73, 74, 76, 78]))
MINOR = dict(zip('0123456789abc', [57, 58, 60, 62, 64, 65, 67, 69, 70, 72, 74, 76, 77]))
HARBOUR = [
    ('DGBAGDEA', '5-4357 6-531- 3-5-74 2---X0 1-3654 5-730- 1-34-6 4-----'),
    ('DGBAGDAD', '5-4357 8-6531 3-57-8 9-74-2 6-8653 5-7-a5 4-2024 3---XX'),
    ('BEGADGAA', '7--8-7 6-431- 1-36-8 7---X4 5-7a-9 8-653- 4-7240 2----X'),
    ('DGBAGDAD', '5--357 6-8-65 3-5-78 9-74-2 1-3653 5-730- 2-4245 3-----'),
    ('BGEABGDA', '1--35- 6---53 4--613 2--0-X 1--357 8--6-5 3-50-3 4-----'),
    ('BGDAEGAA', '5--317 6-81-3 0--35- 4--2-0 1--34- 6-531- 2-4-70 2---XX'),
    ('GDAEBGAA', '8---65 7--530 4--247 6-431- 5---78 6-8a-8 9-74-2 4---X4'),
    ('DGBAGDAD', '5-4357 8-6-31 3-57-8 9-74-2 1-3653 5--730 2-4-02 3-----'),
]
BATTLE = [
    ('ddCbggAd', '3--0-3 5-437- 4--2-4 5---31 6-56-8 6-531- 0-24-2 3---XX'),
    ('dbFCgbAA', '7-57-a 8-653- 5-7a-7 4--2-4 6-86-5 3-5135 4--7-4 0----X'),
    ('ddCbggAd', '3-3034 5-437- 9-742- 8-531- 6-56-8 6-531- 4-7274 3---X0'),
    ('bCFdgbAA', '1--3-5 4-2424 5-7a-7 3--5-7 8-653- 5--3-1 0--4-7 4----X'),
]


def render(name, score, tempo, battle):
    tick = 60 / tempo / 3
    duration = 6 * tick * 8 * len(score)
    mix = np.zeros((round(RATE * duration), 2), dtype='f')
    scale = MINOR if battle else NOTES

    def play(beat, note, length, voice, volume, pan=0):
        seconds = length * tick
        t = np.arange(round((seconds + .12) * RATE)) / RATE
        hz = 440 * 2 ** ((note - 69) / 12)
        phase = TAU * hz * t
        attack = .003
        if voice == 'lute':
            # Staggered paired strings and quickly damped upper harmonics.
            y = sum(amp * np.sin(phase * n) * np.exp(-t * (2.6 + n * 1.4))
                    for n, amp in enumerate([0, 1, .55, .25, .12, .1, .06]))
            y += .35 * np.sin(phase * 1.003) * np.exp(-4*t)
        elif voice == 'bass':
            y = (np.sin(phase) + .37*np.sin(2*phase) + .13*np.sin(3*phase)) * np.exp(-2.9*t)
        elif voice == 'wood':
            y = np.sin(phase)*np.exp(-6*t) + .24*np.sin(4.01*phase)*np.exp(-18*t)
        elif voice == 'pipe':
            attack = .045
            p = phase + (.13*np.sin(31*t)*np.minimum(t*3, 1)) - .7*(1-np.exp(-t*58))
            y = (np.sin(p) + .14*np.sin(2*p) + .065*np.sin(3*p)) * (.7+.3*np.exp(-t*4))
        elif voice == 'strings':
            attack = .09
            y = sum(np.sin(phase*n*detune + .25*np.sin(30*t)) / n**1.25
                    for n in range(1, 8) for detune in [.996, 1, 1.004]) / 3
        elif voice == 'drum':
            p = phase + 9*(1-np.exp(-t*37))
            y = (np.sin(p)+.21*np.sin(1.49*p))*np.exp(-9*t)
        else:
            noise = rng.normal(size=len(t))
            y = (noise - np.roll(noise, 1)) * np.exp(-t*26)
        y *= np.minimum(t/attack, 1)*np.clip((seconds+.12-t)/.12, 0, 1)**2
        y *= volume*rng.uniform(.9, 1.06)
        start = round(beat*tick*RATE)
        # Wrap releases over the loop point.
        idx = np.arange(start, start+len(t)) % len(mix)
        mix[idx, 0] += y * np.sqrt(1-pan)
        mix[idx, 1] += y * np.sqrt(1+pan)

    for section, (harmony, phrase) in enumerate(score):
        assert len(harmony) == len(phrase.split()) == 8
        for bar, (chord, tune) in enumerate(zip(harmony, phrase.split())):
            assert len(tune) == 6
            pos = (section*8 + bar)*6
            c = CHORDS[chord]
            for step in range(6):
                t = pos + step
                if step in (0, 3):
                    play(t, c[step//3], 2.8, 'bass', .44 if step == 0 else .28)
                if battle or section not in (2,4) or step in (0, 2, 4):
                    pattern = [2, 3, 4, 5, 4, 3] if section < 4 else [2, 4, 3, 4, 5, 3]
                    play(t, c[pattern[step]], 1.7, 'lute', .22, -.42)
                if step in (2, 5) and section not in (2,4,6):
                    for i in range(2, 5):
                        play(t + .06*i, c[i]+12, .78, 'lute', .09, .48)
                if section in (1, 3, 5, 7) or battle:
                    play(t, 0, .45, 'shaker', .023 if step%3 else .038, .32)
                if battle and (step in (0, 2, 3) or (step == 5 and bar%2)):
                    play(t, 35 if step == 0 else 44, 1, 'drum', .56 if step == 0 else .31)
                elif not battle and section in (1, 3, 5, 7) and step in (0, 3):
                    play(t, 42, 1, 'drum', .18)
                k = tune[step]
                if k not in '-X':
                    hold = 1 + len(tune[step+1:]) - len(tune[step+1:].lstrip('-'))
                    melody = scale[k] + 12
                    if battle and chord == 'A' and k == '2':
                        melody += 1
                    voice = 'strings' if battle else {2:'wood',4:'lute',5:'wood'}.get(section,'pipe')
                    play(t, melody, hold*.94, voice, .36 if battle else .24, .13)
                    if section in (3,5,7) or battle:
                        play(t, melody-12, hold, 'wood', .32, -.1)
            if section in (1, 2, 5, 6) or battle:
                for i in (2, 3, 4):
                    play(pos, c[i], 5.96, 'strings', .09, (i-3)*.6)

    # Stereo room reflections, circular so the ringing tails survive looping.
    dry = mix.copy()
    for i in range(64):
        delay = rng.uniform(.02, .88)
        mix += np.roll(dry[:, ::-1], round(delay*RATE), axis=0) * (.065*np.exp(-3.5*delay))
    mix = np.tanh(mix*.95)
    mix *= .88/np.abs(mix).max()
    print(name, 'seconds', round(duration, 1), 'RMS', np.sqrt(np.mean(mix**2)))
    with tempfile.NamedTemporaryFile(suffix='.wav') as raw:
        with wave.open(raw.name, 'wb') as wav:
            wav.setparams((2, 2, RATE, 0, 'NONE', 'not compressed'))
            wav.writeframes((mix * 32767).astype('<i2').tobytes())
        master(raw.name, name, '96k')


if __name__ == '__main__':
    render('the-sea-wren', HARBOUR, 76, False)
    render('black-reef', BATTLE, 112, True)
