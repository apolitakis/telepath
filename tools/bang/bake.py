"""Builds `public/sounds` and `src/assets/gun-sounds.json` from free recordings of real guns. See docs/SOUND.md.

  python3 tools/bang/bake.py <Free Firearm Sound Library> <game-sound-effects>/public/sounds [gun ...]

With names of guns it makes only their shots again and keeps every other sound as it is, to the last sample.

Needs numpy, scipy and soundfile, and ffmpeg for the MP3s. Takes about a minute.
"""
import json
import os
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from math import gcd

import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt, sosfiltfilt

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from recipe import FOLDERS, HANDS, SHOTS, THINGS  # noqa: E402

LIB, SFX, *ONLY = sys.argv[1:]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
# Pushed hard, a sound grows overtones, and at twice the final rate they don't fold back down.
R = 96_000
OUT = 48_000
INDEX = os.path.join(ROOT, 'src', 'assets', 'gun-sounds.json')
# Every sound starts this long before its loudest edge, so the edge itself is never cut.
LEAD = 0.002
rng = np.random.default_rng(7)


def db(x):
    return 10 ** (x / 20)


def band(x, kind, hz, order=2):
    return sosfilt(butter(order, hz, kind, fs=R, output='sos'), x, axis=0)


def events(path):
    """Start and length, in seconds, of everything that happens in a recording."""
    x, r = sf.read(path, always_2d=True, dtype='float32')
    m = x[:, np.argmax(np.abs(x).max(0))]
    h = int(r * 0.005)
    n = len(m) // h
    level = 20 * np.log10(np.abs(m[:n * h]).reshape(n, h).max(1) + 1e-9)
    gate = max(np.percentile(level, 20) + 14, level.max() - 34)
    found, i = [], 0
    while i < n:
        if level[i] <= gate:
            i += 1
            continue
        last = j = i
        while j < n and j - last < 30:
            if level[j] > gate:
                last = j
            j += 1
        found.append((i * h / r, (last - i + 1) * h / r))
        i = j
    return found


def library(name):
    return os.path.join(LIB, 'Master Tracks', FOLDERS[name[0]], name + '.wav')


def cut(where, after, before=0.004):
    """One event as stereo at R. `after` is how much to keep from its start, or None for as long as it lasts."""
    name, *at = where
    path = library(name)
    start, long = at if len(at) == 2 else events(path)[at[0]]
    r = sf.info(path).samplerate
    first = max(0, int((start - before) * r))
    x, _ = sf.read(path, start=first, frames=int((before + (after or long + 0.12)) * r), always_2d=True, dtype='float64')
    x = x[:, :2] if x.shape[1] > 1 else np.repeat(x, 2, 1)
    g = gcd(r, R)
    x = resample_poly(x, R // g, r // g, axis=0)
    return band(x - x.mean(0), 'highpass', 28)


def speed(x, by):
    """Slower is deeper, as on tape."""
    return x if by == 1 else resample_poly(x, 1000, round(1000 * by), axis=0)


def onset(x):
    m = np.abs(x).max(1)
    return int(np.argmax(m > 0.25 * m.max()))


def line_up(x, n):
    """Puts the edge at LEAD and makes it n samples long."""
    at = onset(x) - int(LEAD * R)
    x = np.concatenate([np.zeros((max(0, -at), 2)), x[max(0, at):]])
    return np.concatenate([x, np.zeros((max(0, n - len(x)), 2))])[:n]


def follow(x, release):
    """How loud it is right now: up at once, down in `release` seconds."""
    m = maximum_filter1d(np.abs(x).max(1), int(0.0008 * R))
    keep = np.exp(-1 / (release * R / 8))
    # An eighth of the steps is plenty for an envelope.
    e = m[:len(m) // 8 * 8].reshape(-1, 8).max(1)
    for i in range(1, len(e)):
        e[i] = max(e[i], e[i - 1] * keep)
    return np.interp(np.arange(len(x)), np.arange(len(e)) * 8 + 4, e)


def squeeze(x, much, release=0.012):
    """Lifts what is quiet toward what is loud. A raw shot is a needle: 40 dB down after a twentieth of a second, while an ear next to it hears a roar."""
    e = follow(x, release)
    top = e.max()
    return x * np.minimum((np.maximum(e, top * 1e-4) / top) ** -much, db(30))[:, None]


def fade(n, hold, steep=1.0):
    """Down 30 dB after `hold` seconds."""
    t = np.maximum(0, np.arange(n) / R - LEAD)
    return (10 ** (-1.5 * (t / hold) ** steep))[:, None]


def normal(x, to=1.0):
    return x * (to / max(1e-9, np.abs(x).max()))


def push(x, drive):
    return np.tanh(x * drive) / np.tanh(drive)


def tilt(x, much):
    low, body, bite, air = much
    out = x.copy()
    for hz, gain in (((40, 200), low), ((450, 1300), body), ((2000, 4500), bite)):
        out += sosfiltfilt(butter(1, hz, 'bandpass', fs=R, output='sos'), x, axis=0) * (db(gain) - 1)
    return out + sosfiltfilt(butter(1, 8000, 'highpass', fs=R, output='sos'), x, axis=0) * (db(air) - 1)


def limit(x, top):
    """Never above `top`, and it lets go within a few milliseconds."""
    e = maximum_filter1d(np.abs(x).max(1), int(0.003 * R))
    g = np.minimum(1, top / np.maximum(e, 1e-9))
    w = np.hanning(int(0.0015 * R))
    g = np.minimum(g, np.convolve(np.pad(g, len(w), mode='edge'), w / w.sum(), 'same')[len(w):-len(w)])
    return np.clip(x * g[:, None], -top, top)


def finish(x, seconds, top=0.94):
    """Limited, at the final rate, and with an end that doesn't click."""
    n = min(len(x), int(seconds * R))
    x = x[:n].copy()
    tail = int(min(0.06, seconds * 0.3) * R)
    x[-tail:] *= np.linspace(1, 0, tail)[:, None] ** 2
    x[:16] *= np.linspace(0, 1, 16)[:, None]
    return resample_poly(limit(x, top), 1, R // OUT, axis=0)


def loudness(x, r=OUT):
    """The loudest tenth of a second, in decibels, as an ear weighs it: little bass, more bite."""
    y = sosfilt(butter(2, 90, 'highpass', fs=r, output='sos'), x, axis=0)
    y = y + 0.6 * sosfilt(butter(1, 1800, 'highpass', fs=r, output='sos'), y, axis=0)
    w = int(0.1 * r)
    p = np.convolve((y ** 2).mean(1), np.ones(w) / w)
    return 10 * np.log10(p.max() + 1e-12)


def bloom(x, hold, much):
    """The roar. In an open field a shot is over after a hundredth of a second, and only walls and ground make it a gun for an ear.
    So its own first instant is smeared into noise that dies like the air in front of a barrel: the top at once, the chest last. New noise for every take, so no two are alike."""
    spark = normal(x[:int(0.028 * R)])
    n = len(x)
    t = np.arange(n) / R
    out = np.zeros((n, 2))
    for (low, high), long, gain in zip(((110, 480), (480, 2300), (2300, 11000)), (0.42, 0.3, 0.15), much):
        # Most of it is gone at once, and the rest takes its time.
        wash = rng.standard_normal((n, 2)) * (0.8 * np.exp(-t / (hold * long * 0.22)) + 0.2 * np.exp(-t / (hold * long)))[:, None]
        # Both ears share most of it, or it would sit beside the head instead of in front.
        wash = wash * 0.55 + wash.mean(1, keepdims=True) * 0.85
        y = band(fftconvolve(spark, wash, axes=0)[:n], 'bandpass', (low, high))
        out += y / np.sqrt((y[:int(0.02 * R)] ** 2).mean()) * gain
    return out


def shot(how, take, k, bend):
    behind, near = take
    hold, pace = how['hold'], how['speed'] * bend
    n = int((hold * 2.4 + 0.05) * R)
    after = (hold * 2.4 + 0.1) * pace
    raw = normal(line_up(speed(cut(behind, after), pace), n))
    mix = push(squeeze(raw, how['squeeze']) * fade(n, hold, 0.8) * 0.9, how['drive']) * 0.8 + bloom(raw, hold, how['bloom'])
    if 'under' in how:
        others, slow, much = how['under']
        deep = normal(line_up(speed(cut(others[k % len(others)], after * 1.2), slow * bend), n))
        mix += (band(push(squeeze(deep, how['squeeze']) * fade(n, hold, 0.8), how['drive']), 'lowpass', 2200) * 0.6 + bloom(deep, hold * 1.2, (how['bloom'][0], how['bloom'][1] * 0.6, 0))) * much
    if near:
        close = normal(line_up(speed(cut(near, 0.1), pace), n))
        mix += normal(band(close, 'highpass', 1700)) * fade(n, 0.03) * how['crack']
    hz, end, seconds, much = how['thump']
    t = np.maximum(0, np.arange(n) / R - LEAD)
    # The fall of its pitch is steep at first, like a drum's.
    turn = np.cumsum(end + (hz * bend - end) * np.exp(-t / (seconds * 0.3))) / R
    thump = np.sin(2 * np.pi * turn) * np.minimum(1, t / 0.0015) * np.exp(-t / (seconds * 0.45))
    mix += push(thump[:, None] * 1.1, 1.5) * much
    if 'boom' in how:
        hz, end, seconds, much = how['boom']
        # It waits for the crack, so that the two don't push each other down, and then it leans on you.
        late = np.maximum(0, t - 0.009)
        turn = np.cumsum((end + (hz - end) * np.exp(-late / (seconds * 0.22))) * bend) / R
        swell = np.sin(2 * np.pi * turn) * np.minimum(1, late / 0.012) * (0.75 * np.exp(-late / (seconds * 0.28)) + 0.25 * np.exp(-late / (seconds * 0.8)))
        # Air is never a pure tone. Low noise around it rolls.
        roll = band(rng.standard_normal((n, 2)), 'bandpass', (end * 0.9, hz * 1.6))
        roll = (roll * 0.3 + roll.mean(1, keepdims=True) * 0.7) / np.sqrt((roll ** 2).mean()) * 0.3 * np.minimum(1, late / 0.02)[:, None] * np.exp(-late / (seconds * 0.55))[:, None]
        low = swell[:, None] + roll
        # Pushed a little to one side, so that the octave above comes along too.
        boom = np.tanh(low * 2.2 + 0.35) - np.tanh(0.35)
        boom = band(band(boom, 'lowpass', 420), 'highpass', 26)
    if 'air' in how:
        # Gas instead of powder: a puff that closes.
        puff = band(rng.standard_normal((n, 2)), 'bandpass', (500, 2600)) * np.minimum(1, t / 0.004)[:, None] * np.exp(-t / 0.03)[:, None]
        mix += normal(puff) * how['air']
    mix = tilt(mix, how['tilt'])
    out = push(normal(mix), how['glue']) * 1.05
    if 'boom' in how:
        # After the glue, which would flatten it, and with the roar out of its way.
        out = band(out, 'highpass', 70, 1) * 0.86 + boom * how['boom'][3]
    return finish(out, hold * 2.4)


def distant(where, far, pace, seconds):
    """What a shot is for somebody else, or for a wall: no needle, mostly the air between."""
    n = int(seconds * R)
    x = line_up(speed(cut(where, seconds * pace + 0.05), pace), n)
    x = normal(squeeze(normal(x), 0.5, 0.03) * fade(n, seconds * 0.55, 0.9))
    x = band(push(x, 2), 'lowpass', 3200 if far else 7500, 1)
    return finish(normal(x), seconds, 0.9)


def hand(where):
    """Metal in a hand. Recorded in a quiet room, close, so it needs little: the rumble out, the needle down."""
    x = cut(where, None, 0.006)
    x = band(x, 'highpass', 110)
    x = push(squeeze(normal(x), 0.25, 0.02), 1.4)
    return finish(normal(x).mean(1, keepdims=True).repeat(2, 1), min(1.3, len(x) / R), 0.9)


def thing(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(SFX, path + '.mp3'), '-ac', '2', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, 'float32').reshape(-1, 2).astype('float64')
    m = np.abs(x).max(1)
    loud = np.flatnonzero(m > m.max() * 0.004)
    x = x[max(0, int(np.argmax(m > m.max() * 0.06)) - int(LEAD * R)):loud[-1] + 1]
    return finish(normal(x), min(1.5, len(x) / R), 0.9)


def even(takes, to):
    """Takes of the same thing are equally loud. What makes them differ is everything else."""
    out = []
    for x in takes:
        g = db(to - loudness(x))
        out.append(x * min(g, 0.97 / np.abs(x).max()))
    return out


def gun(name):
    how = SHOTS[name]
    takes = [shot(how, t, k, 1) for k, t in enumerate(how['takes'])]
    for bend in how.get('again', ()):
        takes += [shot(how, t, k + 1, bend) for k, t in enumerate(how['takes'])]
    parts = {'shot': even(takes, -11)}
    long = {'rifle': 1.3, 'shotgun': 1.1, 'revolver': 0.9}.get(name, 0.6)
    if 'far' in how:
        parts['far'] = even([distant(w, True, how['speed'], long) for w in how['far']], -15)
    if 'mid' in how:
        parts['mid'] = even([distant(w, False, how['speed'], long) for w in how['mid']], -13)
    return name, parts


def hands(name):
    return f'{name}-hands', {part: even([hand(w) for w in takes], -20) for part, takes in HANDS[name].items()}


def things(_):
    return 'things', {part: even([thing(p) for p in paths], -18) for part, paths in THINGS.items()}


def work(job):
    make, name = job
    name, parts = make(name)
    # A whisper of noise hides the steps of 16 bits in a fading tail.
    return name, {part: [x + (rng.random(x.shape) - rng.random(x.shape)) / 65536 for x in takes] for part, takes in parts.items()}


def kept(file):
    """The sounds as the last bake left them."""
    with open(INDEX) as f:
        found = json.load(f)[file]
    x = sf.read(os.path.join(ROOT, 'public', 'sounds', file + '.flac'), always_2d=True)[0]
    return [(name, {part: [x[round(at * OUT):round(at * OUT) + round(long * OUT)] for at, long, _ in takes] for part, takes in parts.items()}) for name, parts in found.items()]


def sheet(file, sounds, mono):
    """All takes in one file, one after the other: where each begins, how long it is, and when its loudest moment comes. A page may hold 256 files, and the city needs most of them."""
    gap = np.zeros((int(0.01 * OUT), 2))
    at, rows, where = 0, [], {}
    for name, parts in sounds:
        begun = at
        for part, takes in parts.items():
            for x in takes:
                where.setdefault(name, {}).setdefault(part, []).append([round(at / OUT, 5), round(len(x) / OUT, 5), round(int(np.argmax(np.abs(x).max(1))) / OUT, 4)])
                rows += [x, gap]
                at += len(x) + len(gap)
        print(f'{name:16s} {(at - begun) / OUT:5.1f} s  ' + ' '.join(f'{p} {len(t)}' for p, t in parts.items()))
    whole = np.concatenate(rows)
    whole = whole.mean(1) if mono else whole
    path = os.path.join(ROOT, 'public', 'sounds', file + '.flac')
    sf.write(path, whole, OUT, format='FLAC', subtype='PCM_16', compression_level=1.0)
    print(f'{file}.flac, {os.path.getsize(path) / 1e6:.1f} MB')
    return where


if __name__ == '__main__':
    os.makedirs(os.path.join(ROOT, 'public', 'sounds'), exist_ok=True)
    with ProcessPoolExecutor() as pool:
        shots = pool.map(work, [(gun, n) for n in ONLY or SHOTS])
        if ONLY:
            new = dict(shots)
            with open(INDEX) as f:
                index = json.load(f)
            index['shots'] = sheet('shots', [(name, new.get(name, parts)) for name, parts in kept('shots')], False)
        else:
            rest = pool.map(work, [(hands, n) for n in HANDS] + [(things, 'things')])
            index = {'shots': sheet('shots', shots, False), 'hands': sheet('hands', rest, True)}
    with open(INDEX, 'w') as f:
        f.write('{\n' + ',\n'.join(f'  {json.dumps(file)}: {{\n' + ',\n'.join(f'    {json.dumps(k)}: {json.dumps(v)}' for k, v in found.items()) + '\n  }' for file, found in index.items()) + '\n}\n')
