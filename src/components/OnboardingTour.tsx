"use client";

import { useEffect, useState } from "react";
import { Check, Info, X } from "lucide-react";

interface TourStep {
  stepCode: string;
  targetTourId: string;
  title: string;
  description: string;
  tip: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    stepCode: "MISI 01 / 04",
    targetTourId: "tour-step-preference",
    title: "Tentukan Pilihan Peminatan Awal",
    description:
      "Pilih satu jalur minat awal Anda (Embedded System, Sistem Cerdas, atau Jaringan & Digital Forensik) sebagai pembanding di hasil akhir. Pilihan ini tidak memengaruhi perhitungan skor.",
    tip: "Pilih bidang yang saat ini paling Anda minati sebelum melihat hasil analisis.",
  },
  {
    stepCode: "MISI 02 / 04",
    targetTourId: "tour-step-transcript",
    title: "Isi Nilai Transkrip Semester 1–4 (32 MK)",
    description:
      "Masukkan nilai 32 mata kuliah melalui impor template Excel, unggah PDF transkrip digital SIAKAD UNM, atau pengisian manual per semester.",
    tip: "Pastikan PDF berasal langsung dari SIAKAD (bukan hasil foto/scan). Jika ada salah input, Anda tetap dapat mengedit nilai transkrip kapan saja.",
  },
  {
    stepCode: "MISI 03 / 04",
    targetTourId: "tour-step-test",
    title: "Kerjakan Tes Kompetensi",
    description:
      "Tes terdiri dari 30 soal pilihan ganda dengan batas waktu pengerjaan 15 menit.",
    tip: "Setelah tes diselesaikan, skor akan terkunci permanen dan tes hanya dapat dikerjakan satu kali.",
  },
  {
    stepCode: "MISI 04 / 04",
    targetTourId: "tour-step-result",
    title: "Lihat Hasil & Cetak Surat Rekomendasi PA",
    description:
      "Sistem menghitung kesesuaian setiap peminatan berdasarkan nilai transkrip serta hasil tes, lalu menerbitkan surat rekomendasi resmi PDF untuk konsultasi Dosen PA.",
    tip: "Anda tetap dapat masuk kembali untuk meninjau hasil, memperbarui nilai transkrip, atau mencetak ulang surat.",
  },
];

interface Props {
  open: boolean;
  onFinish: () => void;
}

export function OnboardingTour({ open, onFinish }: Props) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!open) {
      document.querySelectorAll(".tour-highlight").forEach((el) => el.classList.remove("tour-highlight"));
      return;
    }

    const current = TOUR_STEPS[stepIdx];
    document.querySelectorAll(".tour-highlight").forEach((el) => el.classList.remove("tour-highlight"));
    const target = document.querySelector(`[data-tour="${current.targetTourId}"]`);
    if (target) {
      target.classList.add("tour-highlight");
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    return () => {
      document.querySelectorAll(".tour-highlight").forEach((el) => el.classList.remove("tour-highlight"));
    };
  }, [open, stepIdx]);

  if (!open) return null;

  const current = TOUR_STEPS[stepIdx];
  const progress = ((stepIdx + 1) / TOUR_STEPS.length) * 100;

  return (
    <div className="tour-card no-print" role="dialog" aria-label="Panduan Pengguna Baru SI-PINAT">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <span
          className="mono"
          style={{
            background: "var(--gold)",
            color: "var(--navy-deep)",
            padding: "2px 8px",
            borderRadius: 4,
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          {current.stepCode}
        </span>
        <button
          type="button"
          onClick={onFinish}
          aria-label="Lewati panduan"
          style={{
            background: "transparent",
            border: "none",
            color: "#CBD5F0",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            fontSize: 12,
          }}
        >
          Lewati <X size={15} />
        </button>
      </div>

      {/* Progress bar ala tutorial game */}
      <div style={{ height: 5, background: "rgba(255,255,255,0.16)", borderRadius: 4, marginBottom: 14, overflow: "hidden" }}>
        <div style={{ width: `${progress}%`, height: "100%", background: "var(--gold)", transition: "width 0.2s ease" }} />
      </div>

      <div style={{ marginBottom: 12 }}>
        <h3 style={{ margin: "0 0 6px", fontSize: 15.5, color: "#FFFFFF" }}>{current.title}</h3>
        <p style={{ margin: 0, fontSize: 13, color: "#DCE4F7", lineHeight: 1.5 }}>{current.description}</p>
      </div>

      <div
        style={{
          background: "rgba(255,255,255,0.08)",
          border: "1px solid rgba(255,255,255,0.16)",
          padding: "9px 11px",
          borderRadius: 6,
          fontSize: 12,
          color: "#F8FAFC",
          marginBottom: 14,
          display: "flex",
          gap: 8,
          alignItems: "flex-start",
        }}
      >
        <Info size={15} style={{ flexShrink: 0, marginTop: 2, color: "var(--gold)" }} />
        <span>{current.tip}</span>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <button
          type="button"
          className="btn btn-ghost-light btn-sm"
          disabled={stepIdx === 0}
          onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
        >
          ← Sebelumnya
        </button>

        {stepIdx < TOUR_STEPS.length - 1 ? (
          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={() => setStepIdx((s) => Math.min(TOUR_STEPS.length - 1, s + 1))}
          >
            Lanjut →
          </button>
        ) : (
          <button type="button" className="btn btn-gold btn-sm" onClick={onFinish}>
            <Check size={15} /> Siap Mulai!
          </button>
        )}
      </div>
    </div>
  );
}
