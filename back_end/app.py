from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

import inti

app = FastAPI(title="CekFakta API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


class Masukan(BaseModel):
    teks: str | None = None
    url: str | None = None


@app.get("/")
def cek_hidup():
    return {"status": "ok", "layanan": "CekFakta API"}


@app.post("/prediksi")
def prediksi(m: Masukan):
    if not (m.teks or m.url):
        raise HTTPException(status_code=422, detail="Isi 'teks' atau 'url'.")
    try:
        return inti.analisis(teks=m.teks, url=m.url)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception:
        raise HTTPException(status_code=502, detail="Gagal mengambil atau menganalisis isi tautan.")
