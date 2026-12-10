"""Logika inti CekFakta: model, ringkasan, domain, kemiripan arsip Komdigi, ambil teks dari URL."""
import os, re
from urllib.parse import urlparse
import joblib
import pandas as pd
import requests
from bs4 import BeautifulSoup
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics.pairwise import linear_kernel
from sklearn.pipeline import Pipeline

from teks_util import prapengolahan  # harus di-import sebelum joblib.load

BASE = os.path.dirname(os.path.abspath(__file__))
MAX_CHAR = 600                # sama dengan panjang teks saat training
AMBANG_SERUPA = 0.50          # hasil kalibrasi: ~1% berita asli lolos, ~96% klaim arsip terdeteksi

MEDIA_DIKENAL = {
    "kompas.com", "detik.com", "antaranews.com", "cnnindonesia.com", "tempo.co",
    "liputan6.com", "kumparan.com", "republika.co.id", "mediaindonesia.com",
    "cnbcindonesia.com", "tirto.id", "kontan.co.id", "bbc.com", "okezone.com",
}

# ---------- model ----------
def _latih_dari_csv():
    df = pd.read_csv(os.path.join(BASE, "data", "dataset_gabungan.csv"))
    model = Pipeline([
        ("tfidf", TfidfVectorizer(preprocessor=prapengolahan, ngram_range=(1, 2),
                                  min_df=3, max_features=50000, sublinear_tf=True)),
        ("clf", LogisticRegression(max_iter=1000, C=3)),
    ])
    model.fit(df["teks"], df["label"])
    return model

def muat_model():
    path = os.path.join(BASE, "model.pkl")
    try:
        return joblib.load(path)
    except Exception as e:  # file tidak ada / versi scikit-learn beda -> latih ulang saat start
        print(f"[CekFakta] model.pkl tidak bisa dimuat ({type(e).__name__}); melatih ulang dari CSV...")
        return _latih_dari_csv()

MODEL = muat_model()

# ---------- arsip klarifikasi Komdigi ----------
_ARSIP = pd.read_csv(os.path.join(BASE, "data", "komdigi_klaim.csv"))
_VEC = TfidfVectorizer(preprocessor=prapengolahan, min_df=2, max_features=40000, sublinear_tf=True)
_MAT = _VEC.fit_transform(_ARSIP["klaim"])

def klarifikasi_serupa(teks, top=3):
    sim = linear_kernel(_VEC.transform([teks]), _MAT).ravel()
    idx = sim.argsort()[::-1][:top]
    rujukan = [{"judul": _ARSIP.title.iloc[i], "url": _ARSIP.url.iloc[i], "kemiripan": round(float(sim[i]), 2)}
               for i in idx if sim[i] >= AMBANG_SERUPA]
    jumlah = int((sim >= AMBANG_SERUPA).sum())
    return jumlah, rujukan

# ---------- util teks ----------
def potong(t, n=MAX_CHAR):
    t = re.sub(r"\s+", " ", t).strip()
    return t if len(t) <= n else t[:n].rsplit(" ", 1)[0]

_STOP = set("yang dan di ke dari untuk dengan pada itu ini adalah akan juga atau dalam oleh sebagai karena tidak ada telah sudah dapat bisa saat kata ujar kami kita mereka dia ia lebih tersebut agar jika".split())

def ringkas(teks, jumlah=2):
    kalimat = [k.strip() for k in re.split(r"(?<=[.!?])\s+", re.sub(r"\s+", " ", teks)) if len(k.strip()) > 25]
    if len(kalimat) <= jumlah:
        return potong(teks, 280)
    kata = [w for w in prapengolahan(teks).split() if w not in _STOP]
    frek = pd.Series(kata).value_counts()
    skor = [sum(frek.get(w, 0) for w in prapengolahan(k).split() if w not in _STOP) / (len(k.split()) ** 0.5) for k in kalimat]
    pilih = sorted(sorted(range(len(kalimat)), key=lambda i: -skor[i])[:jumlah])
    return " ".join(kalimat[i] for i in pilih)

def info_domain(url):
    host = (urlparse(url).hostname or "").lower().removeprefix("www.")
    if not host:
        return "-"
    if host.endswith(".go.id") or host == "go.id":
        return "Resmi (.go.id)"
    if any(host == d or host.endswith("." + d) for d in MEDIA_DIKENAL):
        return "Media dikenal"
    return "Tidak dikenal"

def ambil_teks_dari_url(url):
    if urlparse(url).scheme not in ("http", "https"):
        raise ValueError("Tautan harus diawali http:// atau https://")
    r = requests.get(url, timeout=10, headers={"User-Agent": "Mozilla/5.0 (CekFakta student project)"})
    r.raise_for_status()
    soup = BeautifulSoup(r.text, "html.parser")
    for t in soup(["script", "style", "nav", "footer", "header", "aside"]):
        t.decompose()
    paragraf = [p.get_text(" ", strip=True) for p in soup.find_all("p")]
    teks = " ".join(p for p in paragraf if len(p) > 40)
    if len(teks) < 80:
        raise ValueError("Isi artikel tidak bisa diambil dari tautan ini. Coba tempel teksnya langsung.")
    return teks

# ---------- fungsi utama ----------
def analisis(teks=None, url=None):
    domain = "-"
    if url:
        domain = info_domain(url)
        teks = ambil_teks_dari_url(url)
    teks = potong(teks or "")
    if len(teks) < 20:
        raise ValueError("Teks terlalu pendek.")
    proba = MODEL.predict_proba([teks])[0]
    skor_fakta = float(proba[list(MODEL.classes_).index(0)]) * 100
    jumlah, rujukan = klarifikasi_serupa(teks)
    return {
        "skor": int(round(skor_fakta)),
        "ringkasan": ringkas(teks),
        "domain": domain,
        "klarifikasi_serupa": jumlah,
        "rujukan": rujukan,
    }
