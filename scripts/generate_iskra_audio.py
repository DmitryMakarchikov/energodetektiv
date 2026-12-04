#!/usr/bin/env python3
"""Сбор реплик Искры и генерация WAV: Piper ru_RU-dmitri (мужской), чуть быстрее / «фиксик»."""
from __future__ import annotations

import audioop
import hashlib
import json
import re
import wave
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from piper import PiperVoice
from piper.config import SynthesisConfig

ROOT = Path(__file__).resolve().parents[1]
AUDIO_DIR = ROOT / "audio" / "iskra"
MODEL = ROOT / "audio" / "models" / "ru_RU-dmitri-medium.onnx"
JS_GLOBS = [
    ROOT / "js" / "ui.js",
    ROOT / "js" / "game.js",
    ROOT / "js" / "events.js",
    ROOT / "js" / "data" / "cases.js",
    ROOT / "js" / "data" / "events.js",
    ROOT / "js" / "puzzles" / "apartment.js",
    ROOT / "js" / "puzzles" / "college.js",
    ROOT / "js" / "puzzles" / "city.js",
]

# Нолик: звонкий, чуть медленнее ради дикции; интонация по КАЖДОМУ предложению (? / !)
BASE_PITCH = 1.12
HASH_LEN = 12
MIN_BYTES = 1500
WORKERS = 1
FORCE_REBUILD = True
PAUSE_MS = 180  # пауза между предложениями

EXTRA = [
    "Голос включён. Я Искра, помощник энергосканера эс-ноль один.",
    "Привет! Я Искра. Теперь я буду говорить вслух.",
    "Причина найдена. Осталось устранить проблему!",
    "Ого, энергофантом! Говорят, их три — по одному в каждом деле, и каждый виден только через сканер.",
    "Все три энергофантома пойманы! Ты самый внимательный детектив в Энергограде.",
    "Все проблемы устранены! Можно закрывать дело. Но сканер подсвечивал ещё кое-что — проверишь? За разгадку дают секретную карточку.",
]

for n in range(1, 8):
    w = ("витрине", "витринах", "витринах")[
        0 if n % 10 == 1 and n % 100 != 11 else (1 if 2 <= n % 10 <= 4 and not (12 <= n % 100 <= 14) else 2)
    ]
    EXTRA.append(f"Осталось опустить шторки ещё на {n} {w}.")

PATTERNS = [
    re.compile(r"""(?:speak|api\.say|(?:^|\s)say)\(\s*['"]([^'"]+)['"]""", re.M),
    re.compile(r"""(?:say|why|hint|where|finale|done|reply|quote):\s*['"]([^'"]+)['"]"""),
    re.compile(r"""intro:\s*\[([\s\S]*?)\]"""),
]

_voice: PiperVoice | None = None


def normalize(text: str) -> str:
    return re.sub(r"[«»\"„""]", "", text).strip()


def text_id(text: str) -> str:
    return hashlib.sha256(normalize(text).encode("utf-8")).hexdigest()[:HASH_LEN]


_ONES = [
    "", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять",
    "десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать",
    "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать",
]
_TENS = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"]
_HUNDS = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"]


def num_words(n: int, gender: str = "m") -> str:
    """Простые числительные до 999 для озвучки."""
    n = int(n)
    if n < 0:
        return "минус " + num_words(-n, gender)
    if n == 0:
        return "ноль"
    if n < 20:
        w = _ONES[n]
        if gender == "f" and n == 1:
            w = "одна"
        elif gender == "f" and n == 2:
            w = "две"
        elif gender == "n" and n == 1:
            w = "одно"
        return w
    if n < 100:
        t, o = divmod(n, 10)
        if o == 0:
            return _TENS[t]
        return f"{_TENS[t]} {num_words(o, gender)}"
    if n < 1000:
        h, rest = divmod(n, 100)
        if rest == 0:
            return _HUNDS[h]
        return f"{_HUNDS[h]} {num_words(rest, gender)}"
    # 1000+ по цифрам, чтобы не ломать редкие номера дел
    return " ".join(num_words(int(d)) for d in str(n))


def _ru_unit(n: int, one: str, few: str, many: str) -> str:
    n = abs(int(n)) % 100
    n1 = n % 10
    if 11 <= n <= 14:
        return many
    if n1 == 1:
        return one
    if 2 <= n1 <= 4:
        return few
    return many


def clock_words(hh: int, mm: int) -> str:
    h_word = num_words(hh)
    h_unit = _ru_unit(hh, "час", "часа", "часов")
    if mm == 0:
        return f"{h_word} {h_unit}"
    m_word = num_words(mm, "f")
    m_unit = _ru_unit(mm, "минута", "минуты", "минут")
    return f"{h_word} {h_unit} {m_word} {m_unit}"


def speakable(text: str) -> str:
    """Текст для синтеза: без «еды» цифр/аббревиатур, с ё и паузами."""
    s = normalize(text)

    # единицы и аббревиатуры
    s = s.replace("кВт·ч", "киловатт-часов")
    s = s.replace("кВт⋅ч", "киловатт-часов")
    s = s.replace("°C", " градусов")
    s = s.replace("°С", " градусов")
    s = re.sub(r"(\d+)\s*лк\b", lambda m: f"{num_words(int(m.group(1)), 'n')} люкс", s)
    s = re.sub(r"\bЭС-0*1\b", "э с о один", s, flags=re.I)
    s = re.sub(r"эс-ноль один", "э с о один", s, flags=re.I)
    s = re.sub(r"эс о один", "э с о один", s, flags=re.I)
    s = re.sub(r"\bП-(\d+)\b", lambda m: f"пэ {num_words(int(m.group(1)))}", s)
    s = re.sub(r"№\s*0*(\d+)", lambda m: f"номер {num_words(int(m.group(1)))}", s)

    # сложные слова: Piper ломает ударение — делим на части (ска́нер, не «скАнер»-каша)
    s = re.sub(r"\bэнергосканера\b", "энерго-сканера", s, flags=re.I)
    s = re.sub(r"\bэнергосканер\b", "энерго-сканер", s, flags=re.I)
    s = re.sub(r"\bэлектросканер\b", "электро-сканер", s, flags=re.I)
    s = re.sub(r"\bэнергофантома\b", "энерго-фантома", s, flags=re.I)
    s = re.sub(r"\bэнергофантомы\b", "энерго-фантомы", s, flags=re.I)
    s = re.sub(r"\bэнергофантом\b", "энерго-фантом", s, flags=re.I)
    s = re.sub(r"\bэнергофантомов\b", "энерго-фантомов", s, flags=re.I)
    s = re.sub(r"\bэнергодетективы\b", "энерго-детективы", s, flags=re.I)
    s = re.sub(r"\bэнергодетектив\b", "энерго-детектив", s, flags=re.I)
    s = re.sub(r"\bЭнергограде\b", "Энерго-граде", s)
    s = re.sub(r"\bЭнергограду\b", "Энерго-граду", s)
    s = re.sub(r"\bЭнергограда\b", "Энерго-града", s)
    s = re.sub(r"\bЭнергоградом\b", "Энерго-градом", s)
    s = re.sub(r"\bЭнергоград\b", "Энерго-град", s)
    s = re.sub(r"\bкиловатт-часов\b", "киловатт часов", s)
    # имя: небольшая пауза, чтобы не слипалось с соседними словами
    s = re.sub(r"\bЯ Искра\b", "Я — Искра", s)
    s = re.sub(r"\bЯ И́скра\b", "Я — Искра", s)

    # аудитория 101 / 101-й
    s = re.sub(r"\b101-й\b", "сто первой", s)
    s = re.sub(r"\bв аудитории 101\b", "в аудитории сто один", s, flags=re.I)
    s = re.sub(r"\bаудитории 101\b", "аудитории сто один", s, flags=re.I)

    # время ЧЧ:ММ
    def _time(m: re.Match[str]) -> str:
        return clock_words(int(m.group(1)), int(m.group(2)))

    s = re.sub(r"\b([01]?\d|2[0-3]):([0-5]\d)\b", _time, s)

    # температуры вида +55 / +48
    s = re.sub(r"\+(\d+)", lambda m: f"плюс {num_words(int(m.group(1)))}", s)

    # числа в типовых оборотах (после замены «ещё»)
    def _na_count(m: re.Match[str]) -> str:
        n = int(m.group(2))
        # «на одну витрину/е» — для озвучки «на одну»
        if n == 1:
            return f"{m.group(1)} на одну"
        if n == 2:
            return f"{m.group(1)} на две"
        return f"{m.group(1)} на {num_words(n)}"

    s = re.sub(r"\b(ещё|еще) на (\d+)\b", _na_count, s, flags=re.I)
    s = re.sub(r"\bбольше (\d+)\b", lambda m: f"больше {num_words(int(m.group(1)))}", s)
    s = re.sub(r"\bтемнее (\d+)\b", lambda m: f"темнее {num_words(int(m.group(1)), 'n')}", s)
    # «больше три» → «больше трёх» звучит лучше
    s = s.replace("больше три ", "больше трёх ")

    # только целые слова — без подстрок внутри «быстрее/освещены»
    s = re.sub(r"\bеще\b", "ещё", s)
    s = re.sub(r"\bЕще\b", "Ещё", s)
    s = re.sub(r"\bее\b", "её", s)
    s = re.sub(r"\bЕе\b", "Её", s)
    s = re.sub(r"\bначнем\b", "начнём", s)
    s = re.sub(r"\bНачнем\b", "Начнём", s)
    s = re.sub(r"\bузнает\b", "узнаёт", s)
    s = re.sub(r"\bпридет\b", "придёт", s)
    s = re.sub(r"\bпридут\b", "придут", s)
    s = re.sub(r"\bотдает\b", "отдаёт", s)
    s = re.sub(r"\bдает\b", "даёт", s)
    s = re.sub(r"\bберет\b", "берёт", s)
    s = re.sub(r"\bждет\b", "ждёт", s)
    s = re.sub(r"\bжидет\b", "ждёт", s)
    s = re.sub(r"\bпоймет\b", "поймёт", s)
    s = re.sub(r"\bвключен\b", "включён", s)
    s = re.sub(r"\bвыключен\b", "выключен", s)
    s = re.sub(r"\bудален\b", "удалён", s)
    s = re.sub(r"\bотчет\b", "отчёт", s)
    s = re.sub(r"\bсчет\b", "счёт", s)
    s = re.sub(r"\bСчет\b", "Счёт", s)
    s = re.sub(r"\bВт\b", "ватт", s)
    s = re.sub(r"\bLED\b", "эл и ди", s)
    s = re.sub(r"\bлм\b", "люмен", s)
    s = re.sub(r"\bMAX\b", "макс", s)
    s = re.sub(r"\bMIN\b", "мин", s)
    # «после двадцать три часа» → родительный
    _after = {
        "девять": "девяти часов",
        "десять": "десяти часов",
        "одиннадцать": "одиннадцати часов",
        "двенадцать": "двенадцати часов",
        "тринадцать": "тринадцати часов",
        "четырнадцать": "четырнадцати часов",
        "пятнадцать": "пятнадцати часов",
        "шестнадцать": "шестнадцати часов",
        "семнадцать": "семнадцати часов",
        "восемнадцать": "восемнадцати часов",
        "девятнадцать": "девятнадцати часов",
        "двадцать": "двадцати часов",
        "двадцать один": "двадцати одного часа",
        "двадцать два": "двадцати двух часов",
        "двадцать три": "двадцати трёх часов",
    }
    s = re.sub(
        r"\bпосле (" + "|".join(sorted(_after.keys(), key=len, reverse=True)) + r") часа?\b",
        lambda m: "после " + _after.get(m.group(1), m.group(1) + " часов"),
        s,
    )

    # паузы: тире оставляем; многоточие → точка; пробел после ?!
    s = s.replace("…", ". ")
    s = re.sub(r"([!?])(\S)", r"\1 \2", s)
    s = re.sub(r"\s+", " ", s).strip()
    # у каждой фразы без знака — точка (кроме уже ?!)
    if s and s[-1] not in ".!?":
        s += "."
    return s


def strings_from_file(path: Path) -> set[str]:
    raw = path.read_text(encoding="utf-8")
    found: set[str] = set()
    for pat in PATTERNS[:2]:
        for m in pat.finditer(raw):
            t = normalize(m.group(1))
            if len(t) >= 3 and not t.startswith("${"):
                found.add(t)
    for m in PATTERNS[2].finditer(raw):
        block = m.group(1)
        for sm in re.finditer(r"""['"]([^'"]+)['"]""", block):
            t = normalize(sm.group(1))
            if len(t) >= 8:
                found.add(t)
    return found


def collect_all() -> list[str]:
    texts: set[str] = set(EXTRA)
    for p in JS_GLOBS:
        if p.exists():
            texts |= strings_from_file(p)
    ev_raw = (ROOT / "js" / "data" / "events.js").read_text(encoding="utf-8")
    for badge, done in re.findall(r"badge:\s*['\"]([^'\"]+)['\"][\s\S]*?done:\s*['\"]([^'\"]+)['\"]", ev_raw):
        texts.add(normalize(f"Значок {badge}. {done}"))
    # цитаты брифинга
    cases_raw = (ROOT / "js" / "data" / "cases.js").read_text(encoding="utf-8")
    for q in re.findall(r"""quote:\s*['"]([^'"]+)['"]""", cases_raw):
        texts.add(normalize(q))
    # только фразы с кириллицей
    return sorted(
        (t for t in texts if re.search(r"[А-Яа-яЁё]", t) and len(t) >= 12),
        key=lambda s: (len(s), s),
    )


def get_voice() -> PiperVoice:
    global _voice
    if _voice is None:
        if not MODEL.exists():
            raise FileNotFoundError(f"Нет модели Piper: {MODEL}")
        _voice = PiperVoice.load(str(MODEL))
    return _voice


def mood_of(text: str) -> str:
    """Интонация по конечному знаку предложения."""
    t = text.strip()
    if not t:
        return "neutral"
    # последнее предложение решает (не весь абзац)
    parts = split_sentences(t)
    last = parts[-1] if parts else t
    if last.endswith("?"):
        return "question"
    if last.endswith("!"):
        return "exclaim"
    if "?" in last:
        return "question"
    if "!" in last:
        return "exclaim"
    return "neutral"


def split_sentences(text: str) -> list[str]:
    """Режет на фразы с сохранением .?!"""
    t = text.strip()
    if not t:
        return []
    parts = re.findall(r"[^.!?…]+[.!?…]+|[^.!?…]+$", t)
    out = []
    for p in parts:
        p = p.strip()
        if p:
            out.append(p)
    return out or [t]


def _volume(raw: bytes, sampwidth: int, gain: float) -> bytes:
    if abs(gain - 1.0) < 0.02:
        return raw
    return audioop.mul(raw, sampwidth, max(0.1, min(gain, 1.4)))


def apply_nolik_prosody(
    raw: bytes, sampwidth: int, nchannels: int, framerate: int, mood: str
) -> bytes:
    """Контур тона на одно предложение: ? вверх, ! ярче, иначе мягко."""
    frame = sampwidth * nchannels
    if frame <= 0 or len(raw) < frame * 16:
        fr = max(8000, int(framerate / BASE_PITCH))
        pitched, _ = audioop.ratecv(raw, sampwidth, nchannels, framerate, fr, None)
        return pitched

    nframes = len(raw) // frame
    parts = 5
    chunk = max(1, nframes // parts)

    if mood == "question":
        # любопытство Нолика: подъём к концу вопроса
        factors = [BASE_PITCH * x for x in (1.00, 1.01, 1.03, 1.07, 1.12)]
        gains = [1.0, 1.02, 1.03, 1.05, 1.07]
    elif mood == "exclaim":
        factors = [BASE_PITCH * x for x in (1.04, 1.06, 1.07, 1.06, 1.08)]
        gains = [1.08, 1.10, 1.11, 1.09, 1.10]
    else:
        factors = [BASE_PITCH * x for x in (1.01, 1.02, 1.03, 1.02, 1.03)]
        gains = [1.02, 1.03, 1.03, 1.02, 1.03]

    out = bytearray()
    state = None
    for i in range(parts):
        start = i * chunk
        end = nframes if i == parts - 1 else (i + 1) * chunk
        piece = raw[start * frame : end * frame]
        if not piece:
            continue
        fr = max(8000, int(framerate / factors[min(i, len(factors) - 1)]))
        pitched, state = audioop.ratecv(piece, sampwidth, nchannels, framerate, fr, state)
        pitched = _volume(pitched, sampwidth, gains[min(i, len(gains) - 1)])
        out.extend(pitched)
    return bytes(out)


def _cfg_for(mood: str) -> SynthesisConfig:
    # чуть медленнее → слова не глотаются
    if mood == "question":
        return SynthesisConfig(length_scale=1.14, noise_scale=0.58, noise_w_scale=0.72, volume=1.0)
    if mood == "exclaim":
        return SynthesisConfig(length_scale=1.08, noise_scale=0.65, noise_w_scale=0.80, volume=1.08)
    return SynthesisConfig(length_scale=1.12, noise_scale=0.55, noise_w_scale=0.70, volume=1.02)


def _silence(framerate: int, sampwidth: int, nchannels: int, ms: int) -> bytes:
    n = int(framerate * ms / 1000) * sampwidth * nchannels
    return b"\x00" * n


def synthesize_one(text: str, dest: Path) -> None:
    """Синтез по предложениям: каждое со своей интонацией ? / ! / ."""
    voice = get_voice()
    spoken = speakable(text)
    sentences = split_sentences(spoken)
    if not sentences:
        sentences = [spoken]

    chunks: list[bytes] = []
    nchannels = sampwidth = framerate = None
    tmp = dest.with_suffix(".tmp.wav")

    for i, sent in enumerate(sentences):
        mood = mood_of(sent)
        # сохраняем хвостовой знак для Piper
        s = sent.strip()
        if mood == "question" and not s.endswith("?"):
            s = s.rstrip(".!") + "?"
        elif mood == "exclaim" and not s.endswith("!"):
            s = s.rstrip(".?") + "!"
        elif mood == "neutral" and s[-1:] not in ".!?":
            s = s + "."

        if tmp.exists():
            try:
                tmp.unlink()
            except OSError:
                pass
        with wave.open(str(tmp), "wb") as wf:
            voice.synthesize_wav(s, wf, syn_config=_cfg_for(mood))
        with wave.open(str(tmp), "rb") as wf:
            nchannels, sampwidth, framerate, nframes, _, _ = wf.getparams()[:6]
            raw = wf.readframes(nframes)
        raw = apply_nolik_prosody(raw, sampwidth, nchannels, framerate, mood)
        chunks.append(raw)
        if i < len(sentences) - 1:
            chunks.append(_silence(framerate, sampwidth, nchannels, PAUSE_MS))

    raw2 = b"".join(chunks)
    if dest.exists():
        try:
            dest.unlink()
        except OSError:
            pass
    with wave.open(str(dest), "wb") as wf:
        wf.setnchannels(nchannels or 1)
        wf.setsampwidth(sampwidth or 2)
        wf.setframerate(framerate or 22050)
        wf.writeframes(raw2)
    try:
        tmp.unlink()
    except OSError:
        pass


def generate_all(texts: list[str]) -> tuple[dict[str, str], dict[str, str], list[str]]:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    # убрать старые mp3 / мусор / принудительная пересборка WAV
    for p in AUDIO_DIR.glob("*"):
        if p.suffix.lower() == ".mp3" or p.name.startswith("_") or p.name.endswith(".tmp.wav"):
            try:
                p.unlink()
            except OSError:
                pass
        elif FORCE_REBUILD and p.suffix.lower() == ".wav":
            try:
                p.unlink()
            except OSError:
                pass

    files: dict[str, str] = {}
    plain_to_id: dict[str, str] = {}
    errors: list[str] = []
    get_voice()  # прогрев в главном потоке

    jobs: list[tuple[int, str, str, Path]] = []
    for i, text in enumerate(texts):
        plain = normalize(text)
        tid = text_id(text)
        plain_to_id[plain] = tid
        name = f"{tid}.wav"
        dest = AUDIO_DIR / name
        if dest.exists() and dest.stat().st_size >= MIN_BYTES and not FORCE_REBUILD:
            files[tid] = name
            continue
        jobs.append((i, text, tid, dest))

    def work(job: tuple[int, str, str, Path]) -> tuple[str, str | None]:
        i, text, tid, dest = job
        spoken = speakable(text)
        print(f"[{i + 1}/{len(texts)}] {tid} …", flush=True)
        if spoken != normalize(text):
            print(f"    say: {spoken[:100]}", flush=True)
        try:
            synthesize_one(text, dest)
            if dest.exists() and dest.stat().st_size >= MIN_BYTES:
                return tid, dest.name
            return tid, None
        except Exception as e:
            return tid, f"ERR:{e}"

    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        futs = [pool.submit(work, j) for j in jobs]
        for fut in as_completed(futs):
            tid, result = fut.result()
            if result and not str(result).startswith("ERR:"):
                files[tid] = result
            elif result and str(result).startswith("ERR:"):
                errors.append(f"{tid}: {result[4:]}")
            else:
                errors.append(f"{tid}: empty")

    return files, plain_to_id, errors


def write_manifest(files: dict[str, str], plain_to_id: dict[str, str]) -> None:
    manifest = {
        "engine": "piper",
        "voice": "ru_RU-dmitri-medium",
        "style": "nolik-expressive",
        "basePitch": BASE_PITCH,
        "ext": "wav",
        "count": len(files),
        "files": files,
        "plainToId": plain_to_id,
    }
    (AUDIO_DIR / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    js = (
        "/* автоген: scripts/generate_iskra_audio.py — Нолик: ?/! интонация, звонкий тембр */\n"
        f"window.ISKRA_TTS_MANIFEST = {json.dumps(manifest, ensure_ascii=False)};\n"
    )
    (ROOT / "js" / "tts").mkdir(parents=True, exist_ok=True)
    (ROOT / "js" / "tts" / "manifest.js").write_text(js, encoding="utf-8")


def main() -> None:
    texts = collect_all()
    print(f"Реплик: {len(texts)}", flush=True)
    files, plain_to_id, errors = generate_all(texts)
    write_manifest(files, plain_to_id)
    print(f"Готово: {len(files)} файлов, ошибок: {len(errors)}")
    if errors:
        print("\n".join(errors[:15]))


if __name__ == "__main__":
    main()
