"""Master offline tracks with measured two-pass EBU R128 loudness and peak headroom."""
import json
from pathlib import Path
import subprocess
import sys


def master(source, name, bitrate='80k'):
    base = ['ffmpeg', '-nostdin', '-hide_banner', '-y', '-i', str(source),
            '-vn', '-map_metadata', '-1', '-af']
    setting = 'loudnorm=I=-16.5:LRA=11:TP=-2.3'
    report = subprocess.run(base + [setting + ':print_format=json', '-f', 'null', '-'],
                            capture_output=True, check=True, text=True).stderr
    levels = json.JSONDecoder().raw_decode(report[report.rindex('{'):])[0]
    for key in ('I', 'LRA', 'TP', 'thresh'):
        setting += f':measured_{key}=' + levels['input_' + key.lower()]
    setting += ':offset=' + levels['target_offset'] + ':linear=true'
    subprocess.run(base + [setting, '-loglevel', 'error', '-ar', '32000', '-ac', '2',
                           '-compression_level', '0', '-b:a', bitrate, str(Path('assets') / (name + '.mp3'))], check=True)
    print(name, levels['input_i'], flush=True)


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    for file, track in [('Haul_Away,_Joe.ogg', 'haul-away-joe'), ('Leis_a_Lurrighan.ogg', 'lurrighan'),
                        ('Shenandoah_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3', 'shenandoah')]:
        master(folder / file, track)
