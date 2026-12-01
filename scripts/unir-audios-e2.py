"""Une las diez etapas por idioma y obtiene cortes exactos desde muestras PCM.

Uso: python scripts/unir-audios-e2.py ORIGEN SALIDA RUTA_FFMPEG
No altera los originales. Genera quibar_estacion2-es.mp3, quibar_estacion2-en.mp3 y cortes.json.
"""
import hashlib
import json
import subprocess
import sys
import wave
from pathlib import Path

source, output = (Path(p).resolve() for p in sys.argv[1:3])
ffmpeg = sys.argv[3]
output.mkdir(parents=True, exist_ok=True)
scratch = Path('tmp/quibar-audios/e2-union').resolve()
scratch.mkdir(parents=True, exist_ok=True)
rate, gap = 44100, 17640  # 0,4 s entre etapas; el visor no reproduce ese intervalo.
manifest = []

def decode(file):
    return subprocess.run([ffmpeg, '-v', 'error', '-i', str(file), '-f', 's16le',
                           '-ac', '1', '-ar', str(rate), '-'], capture_output=True, check=True).stdout

for language, folder in [('es', 'español'), ('en', 'ingles')]:
    files = [source / folder / f'{language}_{i}.mp3' for i in range(1, 11)]
    assert all(p.is_file() for p in files), f'Faltan etapas de {language}'
    samples, cues = 0, []
    wav = scratch / f'union-{language}.wav'
    with wave.open(str(wav), 'wb') as stream:
        stream.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
        for stage, file in enumerate(files):
            pcm = decode(file)
            count = len(pcm) // 2
            assert count > rate and any(pcm), f'Grabación vacía: {file.name}'
            cues.append(dict(etapa=stage, inicio=round(samples / rate, 6),
                             fin=round((samples + count) / rate, 6), original=file.name,
                             sha256Original=hashlib.sha256(file.read_bytes()).hexdigest()))
            stream.writeframesraw(pcm)
            samples += count
            if stage < 9:
                stream.writeframesraw(b'\x00\x00' * gap)
                samples += gap
    name = f'quibar_estacion2-{language}.mp3'
    target = output / name
    subprocess.run([ffmpeg, '-v', 'error', '-y', '-i', str(wav), '-codec:a', 'libmp3lame',
                    '-b:a', '128k', '-map_metadata', '-1', '-write_xing', '1',
                    '-metadata', f'title=Quibar - Estacion 2 ({language.upper()})',
                    '-metadata', 'artist=Quibar', str(target)], check=True)
    decoded_samples = len(decode(target)) // 2
    assert decoded_samples == samples, f'Duración de salida diferente en {name}'
    manifest.append(dict(estacionId=2, idioma=language, archivo=name,
                         urlAudio=f'https://assets.ambidiestro.dev/ar/audio/quibar_estacion2-{language}.mp3',
                         bytes=target.stat().st_size, sha256=hashlib.sha256(target.read_bytes()).hexdigest(),
                         duracion=round(samples / rate, 6), frecuencia=rate, tramos=cues))
    print(f'{name}: 10 etapas, {samples / rate:.3f} segundos, {target.stat().st_size} bytes', flush=True)
(output / 'cortes.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
