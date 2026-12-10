---
title: CekFakta API
emoji: 🔎
colorFrom: green
colorTo: gray
sdk: docker
app_port: 7860
---

Backend CekFakta (FastAPI). Endpoint: `POST /prediksi` dengan body `{"teks": "..."}` atau `{"url": "..."}`.
Taruh `model.pkl` hasil training di folder ini. Kalau tidak ada / beda versi, model dilatih ulang otomatis dari `data/dataset_gabungan.csv`.
