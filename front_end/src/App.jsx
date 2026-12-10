import { useState } from "react";
import { periksa } from "./api.js";

/* ---------- data statis ---------- */
const CONTOH = {
  hoax: "Beredar pesan berantai di WhatsApp yang mengatasnamakan Kementerian Sosial: pemerintah membagikan bantuan tunai Rp2 juta untuk semua warga. Klik tautan dan isi data diri sekarang juga sebelum kuota habis, sebarkan ke 10 grup agar kamu terdaftar!",
  fact: "Menteri Keuangan menyampaikan bahwa pemerintah akan membahas rancangan anggaran bersama Komisi XI DPR pekan depan. Pembahasan mencakup asumsi dasar ekonomi makro dan target penerimaan negara, kata dia dalam rapat kerja di Jakarta.",
};

const CARA_KERJA = [
  { ikon: "verified_user", judul: "Pemeriksaan Domain", isi: "Mencocokkan alamat situs dengan daftar domain resmi dan media yang kami kurasi, serta menandai domain yang tidak dikenal." },
  { ikon: "psychology", judul: "Analisis Pola Teks", isi: "Model machine learning (TF-IDF + Logistic Regression) mengenali pola bahasa yang lazim pada hoaks: kalimat provokatif, desakan membagikan pesan, dan klaim berlebihan." },
  { ikon: "manage_search", judul: "Cocokkan Arsip Klarifikasi", isi: "Membandingkan isi teks dengan arsip klarifikasi hoaks resmi Komdigi untuk melihat apakah klaim serupa pernah dibantah." },
];

/* ---------- helper ---------- */
function statusDariSkor(skor) {
  if (skor >= 80) return "fact";
  if (skor >= 45) return "caution";
  return "hoax";
}

const TAMPIL = {
  fact: { badge: "Fakta", judul: "Cenderung Fakta", kelasBadge: "bg-verified text-on-verified", kelasSkor: "text-verified" },
  caution: { badge: "Perlu Verifikasi", judul: "Perlu Verifikasi Tambahan", kelasBadge: "bg-caution text-on-caution", kelasSkor: "text-caution" },
  hoax: { badge: "Indikasi Hoaks", judul: "Terindikasi Hoaks", kelasBadge: "bg-hoax text-on-hoax", kelasSkor: "text-primary" },
};

const Ikon = ({ nama, className = "" }) => (
  <span className={`material-symbols-outlined ${className}`} aria-hidden="true">{nama}</span>
);

/* ---------- bagian halaman ---------- */
function Header() {
  return (
    <header className="w-full max-w-6xl mx-auto px-page-margin py-gutter-lg flex items-center justify-between gap-gutter-md">
      <a href="#" className="inline-flex items-center gap-gutter-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-surface rounded-sm">
        <span className="font-headline text-headline-md text-on-surface tracking-tight">CekFakta</span>
        <span className="w-2 h-2 rounded-full bg-primary inline-block mt-1" aria-hidden="true"></span>
      </a>
      <nav aria-label="Navigasi utama" className="hidden sm:flex items-center gap-gutter-xl">
        {[["#alat-cek", "Detektor"], ["#cara-kerja", "Cara Kerja"], ["#indikator", "Indikator"]].map(([href, nama]) => (
          <a key={href} href={href} className="font-label text-label-lg text-on-surface hover:text-on-surface-variant transition-colors duration-state-change">{nama}</a>
        ))}
      </nav>
      <a href="#alat-cek" className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-secondary text-on-secondary font-label hover:bg-outline transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <span className="text-label-lg">Uji Klaim</span>
      </a>
    </header>
  );
}

function Hero({ onContoh }) {
  const tombol = "px-gutter-md py-gutter-xs rounded-full bg-surface-card text-on-surface-card font-label text-label-sm border border-outline hover:border-primary hover:text-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";
  return (
    <div className="lg:col-span-5 flex flex-col gap-gutter-lg pt-gutter-sm">
      <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
        Cek fakta berita sebelum kamu bagikan.
      </h1>
      <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
        Tempel tautan artikel atau isi pesan yang lewat di linimasa. CekFakta menganalisis pola bahasanya dengan machine learning dan mencocokkannya dengan arsip klarifikasi resmi.
      </p>
      <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
        <span className="font-label text-label-sm text-on-surface-variant">Coba dengan contoh cepat:</span>
        <div className="flex flex-wrap gap-gutter-sm">
          <button type="button" onClick={() => onContoh("hoax")} className={tombol}>Pesan Bantuan Tunai Viral</button>
          <button type="button" onClick={() => onContoh("fact")} className={tombol}>Berita Rapat Anggaran</button>
        </div>
      </div>
    </div>
  );
}

function Tab({ aktif, onClick, ikon, children }) {
  const kelas = aktif
    ? "bg-primary text-on-primary"
    : "text-on-surface-card-muted hover:text-on-surface-card";
  return (
    <button role="tab" aria-selected={aktif} tabIndex={aktif ? 0 : -1} onClick={onClick}
      className={`inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full font-label transition-colors duration-state-change ${kelas}`}>
      <Ikon nama={ikon} className="text-title-md" />
      <span className="text-label-lg">{children}</span>
    </button>
  );
}

function PanelHasil({ memuat, galat, hasil }) {
  if (memuat) {
    return <p className="font-mono text-mono-sm text-on-surface-card-muted">Sedang menganalisis…</p>;
  }
  if (galat) {
    return <p role="alert" className="font-body text-body-md text-primary">{galat}</p>;
  }
  if (!hasil) {
    return <p className="font-body text-body-md text-on-surface-card-muted">Hasil analisis akan tampil di sini setelah kamu menekan “Periksa Berita”.</p>;
  }
  const status = statusDariSkor(hasil.skor);
  const t = TAMPIL[status];
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-mono text-mono-sm text-on-surface-card-muted">HASIL ANALISIS TERBARU</span>
          <h2 className="font-title text-title-lg text-on-surface-card">{t.judul}</h2>
        </div>
        <span className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-sm ${t.kelasBadge}`}>{t.badge}</span>
      </div>
      <p className="font-body text-body-md text-on-surface-card-muted text-pretty">{hasil.ringkasan}</p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm pt-gutter-xs">
        <Metrik label="Skor Fakta (model)" nilai={`${hasil.skor} / 100`} kelas={t.kelasSkor} />
        <Metrik label="Reputasi Domain" nilai={hasil.domain} />
        <Metrik label="Klarifikasi Komdigi Serupa" nilai={`${hasil.klarifikasi_serupa} artikel`} />
      </div>
      {hasil.rujukan?.length > 0 && (
        <p className="font-body text-body-md text-on-surface-card">
          Klaim serupa pernah dibantah:{" "}
          <a href={hasil.rujukan[0].url} target="_blank" rel="noreferrer" className="text-primary underline">{hasil.rujukan[0].judul}</a>
        </p>
      )}
      <p className="font-label text-label-sm text-on-surface-card-muted">
        Skor menunjukkan tingkat keyakinan model, bukan kepastian kebenaran. Selalu periksa sumber primer.
        {hasil.contoh && " (Data contoh — backend belum tersambung.)"}
      </p>
    </>
  );
}

function Metrik({ label, nilai, kelas = "text-on-surface-card" }) {
  return (
    <div className="rounded-md bg-outline-subtle p-gutter-md flex flex-col gap-gutter-xs">
      <span className="font-label text-label-sm text-on-surface-card-muted">{label}</span>
      <span className={`font-mono text-mono-md tabular-nums ${kelas}`}>{nilai}</span>
    </div>
  );
}

function KartuPengecek({ tab, setTab, url, setUrl, teks, setTeks, onPeriksa, memuat, galat, hasil }) {
  return (
    <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
      <article className="bg-surface-card text-on-surface-card rounded-xl p-gutter-lg sm:p-gutter-xl border border-outline-subtle flex flex-col gap-gutter-lg">
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div role="tablist" aria-label="Pilih metode pengecekan" className="inline-flex p-gutter-xs rounded-full bg-outline-subtle gap-gutter-xs">
              <Tab aktif={tab === "url"} onClick={() => setTab("url")} ikon="link">Tautan (URL)</Tab>
              <Tab aktif={tab === "text"} onClick={() => setTab("text")} ikon="article">Teks / Pesan</Tab>
            </div>
            <span className="font-mono text-mono-sm text-on-surface-card-muted">Gratis &amp; Tanpa Login</span>
          </div>

          {tab === "url" ? (
            <div role="tabpanel" className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-sm w-full">
                <span className="font-label text-label-lg text-on-surface-card">Tautan Artikel Berita</span>
                <div className="relative flex items-center">
                  <Ikon nama="link" className="absolute left-gutter-md text-primary text-title-md" />
                  <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://portalberita.id/artikel-terbaru" inputMode="url"
                    className="w-full rounded-md bg-outline-subtle border border-outline-subtle text-on-surface-card placeholder:text-on-surface-card-muted pl-11 pr-11 py-gutter-md font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none" />
                  <button type="button" onClick={() => setUrl("")} aria-label="Hapus tautan"
                    className="absolute right-gutter-sm inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-card-muted hover:text-primary transition-colors duration-state-change">
                    <Ikon nama="close" className="text-title-md" />
                  </button>
                </div>
                <span className="font-label text-label-sm text-on-surface-card-muted">Tempel tautan dari portal berita daring. Sistem akan mengambil isi artikelnya.</span>
              </label>
            </div>
          ) : (
            <div role="tabpanel" className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-sm w-full">
                <span className="font-label text-label-lg text-on-surface-card">Isi Berita atau Pesan Berantai</span>
                <textarea rows={5} value={teks} onChange={(e) => setTeks(e.target.value)} placeholder="Tempel paragraf berita atau pesan berantai yang ingin kamu periksa..."
                  className="w-full rounded-md bg-outline-subtle border border-outline-subtle text-on-surface-card placeholder:text-on-surface-card-muted px-gutter-md py-gutter-md font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none resize-none" />
                <span className="font-label text-label-sm text-on-surface-card-muted">Tempel satu paragraf atau lebih (bukan hanya judul) agar hasil lebih akurat.</span>
              </label>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-xs">
          <span className="font-mono text-mono-sm text-on-surface-card-muted">Model: TF-IDF + Logistic Regression</span>
          <button type="button" onClick={onPeriksa} disabled={memuat}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-primary text-on-primary font-label hover:bg-primary-hover active:scale-95 disabled:opacity-60 transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-surface-card">
            <Ikon nama="fact_check" className="text-title-md" />
            <span className="text-label-lg">{memuat ? "Memeriksa…" : "Periksa Berita"}</span>
          </button>
        </div>

        <div className="pt-gutter-lg border-t border-outline-subtle flex flex-col gap-gutter-md" aria-live="polite">
          <PanelHasil memuat={memuat} galat={galat} hasil={hasil} />
        </div>
      </article>
    </div>
  );
}

function CaraKerja() {
  return (
    <section id="cara-kerja" className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-outline pb-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">Cara kerja verifikasi</h2>
          <p className="font-body text-body-md text-on-surface-variant">Tiga lapisan pemeriksaan untuk menyaring informasi sebelum menyebar.</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        {CARA_KERJA.map((k) => (
          <article key={k.judul} className="h-full bg-surface-card text-on-surface-card rounded-lg p-gutter-lg border border-outline-subtle flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-md">
              <h3 className="font-title text-title-lg text-on-surface-card">{k.judul}</h3>
              <Ikon nama={k.ikon} className="text-primary text-title-lg" />
            </header>
            <p className="font-body text-body-md text-on-surface-card-muted text-pretty">{k.isi}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Indikator() {
  return (
    <section id="indikator" className="bg-surface-card text-on-surface-card rounded-xl p-gutter-lg sm:p-gutter-xl border border-outline-subtle flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-lg">
      <div className="flex flex-col gap-gutter-xs max-w-prose">
        <h2 className="font-headline text-headline-md text-on-surface-card">Tiga label hasil yang mudah dibaca</h2>
        <p className="font-body text-body-md text-on-surface-card-muted">Skor dari model diterjemahkan menjadi satu status ringkas. Pita tengah berarti model belum yakin.</p>
      </div>
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <span className="px-gutter-md py-gutter-xs rounded-full bg-verified text-on-verified font-label text-label-sm">Fakta (80–100)</span>
        <span className="px-gutter-md py-gutter-xs rounded-full bg-caution text-on-caution font-label text-label-sm">Perlu Verifikasi (45–79)</span>
        <span className="px-gutter-md py-gutter-xs rounded-full bg-hoax text-on-hoax font-label text-label-sm">Indikasi Hoaks (0–44)</span>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="w-full max-w-6xl mx-auto px-page-margin py-gutter-lg border-t border-outline flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md">
      <div className="flex items-center gap-gutter-sm">
        <span className="font-headline text-title-lg text-on-surface">CekFakta</span>
        <span className="font-body text-body-md text-on-surface-variant">— Detektor berita berbasis machine learning.</span>
      </div>
      <span className="font-mono text-mono-sm text-on-surface-variant">© 2026 CekFakta</span>
    </footer>
  );
}

/* ---------- halaman utama ---------- */
export default function App() {
  const [tab, setTab] = useState("url");
  const [url, setUrl] = useState("");
  const [teks, setTeks] = useState("");
  const [hasil, setHasil] = useState(null);
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState("");

  function muatContoh(jenis) {
    setTab("text");
    setTeks(CONTOH[jenis]);
    setHasil(null);
    setGalat("");
  }

  async function onPeriksa() {
    setGalat("");
    const nilai = (tab === "url" ? url : teks).trim();
    if (!nilai) return setGalat("Masukkan tautan atau teks terlebih dahulu.");
    if (tab === "text" && nilai.split(/\s+/).length < 5) return setGalat("Teks terlalu pendek. Tempel minimal satu kalimat lengkap.");

    setMemuat(true);
    try {
      setHasil(await periksa({ tab, url: url.trim(), teks: teks.trim() }));
    } catch (e) {
      setHasil(null);
      setGalat(e.pesan || "Gagal menghubungi server. Coba lagi sebentar lagi.");
    } finally {
      setMemuat(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 w-full max-w-6xl mx-auto px-page-margin pt-gutter-lg pb-section flex flex-col gap-section">
        <section id="alat-cek" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <Hero onContoh={muatContoh} />
          <KartuPengecek {...{ tab, setTab, url, setUrl, teks, setTeks, onPeriksa, memuat, galat, hasil }} />
        </section>
        <CaraKerja />
        <Indikator />
      </main>
      <Footer />
    </div>
  );
}
