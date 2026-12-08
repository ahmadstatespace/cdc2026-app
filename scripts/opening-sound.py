"""Opening sound (assets/sounds/aloha.m4a). Usage: python3 scripts/opening-sound.py out.wav, then
afconvert -f m4af -d aac -b 96000 out.wav assets/sounds/aloha.m4a

Original 'aloha' opening chime: a ukulele-style strum (Karplus-Strong plucked strings)
over a soft ocean-wave swell, then a little three-note sparkle. Fully synthesized."""
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter

FS = 44100
DUR = 2.6
rng = np.random.default_rng(7)
out = np.zeros(int(FS * DUR))

def note(name):
    names = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
    n, octave = name[:-1], int(name[-1])
    return 440.0 * 2 ** ((names[n] + 12 * (octave + 1) - 69) / 12)

def pluck(freq, length, brightness=0.5, decay=0.996):
    n = int(FS / freq)
    buf = rng.uniform(-1, 1, n)
    b, a = butter(1, min(0.99, brightness))  # softer attack = nylon-string feel
    buf = lfilter(b, a, buf)
    y = np.zeros(int(FS * length))
    for i in range(len(y)):
        y[i] = buf[i % n]
        buf[i % n] = decay * 0.5 * (buf[i % n] + buf[(i + 1) % n])
    return y

def add(sig, t, gain):
    i = int(t * FS)
    seg = sig[: len(out) - i]
    out[i : i + len(seg)] += gain * seg

# Down-strum of a ukulele's open strings (G4 C4 E4 A4 = a sunny C6 chord), then an up-strum.
for k, s in enumerate(['G4', 'C4', 'E4', 'A4']):
    add(pluck(note(s), 2.2, 0.45), 0.02 + k * 0.022, 0.55)
for k, s in enumerate(['A4', 'E4', 'C4']):
    add(pluck(note(s), 1.8, 0.35), 0.40 + k * 0.018, 0.32)
# Sparkle: E5 G5 C6.
for k, s in enumerate(['E5', 'G5', 'C6']):
    add(pluck(note(s), 1.6, 0.6, 0.9965), 0.78 + k * 0.13, 0.42 - k * 0.05)

# Ocean swell: band-limited noise rising and falling under the music.
noise = rng.normal(0, 1, len(out))
b, a = butter(2, [120 / (FS / 2), 1400 / (FS / 2)], btype='band')
wave = lfilter(b, a, noise)
t = np.linspace(0, DUR, len(out))
wave *= np.sin(np.pi * np.clip(t / DUR, 0, 1)) ** 2
out += 0.10 * wave / np.max(np.abs(wave))

# Gentle tail fade, then normalize.
fade = int(0.5 * FS)
out[-fade:] *= np.linspace(1, 0, fade) ** 2
out = 0.25 * out / np.max(np.abs(out))  # peak about -12 dBFS: a soft chime, not an alarm
wavfile.write(sys.argv[1], FS, (out * 32767).astype(np.int16))
