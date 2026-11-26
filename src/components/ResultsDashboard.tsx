"use client";

import { useMemo, useState } from "react";
import {
  Award,
  Download,
  Edit3,
  Eye,
  Lock,
  Printer,
  Search,
  Trash2,
} from "lucide-react";
import { COURSES, GRADE_MAP, SPECIALIZATION_MAP, type SpecializationCode } from "@/lib/curriculum";
import type { StudentDashboardPayload } from "@/lib/types";
import { FuzzyVisualizer } from "./FuzzyVisualizer";
import { PrintableLetter } from "./PrintableLetter";
import { TranscriptManager } from "./TranscriptManager";

interface Props {
  data: StudentDashboardPayload;
  onRefresh: () => Promise<void>;
}

export function ResultsDashboard({ data, onRefresh }: Props) {
  const [viewMode, setViewMode] = useState<"summary" | "edit" | "trace" | "grades">("summary");
  const [selectedTraceCode, setSelectedTraceCode] = useState<SpecializationCode>(
    data.recommendations[0]?.specializationCode ?? "ES-01"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const { student, recommendations, grades, preferenceComparison } = data;
  const topRecs = recommendations.filter((r) => r.rankPosition === 1);
  const activeTraceRec =
    recommendations.find((r) => r.specializationCode === selectedTraceCode) ?? recommendations[0];

  const gradeLookup = useMemo(() => {
    const map: Record<string, (typeof grades)[number]> = {};
    for (const g of grades) map[g.courseCode] = g;
    return map;
  }, [grades]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return COURSES;
    return COURSES.filter((c) => {
      const g = gradeLookup[c.code]?.letterGrade ?? "";
      return (
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        `semester ${c.semester}`.includes(q) ||
        g.toLowerCase() === q
      );
    });
  }, [searchQuery, gradeLookup]);

  async function handleResetHistory() {
    setDeleting(true);
    try {
      const res = await fetch("/api/history", { method: "DELETE" });
      if (res.ok) {
        setDeleteConfirmOpen(false);
        await onRefresh();
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="no-print" style={{ display: "grid", gap: 18 }}>
        {/* Notice Terkunci + Menu Aksi Utama */}
        <section className="card card-accent-gold" data-tour="tour-step-result">
          <div className="section-header" style={{ marginBottom: 12 }}>
            <div>
              <span className="eyebrow">HASIL ASESMEN PEMINATAN</span>
              <h2 style={{ margin: "0 0 4px", fontSize: 20, color: "var(--navy)" }}>
                Hasil Rekomendasi Peminatan - {student.fullName}
              </h2>
              <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                NIM: <span className="mono">{student.nim}</span> | {student.prodi} | Kelas{" "}
                {student.className || "-"}
              </p>
            </div>
            <span className="badge badge-gold">
              <Lock size={13} /> Tes Selesai
            </span>
          </div>

          <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--text-muted)" }}>
            Tes kompetensi sudah selesai dan skor tersimpan. Anda dapat melihat detail perhitungan, memperbaiki nilai mata kuliah, atau mengunduh surat rekomendasi PA.
          </p>

          {statusNotice && (
            <div className="notice notice-success" style={{ marginBottom: 14 }}>
              {statusNotice}
            </div>
          )}

          {/* Tab Navigasi Tampilan */}
          <div className="tabs" style={{ marginBottom: 14 }}>
            <button
              type="button"
              className={`tab-btn ${viewMode === "summary" ? "active" : ""}`}
              onClick={() => setViewMode("summary")}
            >
              <Award size={14} style={{ verticalAlign: "text-bottom", marginRight: 5 }} />
              Ringkasan Hasil
            </button>
            <button
              type="button"
              className={`tab-btn ${viewMode === "trace" ? "active" : ""}`}
              onClick={() => setViewMode("trace")}
            >
              <Eye size={14} style={{ verticalAlign: "text-bottom", marginRight: 5 }} />
              Detail Perhitungan
            </button>
            <button
              type="button"
              className={`tab-btn ${viewMode === "grades" ? "active" : ""}`}
              onClick={() => setViewMode("grades")}
            >
              <Search size={14} style={{ verticalAlign: "text-bottom", marginRight: 5 }} />
              Transkrip (32 MK)
            </button>
            <button
              type="button"
              className={`tab-btn ${viewMode === "edit" ? "active" : ""}`}
              onClick={() => {
                setStatusNotice(null);
                setViewMode("edit");
              }}
            >
              <Edit3 size={14} style={{ verticalAlign: "text-bottom", marginRight: 5 }} />
              Edit Nilai
            </button>
          </div>

          {/* Bilah Aksi Dokumen & Reset */}
          <div className="dashboard-actions">
            <div className="dashboard-doc-actions">
              <a className="btn btn-gold btn-sm" href="/api/recommendation/pdf">
                <Download size={14} /> Unduh Surat PA (.PDF)
              </a>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => window.print()}
              >
                <Printer size={14} /> Cetak Surat
              </button>
            </div>
            <button
              type="button"
              className="btn btn-danger-outline btn-sm"
              onClick={() => setDeleteConfirmOpen(true)}
            >
              <Trash2 size={14} /> Hapus Riwayat Nilai
            </button>
          </div>
        </section>

        {viewMode === "edit" && (
          <TranscriptManager
            initialGrades={grades}
            preferredCode={student.preferredSpecializationCode}
            isEditAfterComplete={true}
            onCancelEdit={() => setViewMode("summary")}
            onSaved={async () => {
              await onRefresh();
              setViewMode("summary");
              setStatusNotice(
                "Nilai transkrip berhasil diperbarui dan rekomendasi langsung dihitung ulang."
              );
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}

        {viewMode === "summary" && (
          <>
            {/* Banner Rekomendasi Utama + Evaluasi Pilihan Awal */}
            <div className="grid-2">
              <div className="card" style={{ background: "var(--navy)", color: "#ffffff" }}>
                <span className="mono" style={{ fontSize: 11, color: "var(--gold)", letterSpacing: "0.06em" }}>
                  REKOMENDASI UTAMA {topRecs.length > 1 ? "(SKOR SAMA)" : ""}
                </span>
                <h3 style={{ margin: "6px 0 8px", fontSize: 22, color: "#ffffff" }}>
                  {topRecs.map((r) => r.specializationName).join(" / ")}
                </h3>
                <div className="mono" style={{ fontSize: 14, color: "#DCE4F7" }}>
                  Nilai Kesesuaian:{" "}
                  <strong style={{ color: "var(--gold)", fontSize: 18 }}>
                    {topRecs[0]?.suitabilityScore.toFixed(2)}%
                  </strong>
                </div>
              </div>

              <div className="card card-accent-top">
                <span className="eyebrow">PERBANDINGAN PILIHAN AWAL</span>
                <h3 style={{ margin: "4px 0 8px", fontSize: 18, color: "var(--navy)" }}>
                  {student.preferredSpecializationCode
                    ? SPECIALIZATION_MAP[student.preferredSpecializationCode]?.name
                    : "Belum dipilih"}
                </h3>
                {preferenceComparison && (
                  <div
                    className={
                      preferenceComparison.status === "SANGAT_SESUAI"
                        ? "notice notice-success"
                        : "notice notice-gold"
                    }
                  >
                    {preferenceComparison.status === "SANGAT_SESUAI" ? (
                      <>
                        <strong>Sesuai rekomendasi</strong> - Pilihan awal Anda sejalan dengan hasil terbaik sistem.
                      </>
                    ) : (
                      <>
                        <strong>Perlu pertimbangan PA</strong> - Selisih{" "}
                        <span className="mono">{preferenceComparison.gapToTop.toFixed(2)}</span> poin dari rekomendasi utama.
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* 3 Kartu Rincian Peminatan (Peringkat #1 di Tengah) */}
            {(() => {
              const podiumRecs =
                recommendations.length === 3
                  ? [recommendations[1], recommendations[0], recommendations[2]]
                  : recommendations;
              return (
                <div className="podium-grid">
                  {podiumRecs.map((rec, idx) => {
                    const isFirst =
                      rec.rankPosition === 1 && (topRecs.length === 1 || idx === 1);
                    return (
                      <article
                        key={rec.specializationCode}
                        className={`podium-card ${isFirst ? "is-first" : ""}`}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            gap: 8,
                            marginBottom: 14,
                          }}
                        >
                          <h3
                            style={{
                              margin: 0,
                              fontSize: isFirst ? 17.5 : 16,
                              color: isFirst ? "#ffffff" : "var(--navy)",
                            }}
                          >
                            {rec.specializationName}
                          </h3>
                          <span
                            className="badge"
                            style={
                              isFirst
                                ? {
                                    flexShrink: 0,
                                    background: "var(--gold)",
                                    color: "var(--navy-deep)",
                                    borderColor: "var(--gold)",
                                  }
                                : { flexShrink: 0 }
                            }
                          >
                            Peringkat #{rec.rankPosition}
                          </span>
                        </div>

                        <div style={{ display: "grid", gap: 9 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                            <span style={{ color: isFirst ? "#cfd8f3" : "var(--text-muted)" }}>
                              Skor Akademik
                            </span>
                            <strong className="mono">{rec.academicScore.toFixed(2)}</strong>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                            <span style={{ color: isFirst ? "#cfd8f3" : "var(--text-muted)" }}>
                              Skor Tes
                            </span>
                            <strong className="mono">{rec.competencyScore.toFixed(2)}</strong>
                          </div>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              padding: "9px 11px",
                              borderRadius: 6,
                              background: isFirst
                                ? "rgba(255, 255, 255, 0.13)"
                                : "var(--periwinkle-soft)",
                              fontSize: 13.5,
                              marginTop: 2,
                            }}
                          >
                            <strong style={{ color: isFirst ? "#ffffff" : "var(--navy)" }}>
                              Nilai Kesesuaian
                            </strong>
                            <strong
                              className="mono"
                              style={{ color: isFirst ? "var(--gold)" : "var(--navy)" }}
                            >
                              {rec.suitabilityScore.toFixed(2)}%
                            </strong>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              );
            })()}
          </>
        )}

        {viewMode === "trace" && activeTraceRec && (
          <section className="card card-accent-top">
            <div className="section-header">
              <div>
                <span className="eyebrow">TRANSPARANSI METODE MAMDANI</span>
                <h3 style={{ margin: 0, color: "var(--navy)" }}>
                  Jejak Fuzzifikasi, Evaluasi 9 Aturan MIN, Agregasi MAX &amp; Centroid
                </h3>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {recommendations.map((rec) => (
                  <button
                    key={rec.specializationCode}
                    type="button"
                    className={
                      selectedTraceCode === rec.specializationCode
                        ? "btn btn-primary btn-sm"
                        : "btn btn-secondary btn-sm"
                    }
                    onClick={() => setSelectedTraceCode(rec.specializationCode)}
                  >
                    {rec.specializationName}
                  </button>
                ))}
              </div>
            </div>
            <FuzzyVisualizer title={activeTraceRec.specializationName} trace={activeTraceRec.trace} />
          </section>
        )}

        {viewMode === "grades" && (
          <section className="card card-accent-top">
            <div className="section-header">
              <div>
                <span className="eyebrow">ARSIP NILAI PRIBADI</span>
                <h3 style={{ margin: 0, color: "var(--navy)" }}>
                  Daftar Nilai Transkrip Tersimpan (32 Mata Kuliah)
                </h3>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", width: "min(320px, 100%)" }}>
                <input
                  type="text"
                  placeholder="Cari MK / semester / nilai (mis. A, Fuzzy)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>No</th>
                    <th>Sem</th>
                    <th>Kode MK</th>
                    <th>Mata Kuliah</th>
                    <th>SKS</th>
                    <th>Nilai Huruf</th>
                    <th>Angka Mutu</th>
                    <th>Skor</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCourses.map((c) => {
                    const g = gradeLookup[c.code];
                    const conv = g ? GRADE_MAP[g.letterGrade] : null;
                    return (
                      <tr key={c.code}>
                        <td className="mono">{String(c.no).padStart(2, "0")}</td>
                        <td className="mono">S{c.semester}</td>
                        <td className="mono">{c.code}</td>
                        <td><strong>{c.name}</strong></td>
                        <td className="mono">{c.credits}</td>
                        <td>
                          <span className={conv?.passing ? "badge badge-success" : "badge badge-danger"}>
                            {g?.letterGrade ?? "-"}
                          </span>
                        </td>
                        <td className="mono">{g ? g.gradePoints.toFixed(2) : "-"}</td>
                        <td className="mono">{g ? g.normalizedScore.toFixed(2) : "-"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      {/* Modal Konfirmasi Hapus Riwayat Nilai */}
      {deleteConfirmOpen && (
        <div className="modal-backdrop no-print">
          <div className="modal-box" style={{ maxWidth: 460 }}>
            <h3 style={{ margin: "0 0 8px", color: "var(--danger)", fontSize: 18 }}>
              Hapus Riwayat Nilai?
            </h3>
            <p style={{ fontSize: 13.5, color: "var(--text-muted)", marginBottom: 12 }}>
              Daftar nilai mata kuliah, peminatan awal, dan hasil rekomendasi akan dikosongkan supaya bisa diisi ulang.
            </p>
            <div className="notice notice-gold" style={{ marginBottom: 16 }}>
              Skor tes kompetensi tetap tersimpan dan tes tidak dapat dikerjakan ulang.
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={deleting}
                onClick={() => setDeleteConfirmOpen(false)}
              >
                Batal
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={deleting}
                onClick={() => void handleResetHistory()}
              >
                {deleting ? "Menghapus…" : "Ya, Hapus Nilai"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dokumen Cetak Resmi Khusus Print Browser */}
      <PrintableLetter data={data} />
    </>
  );
}
