"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Info, Lock, User, X } from "lucide-react";
import { LoginTrackArtwork } from "@/components/LoginTrackArtwork";
import { SPECIALIZATIONS } from "@/lib/curriculum";

export default function LoginPage() {
  const router = useRouter();
  const [nim, setNim] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nim, password }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Login gagal.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setErrorMsg("Gagal terhubung ke server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-concept-shell">
      {/* Ilustrasi Latar Peminatan + Gelombang Navy Bawah */}
      <LoginTrackArtwork />

      {/* Identitas Ringkas Kiri Atas dengan Logo Resmi UNM */}
      <div className="login-concept-brand">
        <img
          src="/images/logo-unm-dark.png"
          alt="Logo Universitas Negeri Makassar"
          className="login-unm-logo"
        />
        <span className="login-brand-divider" aria-hidden="true" />
        <div>
          <div className="login-concept-brand-title">SI-PINAT</div>
          <div className="login-concept-brand-sub">TEKNIK KOMPUTER - UNM</div>
        </div>
      </div>

      {/* Kartu Login Navy di Tengah */}
      <section className="login-concept-card" aria-labelledby="login-heading">
        <h1 id="login-heading" className="login-concept-title">
          Login
        </h1>
        <p className="login-concept-subtitle">
          Sistem rekomendasi jalur peminatan Teknik Komputer UNM berdasarkan nilai transkrip dan tes kompetensi.
        </p>

        <form onSubmit={handleSubmit} className="login-concept-form">
          <div className="pill-field">
            <input
              id="nim-input"
              type="text"
              inputMode="numeric"
              autoComplete="username"
              aria-label="NIM Mahasiswa"
              placeholder="NIM Mahasiswa"
              value={nim}
              onChange={(e) => setNim(e.target.value)}
              required
              autoFocus
            />
            <span className="pill-icon" aria-hidden="true">
              <User size={16} />
            </span>
          </div>

          <div className="pill-field">
            <input
              id="pwd-input"
              type={showPwd ? "text" : "password"}
              autoComplete="current-password"
              aria-label="Kata Sandi"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              aria-label={showPwd ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              onClick={() => setShowPwd((v) => !v)}
              className="pill-icon-btn"
              title={showPwd ? "Sembunyikan sandi" : "Lihat sandi"}
            >
              {showPwd ? <EyeOff size={16} /> : <Lock size={16} />}
            </button>
          </div>

          <div className="login-concept-note">
            Khusus Mahasiswa Prodi Teknik Komputer UNM
          </div>

          {errorMsg && (
            <div className="login-concept-error" role="alert">
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          <button type="submit" className="login-concept-submit" disabled={busy}>
            {busy ? "Memverifikasi..." : "Login"}
          </button>
        </form>

        <div style={{ textAlign: "center", marginTop: 14 }}>
          <button
            type="button"
            className="login-about-trigger"
            onClick={() => setAboutOpen(true)}
          >
            <Info size={14} /> Tentang Sistem
          </button>
        </div>
      </section>

      {/* Modal Popup Tentang Sistem (Opsi 1) */}
      {aboutOpen && (
        <div className="modal-backdrop" onClick={() => setAboutOpen(false)}>
          <div
            className="modal-box"
            style={{ maxWidth: 620 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Tentang Sistem SI-PINAT"
          >
            <div className="section-header" style={{ marginBottom: 12 }}>
              <div>
                <span className="eyebrow">INFORMASI SISTEM</span>
                <h2 style={{ margin: 0, fontSize: 20, color: "var(--navy)" }}>
                  Tentang SI-PINAT Teknik Komputer UNM
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setAboutOpen(false)}
                aria-label="Tutup informasi sistem"
              >
                <X size={15} /> Tutup
              </button>
            </div>

            <p style={{ fontSize: 13.5, color: "var(--text-muted)", marginBottom: 14 }}>
              <strong>SI-PINAT</strong> membantu mahasiswa Program Studi Teknik Komputer UNM mengevaluasi kesesuaian jalur peminatan berdasarkan capaian nilai transkrip Semester 1–4 dan tes kompetensi teknis.
            </p>

            <h3 style={{ fontSize: 14, color: "var(--navy)", marginBottom: 8 }}>
              Tiga Jalur Peminatan
            </h3>
            <div style={{ display: "grid", gap: 8, marginBottom: 16 }}>
              {SPECIALIZATIONS.map((spec) => (
                <div
                  key={spec.code}
                  style={{
                    padding: "10px 12px",
                    borderRadius: 6,
                    background: "var(--surface-alt)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--navy)" }}>
                    {spec.name}
                  </div>
                  <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{spec.description}</div>
                </div>
              ))}
            </div>

            <h3 style={{ fontSize: 14, color: "var(--navy)", marginBottom: 6 }}>
              Alur Penggunaan
            </h3>
            <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: "var(--text)", display: "grid", gap: 4 }}>
              <li>Masuk memakai akun NIM Teknik Komputer yang terdaftar di database.</li>
              <li>Pilih peminatan awal dan isi nilai 32 mata kuliah (Excel, PDF Transkrip SIAKAD, atau manual).</li>
              <li>Kerjakan 30 soal tes kompetensi (hanya dapat dikerjakan <strong>1 kali</strong>).</li>
              <li>Lihat hasil rekomendasi, edit nilai bila ada salah input, dan cetak surat rekomendasi untuk konsultasi Dosen PA.</li>
            </ol>
          </div>
        </div>
      )}
    </main>
  );
}
