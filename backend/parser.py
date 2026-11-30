"""Deterministic Hinglish / Tanglish / English ANC note parser with backtrack resolution."""
import re

TRIG = r"(?:nahin?|nai|sorry|matlab|actually|galti se|wait|ruko|illai?|marandhuten|no|i mean|correction|make that)"
MON = (r"(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|"
       r"sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)")
DATE = (rf"(?:\d{{1,2}}(?:st|nd|rd|th)?\s+(?:of\s+)?{MON}\b(?:\s+\d{{4}})?|after\s+\d{{1,3}}\s+days?|"
        r"next\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week))")
# A bare corrected number followed by one of these belongs to a different field.
FOREIGN = (rf"\s*(?:/|(?:by|over|days?|th|st|nd|rd)\b|kg|kilo|tablet|goli|maathirai|ifa\b|iron|month|"
           rf"maasam|mahina|{MON}\b)")
NEVER = r"(?!)"
PILL = r"(?:iron|folic|acid|ifa|tablets?|goli(?:yan)?|maathirai)"

# Web Speech returns native script for hi-IN / ta-IN: map the clinical vocabulary to Latin.
NATIVE = dict(p.split("=") for p in (
    "वज़न=weight|वजन=weight|किलो=kg|नहीं=nahi|सॉरी=sorry|वार्ड=ward|हीमोग्लोबिन=hemoglobin|हिमोग्लोबिन=hemoglobin|"
    "बीपी=bp|बटा=by|पॉइंट=point|दशमलव=point|आयरन=iron|गोलियां=tablets|गोलियाँ=tablets|गोली=tablets|महीना=month|"
    "महीने=month|दिसंबर=December|दिसम्बर=December|जनवरी=January|सूजन=swelling|सिर दर्द=headache|चक्कर=chakkar|"
    "எடை=weight|கிலோ=kg|இல்லை=illa|இல்ல=illa|வார்டு=ward|ஹீமோகுளோபின்=hemoglobin|பிபி=bp|பாயிண்ட்=point|"
    "மாத்திரைகள்=tablets|மாத்திரை=tablets|மாதம்=month|மாசம்=month|டிசம்பர்=December|ஜனவரி=January|"
    "வீக்கம்=swelling|தலைவலி=headache|மயக்கம்=dizziness").split("|"))
DIGITS = str.maketrans("०१२३४५६७८९௦௧௨௩௪௫௬௭௮௯", "0123456789" * 2)
ORDINALS = "first second third fourth fifth sixth seventh eighth ninth".split()
SYMPTOMS = {
    "swelling": "swelling|sujan|veekkam", "headache": "headache|sir ?dard|thalaivali",
    "dizziness": "dizziness|chakkar|mayakkam", "bleeding": "bleeding", "fatigue": "fatigue|thakan|weakness",
}
NOT_NAMES = set("weight ward village panchayat bp hemoglobin hb patient next today visit checkup name naam peru month".split())


def normalize(text: str) -> str:
    t = text.translate(DIGITS)
    for k in sorted(NATIVE, key=len, reverse=True):
        t = t.replace(k, f" {NATIVE[k]} ")
    t = re.sub(r"\bb[\s.]+p\b\.?", "BP", t, flags=re.I)
    t = re.sub(r"(\d)\s*point\s*(\d)", r"\1.\2", t, flags=re.I)
    for i, w in enumerate(ORDINALS, 1):
        t = re.sub(rf"\b{w}(?=\s+month)", f"{i}th", t, flags=re.I)
    t = re.sub(r"\b(?:um+|uh+|aa+|hmm+|basically|like)\b[ \t]*,?", " ", t, flags=re.I)
    t = re.sub(r"\s+([,.;])", r"\1", re.sub(r"\s+", " ", t))
    return re.sub(r",(\s*,)+", ",", t).strip(" ,")


def resolve(text, log, field, label, kw, val, unit=NEVER, bare=False, suffix="", prefer_kw=False):
    """Find a value, then follow any '<trigger> <new value>' chain; the last value wins."""
    num = rf"(?<![\d.])(?P<v>{val})(?!\d|\.\d)"
    lead = rf"(?:{kw})\W*(?:(?:is|hai|of)\s+)?"
    tail = rf"(?P<u>\s*(?:{unit})\b)?"
    found = [re.search(rf"\b{lead}{num}{tail}", text, re.I)]
    if bare:  # no keyword: the unit (when the field has one) is then mandatory
        found.append(re.search(num + (tail[:-1] if unit != NEVER else ""), text, re.I))
    found = [m for m in found if m]
    if not found:
        return None
    m = found[0] if prefer_kw else min(found, key=lambda x: x.start())
    value, end = m["v"], m.end()
    fix = (rf"(?:\s*(?:hai|hain|tha|irukk?u)\b)?[\s,.;–-]*(?:{TRIG}\b[\s,.;–-]*)+"
           rf"(?P<k>{lead})?{num}{tail}")
    while c := re.compile(fix, re.I).match(text, end):
        if not c["k"] and not c["u"] and re.compile(FOREIGN, re.I).match(text, c.end()):
            break
        if c["v"].lower() != value.lower():
            log.append({"field": field, "label": label, "old": value + suffix, "new": c["v"] + suffix})
        value, end = c["v"], c.end()
    return value


def find_name(t: str):
    marker = re.search(r"\b(?:patient(?:\s+name)?|naam|name|peru)\b(?:\s+(?:is|hai))?[\s:,-]*", t, re.I)
    cand = t[marker.end():] if marker else t
    cut = re.search(r"[,.;:\d]|\b(?:ward|village|panchayat|weight|bp|age)\b", cand, re.I)
    seg = (cand[:cut.start()] if cut else cand).strip()
    seg = re.sub(r"\s+(?:is|hai|ku)$", "", seg, flags=re.I)
    words = seg.split()
    if not 1 <= len(words) <= 3 or any(w.lower() in NOT_NAMES for w in words):
        return None
    if not marker:
        after = cut.group().lower() if cut else ""
        if after not in (",", "ward", "village", "panchayat"):
            return None
        if after == "," and seg.isascii() and not seg[0].isupper():
            return None
    return seg.title() if seg.islower() else seg


def parse(transcript: str) -> dict:
    t, log, warnings = normalize(transcript), [], []

    def number(field, label, lo, hi, *args, **kw):
        raw = resolve(t, log, field, label, *args, **kw)
        if raw is None:
            return None
        v = float(raw)
        if not lo <= v <= hi:
            warnings.append(f"{label} {raw} is outside {lo}-{hi} and was ignored. Please re-check.")
            return None
        return v

    weight = number("weight_kg", "Weight", 25, 200, "weight|wajan|vajan|edai|wt", r"\d{2,3}(?:\.\d+)?",
                    r"kgs?|kilos?|kilograms?", bare=True, suffix=" kg")
    hb = number("hemoglobin_g_dl", "Hb", 2, 20, r"(?:ha?emoglobin|hb|blood level)(?:\s+level)?",
                r"\d{1,2}(?:\.\d+)?", r"g(?:m|rams?)?(?:\s*/\s*dl)?", suffix=" g/dL")
    month = number("pregnancy_month", "Month", 1, 9, "month", rf"\d{{1,2}}(?!\s*{MON})",
                   r"(?:th|st|nd|rd|va|vathu)?\s*(?:months?|maasam|masam|mahin[ae])", bare=True)
    ifa = number("ifa_tablets", "IFA tablets", 0, 400, rf"(?:{PILL}\b[\s,]*)+",
                 rf"\d{{1,3}}(?!(?:st|nd|rd|th)?\s*{MON})", rf"{PILL}(?:\s+{PILL})*", bare=True)

    sys = dia = None
    bp = resolve(t, log, "bp", "BP", "bp|blood pressure", r"\d{2,3}\s*(?:/|by|over)\s*\d{2,3}", bare=True)
    if bp:
        a, b = map(int, re.findall(r"\d+", bp))
        if 60 <= a <= 260 and 30 <= b <= 180 and a > b:
            sys, dia = a, b
        else:
            warnings.append(f"BP {a}/{b} looks invalid and was ignored. Please re-check.")

    date = resolve(t, log, "next_visit_date", "Next visit",
                   r"(?:next(?:\s+anc)?\s+(?:visit|check ?up)|agla check ?up|adutha \w+)(?:\s+on)?",
                   DATE, bare=True, prefer_kw=True)
    ward = resolve(t, log, "ward_or_village", "Ward", r"ward(?:\s*(?:no\.?|number))?", r"\d{1,3}")
    place = f"Ward {ward}" if ward else None
    if not place and (m := re.search(r"\b(village|panchayat)\s+([^\s,.;\d]+)", t, re.I)):
        place = f"{m[1].title()} {m[2].title()}"

    symptoms = [
        name for name, rx in SYMPTOMS.items()
        if re.search(rf"\b(?:{rx})\b", t, re.I)
        and not re.search(rf"\b(?:no|without|denies)\s+(?:any\s+)?(?:{rx})\b|\b(?:{rx})\s+(?:nahin?|nai|illai?)\b(?!\W*\d)", t, re.I)
    ]
    record = {
        "patient_name": find_name(t), "ward_or_village": place,
        "pregnancy_month": int(month) if month else None,
        "trimester": f"T{(int(month) - 1) // 3 + 1}" if month else None,
        "weight_kg": weight, "hemoglobin_g_dl": hb, "bp_systolic": sys, "bp_diastolic": dia,
        "ifa_tablets": int(ifa) if ifa is not None else None,
        "next_visit_date": date, "symptoms": symptoms,
    }
    core = ["patient_name", "ward_or_village", "pregnancy_month", "weight_kg", "hemoglobin_g_dl",
            "bp_systolic", "next_visit_date"]
    return {"record": record, "corrections_log": log, "warnings": warnings,
            "cleaned_transcript": t,
            "confidence_score": round(sum(record[k] is not None for k in core) / len(core), 2)}
