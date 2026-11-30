"""ANC risk rules (as specified in AGENT.md) and spoken read-back text."""


def triage(r: dict) -> tuple[str, list[dict]]:
    alerts = []
    hb, s, d = r.get("hemoglobin_g_dl"), r.get("bp_systolic"), r.get("bp_diastolic")

    def add(level, title, action):
        alerts.append({"level": level, "title": title, "action": action})

    if hb is not None and hb < 7.0:
        add("CRITICAL", "Severe Anemia", "Immediate PHC/FRU referral for IV iron/blood transfusion.")
    elif hb is not None and hb < 10.0:
        add("HIGH", "Moderate Anemia", "Double IFA dosage monitoring; recheck Hb in 4 weeks.")
    if (s is not None and s >= 140) or (d is not None and d >= 90):
        add("CRITICAL", "Gestational Hypertension", "Urgent Medical Officer review; check for pre-eclampsia.")

    levels = {a["level"] for a in alerts}
    if levels:
        return ("CRITICAL" if "CRITICAL" in levels else "HIGH"), alerts
    missing = [n for n, v in (("Hb", hb), ("BP", s if d is not None else None)) if v is None]
    if missing:  # never call a visit stable when a vital was not captured
        add("INCOMPLETE", "Vitals incomplete", f"Record {' and '.join(missing)} to finish risk screening.")
        return "INCOMPLETE", alerts
    add("STABLE", "Stable", "Routine ANC follow-up scheduled.")
    return "STABLE", alerts


WORDS = {
    "en-IN": dict(noname="Name not captured", w="Weight {} kilo", hb="Hemoglobin {}", bp="BP {} by {}",
                  ifa="{} iron tablets recorded", nv="Next checkup {}", ask="Shall I save this to the register?",
                  CRITICAL="Critical alert", HIGH="High risk alert", STABLE="Vitals stable",
                  INCOMPLETE="Some vitals are missing"),
    "hi-IN": dict(noname="Naam nahi mila", w="Wajan {} kilo", hb="Hemoglobin {}", bp="BP {} by {}",
                  ifa="{} iron tablets darj ki gayi", nv="Agla checkup {}",
                  ask="Kya main ise register mein save kar doon?", CRITICAL="Gambhir khatre ki chetavni",
                  HIGH="High Risk alert", STABLE="Sab vitals theek hain", INCOMPLETE="Kuch vitals baaki hain"),
    "ta-IN": dict(noname="Peyar kidaikkavillai", w="Edai {} kilo", hb="Hemoglobin {}", bp="BP {} by {}",
                  ifa="{} iron maathirai pathivu seiyappattathu", nv="Adutha parisotanai {}",
                  ask="Register-il save seiyalama?", CRITICAL="Aabathu echarikkai",
                  HIGH="High Risk echarikkai", STABLE="Vitals seeraaga ulladhu",
                  INCOMPLETE="Sila vitals vidupattulladhu"),
}


def readback(r: dict, status: str, alerts: list, lang: str) -> str:
    w = WORDS[lang]
    g = lambda v: f"{v:g}"
    parts = [", ".join(filter(None, [r["patient_name"] or w["noname"], r["ward_or_village"]]))]
    if r["weight_kg"] is not None:
        parts.append(w["w"].format(g(r["weight_kg"])))
    if r["hemoglobin_g_dl"] is not None:
        parts.append(w["hb"].format(g(r["hemoglobin_g_dl"])))
    if r["bp_systolic"] is not None:
        parts.append(w["bp"].format(r["bp_systolic"], r["bp_diastolic"]))
    titles = ", ".join(a["title"] for a in alerts if a["level"] in ("CRITICAL", "HIGH"))
    parts.append(f"{w[status]}: {titles}" if titles else w[status])
    if r["ifa_tablets"] is not None:
        parts.append(w["ifa"].format(r["ifa_tablets"]))
    if r["next_visit_date"]:
        parts.append(w["nv"].format(r["next_visit_date"]))
    return ". ".join(parts) + ". " + w["ask"]
