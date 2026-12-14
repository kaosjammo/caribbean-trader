"""Render the tavern set and story score with FluidSynth and GeneralUser GS."""
import random
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import mido
from mix import master

# The pilot's call leaps a fifth, then crosses the octave and falls back.
# A different answer from the shore closes each version of Amara's story.
# Each row has eight bars. Digits are scale degrees, a = tenth, b = eleventh,
# c = twelfth, v = leading note below tonic. A dash sustains, a dot breathes.
CALL = '1--5-98- 7----.53 6---5-32 4-----.. 1--5-98- 7--5--.3 4-6-5-2- 1-------'
ANSWER = '8--a9-85 7-5----- 6--98-65 4---.5-6 8---a-98 9--7-52- 3---4-32 1-----..'
GALE = '1.15-98. 72-72-5. 6.68-53. 4--2-65. 1.15-98. 72-72-5. 4-62-47. 1---.521'
MARCH = '1--51-35 7-52--7. 6--86-53 4---2.45 1--58-9a 9-75--2. 4-65-742 1---..15'
HOME = '1--5-98- 7--5---- 8--65-43 4--2---- 3--5-89- a---.98- 9--7--52 1-------'
ASH = '1--5-98- 7----... 6---.532 4---.2.. 1--5-98- 7---.2.. 4---2--- 1--.....'
REEF = '1--5-98- 7-5-2--- 6--8-53- 4--2---- 1----5-8 9---5-72 3-----2- 1----...'
# Key, mode, tempo, lead, second voice, arrangement, bass degrees, first and second phrase.
# A quiet statement, answer, instrumental break and return form a complete song.
SCORES = {
    'pilot': (62,'minor',76,73,40,'lantern','17661541',REEF,ANSWER),
    'squall': (62,'minor',132,42,60,'storm','17641541',GALE,MARCH),
    'blockade': (62,'minor',108,60,48,'siege','17641541',MARCH,GALE),
    'lastwatch': (62,'phrygian',148,42,61,'storm','17641541',GALE,
                  '1.215.21 7..57.52 6-65-312 4--2.4-2 1.23-578 9-75-275 4642.4-2 1--1..21'),
    'safe': (62,'major',100,60,40,'fanfare','15641551',HOME,ANSWER),
    'wreck': (62,'minor',61,42,68,'elegy','17641541',ASH,REEF),
    'lanterns': (62,'major',85,40,73,'home','15641551',HOME,ANSWER),
    'bargain': (62,'dorian',78,71,24,'lantern','17641541',CALL,HOME),
    'seal': (62,'minor',69,60,42,'elegy','17641541',MARCH,ASH),
    'stakes': (57,'dorian',116,45,71,'wager','17451351',
               '1..5-.31 72..4-2. 4.6.5.42 5--2...7 1..5-83. 3.757.5. 2.4.5.7. 1---..v.',
               '8.5.1-.. 7.5.2-.. 4.6.8-64 5..2.7.. 8-31-53. 7-53..5. 2-57..2. 1---....'),
    # A new instrumental setting of the traditional shanty, with no recorded parts.
    'sailor': (62,'dorian',116,21,40,'stomp','17171717',
               '5-555-55 5135---- 4-444-44 4v24---- 5-555-55 5678--65 4-2-v-2- 1-------',
               '5---5--5 5135---- 4---4--4 4v24---- 5---5--5 5678--65 4-2-v-2- 1-------'),
    'quay': (60,'major',105,40,21,'reel','14516351',
             '1358-5 4686-4 5-7275 31-35- 6386-5 357a-7 9-7572 1---.2',
             '8-a98- 6-8646 7-9597 8531-- 6-8a86 75-357 9-5752 1---.5'),
    'oars': (60,'dorian',90,53,21,'stomp','17411751',
             '1---35-8 7--5..42 4-68-654 3-1---.. 1---35-8 7--5.742 5-7-5-2- 1-----..',
             '8---5-38 7-52---- 4---68-6 5--31-.. 8-53-1.3 7-54-2.4 5-57-9-7 8-----..'),
    'corks': (65,'major',74,24,73,'air','16415351',
              '3--581 6--3-. 4-6864 5---.3 2--579 7-5375 9-7-2- 1-----',
              '8-5-31 6---.3 4-68-6 5--318 7--529 a--753 2-7572 1---..'),
}
SCALES = {'major':[0,2,4,5,7,9,11], 'minor':[0,2,3,5,7,8,10],
          'dorian':[0,2,3,5,7,9,10], 'phrygian':[0,1,3,5,7,8,10]}


def arrange(name, dest):
    key, mode, bpm, lead, response, style, roots, a, b = SCORES[name]
    tavern = style in ('reel','stomp','air')
    danger = style in ('storm','siege')
    broad = style in ('home','fanfare')
    sparse = style in ('lantern','elegy','air')
    # Two phrases for battle and cinematic loops, four for full arrangements.
    phrases = [a,b,a,b] if tavern or broad or name in ('pilot','blockade') else [a,b]
    width = len(a.split()[0])
    beat = 3 if width == 6 else 2
    rng = random.Random(name)
    tempo = mido.bpm2tempo(bpm)
    events = [(0, mido.MetaMessage('set_tempo',tempo=tempo))]
    parts = [lead,response,43 if danger else 42,48 if danger else 49,
             45 if danger else 24 if tavern else 46,47,52,60,11]
    for i, instrument in enumerate(parts):
        events.append((0,mido.Message('program_change',channel=i,program=instrument)))
        for cc,value in [(10,[61,76,64,45,83,56,65,74,36][i]),(91,38 if tavern else 64)]:
            events.append((0,mido.Message('control_change',channel=i,control=cc,value=value)))

    def degree(d):
        return key + SCALES[mode][(d-1)%7] + 12*((d-1)//7)

    def play(part,t,note,length,vel):
        start = round(t*240)+rng.randint(0,10)
        for dt,v in [(0,vel+rng.randint(-4,4)),(round(length*240),0)]:
            events.append((start+dt,mido.Message('note_on',channel=part,note=note,velocity=v)))

    for section, melody in enumerate(phrases*2):
        i = section%len(phrases)
        last = i==len(phrases)-1
        assert len(melody.split())==8
        for bar, line in enumerate(melody.split()):
            assert len(line)==width,(name,line)
            t = (section*8+bar)*width
            root = int(roots[bar])
            if name=='sailor' and bar in (3,7):
                root = 7 if bar==3 else 1
            chord = [degree(root+j) for j in (0,2,4)]
            bass = chord[0]-24
            if bass<36: bass+=12
            # A breath just before the phrase comes home.
            break_bar = bar==6 and last and not danger
            if not break_bar:
                play(2,t,bass,width*.91 if sparse else beat*.85,74 if danger else 56)
                if not sparse:
                    play(2,t+width/2,bass+7,beat*.71,62)
            if not tavern and not break_bar and (i or not sparse or bar>2):
                # Swell the string desk behind the call, then leave space for its answer.
                for k,expression in [(0,58),(.47,104 if danger else 89),(.94,62)]:
                    events.append((round((t+width*k)*240),mido.Message('control_change',channel=3,control=11,value=expression)))
                for n in chord:
                    play(3,t,n-12,width-.12,88 if danger else 63)
            if (last or i==1) and style in ('home','siege','stomp','elegy','lantern') and bar in (1,3,5,7):
                for n in chord[:2]:
                    play(6,t,n-12,width-.2,50 if sparse else 63)
            for k, symbol in enumerate(line):
                pos=t+k
                if symbol not in '.-':
                    d='v123456789abc'.index(symbol)
                    length=1+len(line[k+1:])-len(line[k+1:].lstrip('-'))
                    part = int(i in (1,2) or (tavern and bar%2 and not last))
                    low = (danger or (style=='elegy' and not part) or (name=='oars' and not part))
                    pitch = degree(d)-(12 if low else 0)
                    v=83 if danger or broad else 65 if sparse else 74
                    play(part,pos,pitch,length*.91,v+(7 if k==0 else 0))
                    if last and k==0 and (danger or broad):
                        play(7,pos,degree(d)-(0 if danger else 12),min(width-1,length)*.8,72)
                    if sparse and k==0 and bar in (0,4):
                        play(8,pos,degree(d)+12,3.7,44)
                if break_bar: continue
                if danger:
                    # A 3+3+2 accent against the straight watch bell.
                    accent=k in (0,3,6)
                    play(4,pos,chord[[0,2,1,0,2,1,0,1][k]]-12,.69,101 if accent else 70)
                    if accent:
                        play(5,pos,bass,.88,101 if not k else 77)
                        play(9,pos,36 if not k else 41,.6,107 if not k else 89)
                    if i and bar%2 and k>=5:
                        play(9,pos,38,.32,37+k*6)
                    if k==0 and bar in (0,4) and i!=2: play(9,pos,49,.45,60)
                elif sparse:
                    if k in (0,2,3,5) and (style!='elegy' or bar%2):
                        play(4,pos,chord[[0,1,2,1,2,0][k]]-12,2.1,51+(7 if k==0 else 0))
                elif k%beat==0:
                    play(9,pos,36 if not k else 37,.5,72 if not k else 54)
                    if broad: play(5,pos,bass,.91,68)
                    if tavern and i!=2: play(9,pos+.06,39,.5,42 if k else 34)
                elif k%beat==beat-1:
                    for j,n in enumerate(chord):
                        play(4,pos+j*.052,n-12,.86,64 if tavern else 51)
                    if i!=2: play(9,pos,82,.4,52)
    score=mido.MidiFile(ticks_per_beat=480)
    track=score.add_track()
    tick=0
    for start,event in sorted(events,key=lambda e:e[0]):
        track.append(event.copy(time=start-tick))
        tick=start
    score.save(dest)
    return round(44100*tempo/1e6*len(phrases)*4*width)


def render(bank, cues):
    with tempfile.TemporaryDirectory() as folder:
        mid,raw,loop=[Path(folder)/s for s in ('voice.mid','take.wav','loop.wav')]
        for name in cues:
            frames=arrange(name,mid)
            subprocess.run(['fluidsynth','-ni','-q','-g','.4','-F',raw,bank,mid],check=True)
            with wave.open(str(raw)) as src,wave.open(str(loop),'wb') as out:
                out.setparams(src.getparams())
                src.setpos(frames)
                out.writeframes(src.readframes(frames))
            master(loop,'cue-'+name,'80k')


if __name__=='__main__':
    render(sys.argv[1],sys.argv[2:] or SCORES)
