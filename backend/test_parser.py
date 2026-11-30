import pytest
from fastapi.testclient import TestClient

from parser import parse
from triage import triage

HI = ("Sunita Devi, Ward 4, um, 6th month pregnancy checkup. Weight 54 kg, nahi 55 kg hai. "
      "Hemoglobin 9.2, iron folic acid 30 tablets diya, next ANC visit 15 December.")
TA = ("Lakshmi, Ward 7, 8th month checkup. BP 140/90, weight 62 kg illa 64 kg, headache and swelling iruku, "
      "hemoglobin 10.5, next visit 5 December.")
EN = ("Kavitha Sharma, Ward 2, 4th month checkup. Weight 52 kg, BP 118/76, hemoglobin 11.4, "
      "gave 30 IFA tablets, next visit 20 December.")


def rec(t):
    return parse(t)["record"]


@pytest.mark.parametrize("text,expected,status", [
    (HI, dict(patient_name="Sunita Devi", ward_or_village="Ward 4", pregnancy_month=6, trimester="T2",
              weight_kg=55, hemoglobin_g_dl=9.2, ifa_tablets=30, next_visit_date="15 December",
              bp_systolic=None), "HIGH"),
    (TA, dict(patient_name="Lakshmi", ward_or_village="Ward 7", pregnancy_month=8, trimester="T3", weight_kg=64,
              bp_systolic=140, bp_diastolic=90, hemoglobin_g_dl=10.5, next_visit_date="5 December",
              symptoms=["swelling", "headache"], ifa_tablets=None), "CRITICAL"),
    (EN, dict(patient_name="Kavitha Sharma", ward_or_village="Ward 2", pregnancy_month=4, weight_kg=52,
              bp_systolic=118, bp_diastolic=76, hemoglobin_g_dl=11.4, ifa_tablets=30,
              next_visit_date="20 December"), "STABLE"),
])
def test_scenarios(text, expected, status):
    r = rec(text)
    assert {k: r[k] for k in expected} == expected
    assert triage(r)[0] == status


def test_correction_log():
    assert parse(HI)["corrections_log"] == [{"field": "weight_kg", "label": "Weight", "old": "54 kg", "new": "55 kg"}]
    assert parse(EN)["corrections_log"] == []


@pytest.mark.parametrize("text,field,value", [
    ("weight 54, nahi nahi, 55", "weight_kg", 55),
    ("Weight 54 kg, sorry, weight is 56 kg, wait 57 kg", "weight_kg", 57),
    ("54 kg, no, weight 55", "weight_kg", 55),
    ("Hb 8.2, actually 9.1", "hemoglobin_g_dl", 9.1),
    ("hemoglobin 9 point 2", "hemoglobin_g_dl", 9.2),
    ("Hb 9.2, actually 30 tablets diya", "hemoglobin_g_dl", 9.2),
    ("Hb 9.2, sorry 15 December next visit", "hemoglobin_g_dl", 9.2),
    ("BP 150/95, I mean 130/85", "bp_systolic", 130),
    ("BP 140 by 90", "bp_diastolic", 90),
    ("sixth month, correction, seventh month", "pregnancy_month", 7),
    ("next visit 15 December, make that 18 December", "next_visit_date", "18 December"),
    ("LMP 3 May, next visit after 15 days", "next_visit_date", "after 15 days"),
    ("30 tablets, illa 60 tablets", "ifa_tablets", 60),
    ("Ward 4, sorry ward 5", "ward_or_village", "Ward 5"),
    ("no headache, swelling nahi, chakkar hai", "symptoms", ["dizziness"]),
    ("Patient name is Meena, village Rampur", "patient_name", "Meena"),
    ("sunita devi ward 4 weight 55 kg", "patient_name", "Sunita Devi"),
    ("Gave 30 tablets today", "patient_name", None),
    ("सुनीता देवी, वार्ड ४, वजन ५४ किलो नहीं ५५ किलो", "weight_kg", 55),
    ("லக்ஷ்மி, வார்டு 7, எடை 62 கிலோ இல்ல 64 கிலோ", "weight_kg", 64),
])
def test_edges(text, field, value):
    assert rec(text)[field] == value


def test_invalid_values_are_ignored_with_warning():
    out = parse("Hb 92, BP 80/120")
    assert out["record"]["hemoglobin_g_dl"] is None and out["record"]["bp_systolic"] is None
    assert len(out["warnings"]) == 2


@pytest.mark.parametrize("hb,s,d,status", [
    (6.9, 110, 70, "CRITICAL"), (7.0, 110, 70, "HIGH"), (10.0, 110, 70, "STABLE"),
    (11, 139, 90, "CRITICAL"), (11, 139, 89, "STABLE"), (None, 110, 70, "INCOMPLETE"), (11, None, None, "INCOMPLETE"),
])
def test_triage_thresholds(hb, s, d, status):
    assert triage(dict(hemoglobin_g_dl=hb, bp_systolic=s, bp_diastolic=d))[0] == status


def test_api(tmp_path, monkeypatch):
    monkeypatch.setenv("DB_PATH", str(tmp_path / "t.db"))
    from main import app
    with TestClient(app) as c:
        assert c.get("/api/health").json()["status"] == "ok"
        assert c.get("/api/records").json()["summary"]["total"] == 2
        for lang, word in (("hi-IN", "Wajan"), ("ta-IN", "Edai"), ("en-IN", "Weight")):
            d = c.post("/api/extract", json={"transcript": HI, "language": lang}).json()
            assert word in d["readback_text"]
        saved = c.post("/api/records", json={**d["record"], "patient_name": "=cmd", "transcript": HI})
        assert saved.status_code == 201 and saved.json()["risk_level"] == "HIGH"
        csv = c.get("/api/records/export").text
        assert "'=cmd" in csv and "\r\n" in csv
        rid = saved.json()["id"]
        assert c.delete(f"/api/records/{rid}").status_code == 204
        assert c.delete(f"/api/records/{rid}").status_code == 404
        assert c.post("/api/records", json={"patient_name": ""}).status_code == 422
