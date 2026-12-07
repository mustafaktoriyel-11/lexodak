# Lex Odak · alarm sesi adayları (B: doğal kuyruklu, ≈4 sn) — gerçek örneklerle (VSCO-2 CE, CC0), D majör/D Dorian
#   python3 alarm.py [çıktı_klasörü]     (varsayılan /home/claude/alarm)  → lex-alarm-A-fiat.{m4a,ogg}, lex-alarm-B-ufuk.{m4a,ogg}
#   Seçilen: B → ses/alarm/lex-alarm.m4a (uygulama zili) ve android-ayar/res/raw/lex_alarm.ogg (Android bildirim sesi); --yayin ile doğrudan oraya da yazar
# Gereken: numpy, scipy, ffmpeg (örnekleri ffmpeg çözer; soundfile/librosa gerekmez). VSCO yolu: ortam değişkeni VSCO (varsayılan /home/claude/muzik/vsco).
# Örnek klasörleri: Strings/Harp, Brass/F Horn/sus, Percussion/Timpani (Timpani*), Percussion/Glock,
#   "Miscellania Raw/Misc 1/vibraring*" (tunç çan: 341 Hz tabanlı 1:1,5:2:3 kısmi sesler), "VSCO 1 Percussion/varMetal/various/agogoBell*".
# A "Fiat iustitia": FI-at ius-TI-tia ritmi, tunç çan + glockenspiel oktav üstte, sonda korno+harp Re majör, hafif timpani.
# B "Ufuk motifi": yol temasının 4–8. ölçüsü (La Sol La Si Do Si) harp+çan, sonda Re majör (pikardi) + yumuşak korno.
import os, sys, glob, re, subprocess, numpy as np
from scipy.signal import fftconvolve, butter, sosfilt, lfilter

SR = 44100
V = os.environ.get('VSCO', '/home/claude/muzik/vsco')
YAYIN = '--yayin' in sys.argv
args = [a for a in sys.argv[1:] if a != '--yayin']
OUT = args[0] if args else '/home/claude/alarm'
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(OUT, exist_ok=True)
NR = np.random.default_rng(5)
LEN = 8.0             # sn (üst sınır; gerçek bitiş -60 dB eşiğinde aranır)
FADE = 0.04           # sn (yalnız gerçek sonda 40 ms)
ESIK = -60            # dB: kuyruk bu seviyenin altına inince kırp
TEPE = -1.3           # dBFS (kodek aşımından sonra kodlanmış dosyalar ≈ -1 dBFS)

def yukle(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True)
    y = np.frombuffer(r.stdout, '<f4').astype('float64')
    a = np.abs(y); pk = a.max() or 1
    i0 = max(0, int(np.argmax(a > 0.03 * pk)) - int(0.003 * SR))   # baştaki sessizliği kırp
    return y[i0:] / pk

def f0_midi(y, t0=0.1, t1=0.5, lo=40, hi=2000):
    seg = y[int(t0 * SR):int(t1 * SR)]
    if len(seg) < 2048: seg = y[:int(0.4 * SR)]
    seg = seg - seg.mean(); n = len(seg)
    ac = np.fft.irfft(np.abs(np.fft.rfft(seg, 2 * n)) ** 2)[:n]
    a, b = int(SR / hi), int(SR / lo)
    k = a + int(np.argmax(ac[a:b])); k0 = max(k - 1, 1)
    d = ac[k0 - 1] - 2 * ac[k0] + ac[k0 + 1]
    return 69 + 12 * np.log2(SR / k / 440)

class Enst:
    """Bir klasördeki örnekler: (midi, ses) — adın nota adı, ölçülen perdeye en yakın oktava oturtulur."""
    def __init__(s, desen, t0=0.1, t1=0.5, vel=None, lo=40, hi=2000, ofs=None):
        s.L = []
        for f in sorted(glob.glob(os.path.join(V, desen))):
            m = re.search(r'_([A-G]#?)(-?\d)', os.path.basename(f))
            v = re.search(r'_v(\d)', f); v = int(v.group(1)) if v else 0
            if vel and v and v not in vel: continue
            y = yukle(f); ms = f0_midi(y, t0, t1, lo, hi)
            if m and ofs is not None:
                pc = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].index(m.group(1)); mid = pc + 12 * (int(m.group(2)) + 1) + ofs   # adlandırma bir oktav düşük (VSCO)
            elif m:
                pc = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].index(m.group(1))
                mid = min((pc + 12 * o for o in range(0, 10)), key=lambda x: abs(x - ms))
            else: mid = round(ms)   # adında nota yok (timpani): yalnız ölçülen perde
            s.L.append((mid, y))
    def al(s, midi):
        d = min(abs(m - midi) for m, _ in s.L)
        return NR.choice([i for i, (m, _) in enumerate(s.L) if abs(m - midi) == d])

def nota(bus, y, ref, midi, t, sure, vel, att=0.004, rel=0.35, pan=0.0):
    """y örneğini ref perdesinden midi'ye yeniden örnekleyerek koy; sure sn'den sonra rel sn'de kıs."""
    oran = 2 ** ((midi - ref) / 12)
    n = int((sure + rel) * SR); pos = np.arange(n) * oran
    pos = pos[pos < len(y) - 1]; n = len(pos)
    i = pos.astype(int); fr = pos - i
    z = y[i] * (1 - fr) + y[i + 1] * fr
    env = np.ones(n); na = max(2, int(att * SR)); env[:na] = np.sin(np.linspace(0, np.pi / 2, na)) ** 2
    ns = int(sure * SR)
    if ns < n: env[ns:] = np.cos(np.linspace(0, np.pi / 2, n - ns)) ** 2
    z = z * env * vel
    t0 = int(t * SR)
    L = np.cos((pan + 1) * np.pi / 4) * 1.414; R = np.sin((pan + 1) * np.pi / 4) * 1.414
    e = min(len(bus), t0 + n)
    bus[t0:e, 0] += z[:e - t0] * L; bus[t0:e, 1] += z[:e - t0] * R

def ns_(e, midi, bus, t, sure, vel, **k):
    i = e.al(midi); m, y = e.L[i]; nota(bus, y, m, midi, t, sure, vel, **k)

# ---- bronz çan: vibraring (kısmi sesler 341/520/683/1022 Hz; taban 341 Hz = MIDI 64,57) ----
BELL = [yukle(f) for f in sorted(glob.glob(V + '/Miscellania Raw/Misc 1/vibraring[34].wav')) + sorted(glob.glob(V + '/Miscellania Raw/Misc 1/vibraring[12].wav'))]
BREF = 69 + 12 * np.log2(341 / 440)
def can(bus, midi, t, sure, vel, pan=0.0, rel=0.9):
    nota(bus, BELL[int(NR.integers(len(BELL)))], BREF, midi, t, sure, vel, att=0.003, rel=rel, pan=pan)

HARP = Enst('Strings/Harp/KSHarp_*.wav', 0.05, 0.4)
HORN = Enst('Brass/F Horn/sus/MOHorn_sus_*.wav', 0.2, 0.7, vel=(1, 2))
TIMP = Enst('Percussion/Timpani/Timpani*_Hit_v[13]_rr1_Sum.wav', 0.03, 0.3, lo=60, hi=400)
GLK = Enst('Percussion/Glock/glock_medium_*.wav', 0.05, 0.4, ofs=12)   # ölçüm: C5.wav = 1054 Hz = C6

def yank(x, rt=1.5, wet=0.28):
    n = int(rt * 1.1 * SR); tt = np.arange(n) / SR; out = []
    for c in range(2):
        w = NR.normal(0, 1, n)
        lo = sosfilt(butter(2, 2400, fs=SR, output='sos'), w) * np.exp(-6.9 * tt / rt)
        hi = sosfilt(butter(2, 2400, 'high', fs=SR, output='sos'), w) * np.exp(-6.9 * tt / (rt * 0.4))
        z = lo + 0.3 * hi; k = int(0.004 * SR); z[:k] *= np.linspace(0, 1, k)
        out.append(np.concatenate([np.zeros(int(0.015 * SR)), z]))
    m = max(len(o) for o in out); ir = np.stack([np.pad(o, (0, m - len(o))) for o in out], 1); ir /= np.sqrt((ir ** 2).sum(0))
    w = np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1)
    return x * (1 - wet * 0.5) + w * wet * 2.0

def bitir(bus, ad):
    x = bus[:int(LEN * SR)].copy()
    x = np.stack([sosfilt(butter(2, 220, 'high', fs=SR, output='sos'), x[:, c]) for c in (0, 1)], 1)  # telefon: derin bas yok
    # doğal kuyruk: sert kesme yok; tepe-göreli -60 dB altına inen son noktada kırp, 40 ms yumuşat
    e = np.abs(x).max(1); son = int(np.nonzero(e > 10 ** (ESIK / 20) * e.max())[0][-1]) + 1
    k = int(FADE * SR); x = x[:son + k]
    x[-k:] *= (np.cos(np.linspace(0, np.pi / 2, k)) ** 2)[:, None]
    x[:int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))[:, None]
    x *= 10 ** (TEPE / 20) / np.abs(x).max()
    # tepe kısa vuruşlardan geliyorsa RMS düşük kalır: yumuşak sıkıştırma (tanh), sonra yeniden tepe -1 dB
    r = np.sqrt((x.mean(1) ** 2).mean())
    if 20 * np.log10(r) < -19:
        x = np.tanh(x * 1.7) / np.tanh(1.7); x *= 10 ** (TEPE / 20) / np.abs(x).max()
    return x

def yaz(x, ad):
    import wave
    w = os.path.join(OUT, ad + '.wav')
    with wave.open(w, 'wb') as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-c:a', 'aac', '-b:a', '128k', os.path.join(OUT, ad + '.m4a')], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-c:a', 'libvorbis', '-q:a', '5', os.path.join(OUT, ad + '.ogg')], check=True)
    os.remove(w)
    if YAYIN and ad == 'lex-alarm-B-ufuk':  # seçilen aday: uygulamaya yayımla
        import shutil
        os.makedirs(os.path.join(KOK, 'ses/alarm'), exist_ok=True); os.makedirs(os.path.join(KOK, 'android-ayar/res/raw'), exist_ok=True)
        shutil.copy(os.path.join(OUT, ad + '.m4a'), os.path.join(KOK, 'ses/alarm/lex-alarm.m4a'))
        shutil.copy(os.path.join(OUT, ad + '.ogg'), os.path.join(KOK, 'android-ayar/res/raw/lex_alarm.ogg'))

N = int((LEN + 2) * SR)
def bos(): return np.zeros((N, 2))

# ---- A · Fiat iustitia ----   FI(vurgu) at ius TI(vurgu) tia   ritim: ♩ ♪ ♪ ♩ ♩.
def alarm_A():
    b = bos()
    ez = [  # (t, midi, vel, sure)
        (0.00, 74, 1.00, 0.45),   # FI   D5, vurgulu
        (0.55, 69, 0.55, 0.20),   # at   A4
        (0.85, 71, 0.60, 0.20),   # ius  B4  (TI'ye çıkış)
        (1.15, 78, 1.00, 0.50),   # TI   F#5, vurgulu, en tiz
        (1.75, 74, 0.95, 0.90),   # tia  D5, sonuç
    ]
    for t, m, v, d in ez:
        can(b, m, t, d, 0.55 * v, pan=-0.1, rel=1.0 if t >= 1.7 else 0.5)
        ns_(GLK, m + 12, b, t + 0.004, d, 0.22 * v, att=0.002, rel=0.8, pan=0.15)
    ns_(TIMP, 50, b, 0.0, 0.3, 0.28, att=0.002, rel=0.3)           # FI: timpani D3
    ns_(TIMP, 50, b, 1.15, 0.3, 0.16, att=0.002, rel=0.3)          # TI
    ns_(TIMP, 50, b, 1.75, 0.3, 0.30, att=0.002, rel=0.4)          # kapanış
    # kapanış: sıcak Re majör — korno (D4 F#4 A4 D5) + harp arpej (D4 F#4 A4 D5 F#5)
    for i, m in enumerate([62, 66, 69, 74]):
        ns_(HORN, m, b, 1.72 + 0.015 * i, 0.9, 0.62, att=0.09, rel=0.7, pan=-0.2 + 0.1 * i)
    for i, m in enumerate([62, 66, 69, 74, 78]):
        ns_(HARP, m, b, 1.76 + 0.045 * i, 0.5, 0.45, att=0.002, rel=1.0, pan=-0.3 + 0.15 * i)
    return b

# ---- B · Ufuk motifi ----  skor.json mel 24–39 sekizlik (ölçü 4–8): La4 Sol4 La4 Si4 Do5 Si4 → hızlandırılmış; Re majör kapanış
def alarm_B():
    b = bos()
    u = 0.125   # özgün sekizlik 0,34 sn → 0,125 sn (≈2,7× hızlı)
    ez = [(0, 1, 69), (1, 4, 67), (5, 2, 69), (7, 4, 71), (11, 4, 72), (15, 3, 71)]   # (başlangıç, süre, perde) sekizlik biriminde
    for k, (s, d, m) in enumerate(ez):
        t = 0.05 + s * u; sure = d * u + 0.12
        ns_(HARP, m, b, t, sure, 0.85 if d > 1 else 0.6, att=0.002, rel=1.0, pan=-0.15)
        if d > 1: can(b, m + 12 if m < 71 else m, t + 0.003, sure, 0.30, pan=0.15, rel=0.9)
    # Re majör: Do5 -> pikardi aydınlanması; korno yumuşak, harp arpej yukarı, çan Re5
    t0 = 2.10
    for i, m in enumerate([50, 57, 62, 66]):
        ns_(HORN, m, b, t0 - 0.03 + 0.02 * i, 0.55, 0.50, att=0.12, rel=0.8, pan=-0.2 + 0.1 * i)
    for i, m in enumerate([50, 62, 66, 69, 74, 78]):
        ns_(HARP, m, b, t0 + 0.05 * i, 0.5, 0.5 if i else 0.35, att=0.002, rel=1.0, pan=-0.3 + 0.12 * i)
    can(b, 74, t0 + 0.02, 0.5, 0.40, rel=1.0)
    return b

if __name__ == '__main__':
    for ad, fn, rt, wet in (('lex-alarm-A-fiat', alarm_A, 1.4, 0.25), ('lex-alarm-B-ufuk', alarm_B, 1.5, 0.30)):
        x = yank(fn(), rt, wet)
        x = bitir(x, ad)
        yaz(x, ad)
        print(ad, 'sn', round(len(x) / SR, 2), 'tepe', round(20 * np.log10(np.abs(x).max()), 2))
