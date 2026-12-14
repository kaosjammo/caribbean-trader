"""Render the nine new looping cues. Usage: python scripts/tides.py GeneralUser-GS.sf2"""
from pathlib import Path
from random import Random
import subprocess
import sys
import tempfile
import wave
import mido
from mix import master

# Tonic, mode, crotchets per minute, lead and answering instruments (GM, zero based),
# harmony in scale degrees, then eight bars of melody. Dashes sustain, dots breathe.
# The third phrase is a quieter instrumental break and the fourth returns to the
# opening, with a new cadence. Keep the musical pulse independent of game timers.
SCORES = {
    'havana': (62, 'major', 105, 73, 24, '14516451',
               '3-5.6-53 4-6-5.43 2-57-654 3--.1-23 6-53-2.1 4-65-43. 2.557-92 1---.235'),
    'nassau': (62, 'dorian', 121, 40, 71, '17415371',
               '1-35-31. 7-54-32. 46-54-32 1--3-5.. 5.577-65 3-57-865 42-72-4. 3-21--..'),
    'santo': (65, 'major', 83, 68, 46, '16453251',
              '5--3-1 6--5-3 4-68-6 5---.2 3-57-5 4--3-2 2-57-9 8----.'),
    'sanjuan': (60, 'major', 115, 24, 73, '14251651',
                '3.553-21 4-6.8-64 2-46.542 5--7-9.. 8.5-38-5 6-3.1-23 2-45-72. 1---.123'),
    'willemstad': (63, 'major', 95, 12, 71, '13642551',
                   '5-3. 7-5. 63-1 4--- 2-46 5.72 9-75 8---'),
    'cartagena': (62, 'minor', 89, 71, 41, '16457351',
                  '5--3-21. 6---53-1 4-68-6.4 5----.32 7-42-4.2 3-57-5.3 2--5-72. 1------.'),
    'hideaway': (67, 'major', 111, 21, 40, '15144651',
                 '3-5-8- 7-5-2- 3-2135 6----. 4-6486 3-1-6- 5-7242 1---.2'),
    'soundings': (62, 'dorian', 67, 46, 73, '17461371',
                  '1---.25- 4----... 6--4.82- 3---.... 5--9---8 7---.5.. 4--2--7. 1---....'),
    'undertow': (60, 'phrygian', 128, 60, 42, '12165241',
                 '1--2-15. 2--6-42. 1.13-51. 6---5-3. 5-57-54. 6-42-4.. 4-6-82-4 1---.21.'),
}
MODES = {'major': [0, 2, 4, 5, 7, 9, 11], 'minor': [0, 2, 3, 5, 7, 8, 10],
         'dorian': [0, 2, 3, 5, 7, 9, 10], 'phrygian': [0, 1, 3, 5, 7, 8, 10]}


def compose(name, midi):
    key, mode, bpm, lead, reply, chords, notes = SCORES[name]
    bars = notes.split()
    width = len(bars[0])
    assert len(chords) == len(bars) == 8 and all(len(bar) == width for bar in bars)
    dark, deep = name == 'undertow', name == 'soundings'
    dance = name in ('havana', 'sanjuan', 'willemstad')
    rng = Random(name)
    tempo = mido.bpm2tempo(bpm)
    score = mido.MidiFile(ticks_per_beat=480)
    events = [(0, mido.MetaMessage('set_tempo', tempo=tempo))]
    parts = [lead, reply, 42 if dark else 32, 45 if dark else 46 if deep else 24,
             48 if dark else 49, 47 if dark else 11, 61 if dark else 40]
    for i, voice in enumerate(parts):
        events.append((0, mido.Message('program_change', channel=i, program=voice)))
        events.append((0, mido.Message('control_change', channel=i, control=10,
                                      value=[59, 76, 64, 39, 85, 50, 68][i])))

    def degree(d):
        return key + MODES[mode][(d-1) % 7] + 12*((d-1)//7)

    def play(part, pos, pitch, length, strength):
        start = round(pos * 240) + rng.randrange(0, 10)
        for offset, velocity in [(0, strength + rng.randint(-4, 4)), (round(240*length), 0)]:
            events.append((start + offset, mido.Message('note_on', channel=part,
                                                       note=pitch, velocity=velocity)))

    # Two complete passes so reverb and sustained strings wrap over the downbeat.
    for section in range(8):
        phrase = section % 4
        for j in range(8):
            idx = [4, 5, 2, 3, 0, 1, 6, 7][j] if phrase == 2 else j
            root = int(chords[idx])
            t = (section * 8 + j) * width
            pulse = 3 if width == 6 else 2
            bass = degree(root) - 24
            if bass < 40:
                bass += 12
            play(2, t, bass, width*.76 if deep else pulse*.88, 65 if not dark else 93)
            if not deep:
                play(2, t + width/2 + (-.5 if dance else 0), bass + 7, pulse*.71, 55 if not dark else 83)
            triad = [degree(root + x) for x in (0, 2, 4)]
            if phrase in (1, 2) or deep or dark:
                for n in triad:
                    play(4, t, n-12, width-.09, (47 if deep else 61) if not dark else 84)
            for k in range(width):
                if dark:
                    play(3, t+k, triad[[0, 0, 2, 0, 1, 0, 2, 1][k]]-12, .69, 96 if k in (0,3,6) else 68)
                    if k in (0, 3, 6):
                        play(5, t+k, bass, .91, 95 if not k else 74)
                        play(9, t+k, 36 if not k else 41, .7, 97)
                    if phrase == 3 and j % 2 and k > 4:
                        play(9, t+k, 38, .4, 52 + k*4)
                elif deep:
                    if k == 5 and j % 2 == 0:
                        play(5, t+k, triad[2]+12, 2.8, 42)
                elif dance:
                    if k in (1, 4, 7):
                        for u, n in enumerate(triad):
                            play(3, t+k+.045*u, n-12, .8, 63)
                    if k in (0, 3, 6):
                        play(9, t+k, [64, 63, 62][k//3], .6, 54 if k else 63)
                    if phrase != 2:
                        play(9, t+k, 82, .3, 39 if k % 2 else 27)
                else:
                    play(3, t+k, triad[[0,2,1,0,1,2,1,2][k]]-12, 1.46, 58 if k % pulse else 75)
                    if k % pulse == 0 and phrase != 2:
                        play(9, t+k, 41 if not k else 37, .7, 51 if k else 68)
            tune = bars[idx]
            for k, symbol in enumerate(tune):
                if not symbol.isdigit():
                    continue
                length = 1 + len(tune[k+1:]) - len(tune[k+1:].lstrip('-'))
                answer = phrase == 2 or (j in (3, 7) and phrase != 3)
                n = degree(int(symbol)) - (12 if dark else 0)
                play(int(answer), t+k, n, length*.93, (89 if dark else 69) + (6 if k == 0 else 0))
                if phrase == 3 and not deep and k == 0:
                    play(6, t+k, n+12 if dark else n-12, length*.89, 71 if dark else 47)
    track = score.add_track()
    last = 0
    for tick, event in sorted(events, key=lambda e: e[0]):
        track.append(event.copy(time=tick-last))
        last = tick
    score.save(midi)
    return round(44100 * tempo / 1e6 * width * 16)


def render(sf2):
    with tempfile.TemporaryDirectory() as folder:
        midi, raw, loop = [Path(folder)/s for s in ('cue.mid', 'raw.wav', 'loop.wav')]
        for name in SCORES:
            frames = compose(name, midi)
            subprocess.run(['fluidsynth', '-ni', '-q', '-g', '.48', '-F', raw, sf2, midi], check=True)
            with wave.open(str(raw)) as src, wave.open(str(loop), 'wb') as dst:
                dst.setparams(src.getparams())
                src.setpos(frames)
                dst.writeframes(src.readframes(frames))
            master(loop, 'score-' + name, '80k')


if __name__ == '__main__':
    render(sys.argv[1])
