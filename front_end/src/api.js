const dariLink = new URLSearchParams(window.location.search).get("api");
const API_URL = (dariLink || import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export const MODE_CONTOH = !API_URL;

function tunggu(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function periksaContoh({ tab, url, teks }) {
  await tunggu(700);
  const nilai = (tab === "url" ? url : teks).toLowerCase();
  if (/\.go\.id|bmkg|kemenkeu|antaranews/.test(nilai)) {
    return { skor: 93, ringkasan: "Contoh: isi selaras dengan pola berita resmi.", domain: "Resmi (.go.id)", klarifikasi_serupa: 0 };
  }
  if (/hadiah|gratis|sebarkan|viral|bantuan tunai|\.xyz/.test(nilai)) {
    return { skor: 14, ringkasan: "Contoh: pola bahasa mirip pesan berantai penipuan.", domain: "Tidak dikenal", klarifikasi_serupa: 3 };
  }
  return { skor: 58, ringkasan: "Contoh: model belum cukup yakin, periksa sumber primer.", domain: "Tidak dikenal", klarifikasi_serupa: 0 };
}

export async function periksa(masukan) {
  if (MODE_CONTOH) return { ...(await periksaContoh(masukan)), contoh: true };

  const body = masukan.tab === "url" ? { url: masukan.url } : { teks: masukan.teks };
  const res = await fetch(`${API_URL}/prediksi`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    let pesan = `Server membalas ${res.status}`;
    try { pesan = (await res.json()).detail || pesan; } catch { /* abaikan */ }
    const err = new Error(pesan);
    err.pesan = pesan;
    throw err;
  }
  return res.json();
}
