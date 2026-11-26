"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Save,
  Upload,
} from "lucide-react";
import {
  COURSES,
  GRADE_MAP,
  type SpecializationCode,
} from "@/lib/curriculum";
import type { GradeItem } from "@/lib/types";
import type { ParsedTranscriptRow, TranscriptParseResult } from "@/lib/transcript-parser";
import { GradeCombobox } from "./GradeCombobox";

interface Props {
  initialGrades: GradeItem[];
  preferredCode: SpecializationCode | null;
  isEditAfterComplete: boolean;
  onSaved: (recalculated: boolean) => Promise<void>;
  onCancelEdit?: () => void;
}

export function TranscriptManager({
  initialGrades,
  preferredCode,
  isEditAfterComplete,
  onSaved,
  onCancelEdit,
}: Props) {
  const [gradeMap, setGradeMap] = useState<Record<string, { letter: string; source: "MANUAL" | "EXCEL" | "PDF" }>>(() => {
    const init: Record<string, { letter: string; source: "MANUAL" | "EXCEL" | "PDF" }> = {};
    for (const g of initialGrades) {
      init[g.courseCode] = { letter: g.letterGrade, source: g.source };
    }
    return init;
  });

  const [activeTab, setActiveTab] = useState<"manual" | "excel" | "pdf">("manual");
  const [activeSemester, setActiveSemester] = useState<1 | 2 | 3 | 4>(1);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Preview state untuk hasil upload Excel/CSV atau PDF Transkrip Digital
  const [previewResult, setPreviewResult] = useState<TranscriptParseResult | null>(null);
  const [previewEditableGrades, setPreviewEditableGrades] = useState<Record<string, string>>({});

  const filledCount = useMemo(
    () => COURSES.filter((c) => Boolean(gradeMap[c.code]?.letter)).length,
    [gradeMap]
  );

  const semesterCompletion = useMemo(() => {
    const counts: Record<number, { filled: number; total: number }> = {
      1: { filled: 0, total: 0 },
      2: { filled: 0, total: 0 },
      3: { filled: 0, total: 0 },
      4: { filled: 0, total: 0 },
    };
    for (const c of COURSES) {
      counts[c.semester].total += 1;
      if (gradeMap[c.code]?.letter) counts[c.semester].filled += 1;
    }
    return counts;
  }, [gradeMap]);

  function handleChangeGrade(courseCode: string, letter: string) {
    setErrorMsg(null);
    setSuccessMsg(null);
    setGradeMap((prev) => ({
      ...prev,
      [courseCode]: { letter, source: "MANUAL" },
    }));
  }

  async function handleFileUpload(file: File | null, expectedMode: "excel" | "pdf") {
    if (!file) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/grades/import", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Gagal membaca file.");
        return;
      }
      const parsed = json.data as TranscriptParseResult;
      setPreviewResult(parsed);

      const editDraft: Record<string, string> = {};
      for (const row of parsed.matchedRows) {
        editDraft[row.courseCode] = row.letterGrade;
      }
      setPreviewEditableGrades(editDraft);

      if (expectedMode === "pdf" && parsed.isScannedPdf) {
        setErrorMsg(parsed.errors[0] || "File PDF merupakan hasil scan gambar tanpa teks.");
      }
    } catch {
      setErrorMsg("Terjadi gangguan jaringan saat memproses berkas.");
    } finally {
      setUploading(false);
    }
  }

  function applyPreviewToForm() {
    if (!previewResult) return;
    const sourceTag = previewResult.sourceType === "PDF" ? "PDF" : "EXCEL";
    setGradeMap((prev) => {
      const next = { ...prev };
      for (const c of COURSES) {
        const edited = previewEditableGrades[c.code];
        if (edited && GRADE_MAP[edited]) {
          next[c.code] = { letter: edited, source: sourceTag };
        }
      }
      return next;
    });
    setPreviewResult(null);
    setActiveTab("manual");
    setSuccessMsg(
      "Hasil pembacaan berkas diterapkan ke tabel nilai. Silakan periksa kembali tiap semester lalu klik Simpan."
    );
  }

  async function handleSaveAll() {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!isEditAfterComplete && !preferredCode) {
      setErrorMsg("Pilih Peminatan Awal di bagian atas terlebih dahulu.");
      return;
    }

    const missing = COURSES.find((c) => !gradeMap[c.code]?.letter);
    if (missing) {
      setActiveSemester(missing.semester);
      setActiveTab("manual");
      setErrorMsg(
        `Nilai mata kuliah "${missing.name}" (Semester ${missing.semester}) belum dipilih. Lengkapi semua 32 mata kuliah.`
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        preferredCode: isEditAfterComplete ? null : preferredCode,
        grades: COURSES.map((c) => ({
          courseCode: c.code,
          letterGrade: gradeMap[c.code].letter,
          source: gradeMap[c.code].source,
        })),
      };

      const res = await fetch("/api/grades", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Gagal menyimpan nilai.");
        return;
      }

      await onSaved(Boolean(json.data?.recalculated));
    } catch {
      setErrorMsg("Gagal menghubungi server saat menyimpan nilai.");
    } finally {
      setSaving(false);
    }
  }

  const visibleCourses = COURSES.filter((c) => c.semester === activeSemester);

  return (
    <section className="card card-accent-top" data-tour="tour-step-transcript">
      <div className="section-header">
        <div>
          <span className="eyebrow">
            {isEditAfterComplete ? "PERBAIKAN NILAI TRANSKRIP (SKOR TES TERKUNCI)" : "TAHAP 2: DATA AKADEMIK"}
          </span>
          <h2 style={{ margin: isEditAfterComplete ? "0 0 4px" : 0, fontSize: 19, color: "var(--navy)" }}>
            {isEditAfterComplete
              ? "Edit Nilai Transkrip Mata Kuliah (Semester 1–4)"
              : "Input Nilai Transkrip Semester 1–4 (32 Mata Kuliah)"}
          </h2>
          {isEditAfterComplete && (
            <p style={{ margin: 0, color: "var(--text-muted)", fontSize: 13 }}>
              Perbaiki nilai yang salah ketik atau salah baca. Saat disimpan, rekomendasi Fuzzy Mamdani otomatis dihitung ulang menggunakan skor tes Anda yang sudah terkunci.
            </p>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className={filledCount === COURSES.length ? "badge badge-success" : "badge badge-gold"}>
            {filledCount} / {COURSES.length} MK Terisi
          </span>
          {onCancelEdit && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onCancelEdit} disabled={saving}>
              Batal Edit
            </button>
          )}
        </div>
      </div>

      {/* Pilihan Metode Input */}
      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === "manual" ? "active" : ""}`}
          onClick={() => setActiveTab("manual")}
        >
          Input Manual per Semester
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "excel" ? "active" : ""}`}
          onClick={() => setActiveTab("excel")}
        >
          <FileSpreadsheet size={14} style={{ verticalAlign: "text-bottom", marginRight: 5 }} />
          Import Excel (.xlsx)
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "pdf" ? "active" : ""}`}
          onClick={() => setActiveTab("pdf")}
        >
          <FileText size={14} style={{ verticalAlign: "text-bottom", marginRight: 5 }} />
          Upload PDF Transkrip SIAKAD
        </button>
      </div>

      {errorMsg && (
        <div className="notice notice-danger" style={{ marginBottom: 14, display: "flex", gap: 10 }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>{errorMsg}</div>
        </div>
      )}

      {successMsg && (
        <div className="notice notice-success" style={{ marginBottom: 14, display: "flex", gap: 10 }}>
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>{successMsg}</div>
        </div>
      )}

      {activeTab === "excel" && (
        <div style={{ display: "grid", gap: 14, marginBottom: 18 }}>
          <div className="notice">
            <strong>Cara Paling Akurat:</strong> Unduh template resmi Excel di bawah ini (sudah berisi daftar 32 mata kuliah TEKOM UNM beserta pilihan nilai huruf), isi kolom <em>Nilai Huruf</em>, lalu unggah kembali.
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <a className="btn btn-secondary btn-sm" href="/api/grades/template?format=xlsx">
              <Download size={14} /> Unduh Template Excel (.xlsx)
            </a>
          </div>
          <div
            style={{
              border: "2px dashed var(--border-strong)",
              borderRadius: 8,
              padding: 22,
              background: "var(--surface-alt)",
              textAlign: "center",
            }}
          >
            <Upload size={22} color="var(--navy)" style={{ marginBottom: 6 }} />
            <div style={{ fontWeight: 600, color: "var(--navy)", marginBottom: 6 }}>
              Unggah File Excel (.xlsx)
            </div>
            <input
              type="file"
              accept=".xlsx"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                void handleFileUpload(f, "excel");
                e.currentTarget.value = "";
              }}
              style={{ maxWidth: 320 }}
            />
            {uploading && <div className="mono" style={{ marginTop: 8, fontSize: 12 }}>Memeriksa isi berkas…</div>}
          </div>
        </div>
      )}

      {activeTab === "pdf" && (
        <div style={{ display: "grid", gap: 14, marginBottom: 18 }}>
          <div className="notice notice-gold">
            <strong>Perhatian Sebelum Mengunggah PDF Transkrip:</strong>
            <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
              <li>
                <strong>Yang diterima:</strong> File <strong>PDF Transkrip digital asli</strong> yang diunduh / dicetak langsung (<em>Save as PDF</em>) dari portal <strong>SIAKAD UNM</strong>.
              </li>
              <li>
                <strong>Yang tidak diterima:</strong> Foto HP atau hasil scan kertas (<em>CamScanner / foto dijadikan PDF</em>), karena tidak memiliki teks digital.
              </li>
              <li>
                <strong>Cara cek cepat:</strong> Buka PDF Anda dan coba <strong>blok/salin</strong> satu kata. Jika teks bisa diblok, PDF dapat dibaca otomatis oleh sistem.
              </li>
            </ul>
          </div>
          <div
            style={{
              border: "2px dashed var(--border-strong)",
              borderRadius: 8,
              padding: 22,
              background: "var(--surface-alt)",
              textAlign: "center",
            }}
          >
            <FileText size={22} color="var(--navy)" style={{ marginBottom: 6 }} />
            <div style={{ fontWeight: 600, color: "var(--navy)", marginBottom: 6 }}>
              Unggah PDF Transkrip Digital SIAKAD (.pdf)
            </div>
            <input
              type="file"
              accept=".pdf"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                void handleFileUpload(f, "pdf");
                e.currentTarget.value = "";
              }}
              style={{ maxWidth: 320 }}
            />
            {uploading && <div className="mono" style={{ marginTop: 8, fontSize: 12 }}>Mengekstrak teks PDF transkrip…</div>}
          </div>
        </div>
      )}

      {activeTab === "manual" && (
        <div>
          {/* Sub-tabs Semester 1-4 */}
          <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
            {([1, 2, 3, 4] as const).map((sem) => {
              const st = semesterCompletion[sem];
              const full = st.filled === st.total;
              return (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setActiveSemester(sem)}
                  className={activeSemester === sem ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"}
                >
                  Semester {sem}{" "}
                  <span className="mono" style={{ opacity: 0.9 }}>
                    ({st.filled}/{st.total})
                  </span>
                  {full && " ✓"}
                </button>
              );
            })}
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 48 }}>No</th>
                  <th style={{ width: 120 }}>Kode MK</th>
                  <th>Nama Mata Kuliah</th>
                  <th style={{ width: 70, textAlign: "center" }}>SKS</th>
                  <th style={{ width: 160, textAlign: "center" }}>Nilai Huruf</th>
                  <th style={{ width: 130, textAlign: "center" }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {visibleCourses.map((course) => {
                  const chosen = gradeMap[course.code]?.letter || "";
                  const conv = chosen ? GRADE_MAP[chosen] : null;
                  return (
                    <tr key={course.code}>
                      <td className="mono">{String(course.no).padStart(2, "0")}</td>
                      <td className="mono"><strong>{course.code}</strong></td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{course.name}</div>
                        {gradeMap[course.code]?.source && gradeMap[course.code].source !== "MANUAL" && (
                          <span className="mono" style={{ fontSize: 11, color: "var(--periwinkle)" }}>
                            Sumber: {gradeMap[course.code].source}
                          </span>
                        )}
                      </td>
                      <td className="mono" style={{ textAlign: "center" }}>{course.credits}</td>
                      <td>
                        <GradeCombobox
                          ariaLabel={`Nilai huruf ${course.name}`}
                          value={chosen}
                          onChange={(val) => handleChangeGrade(course.code, val)}
                        />
                      </td>
                      <td style={{ textAlign: "center" }}>
                        {conv ? (
                          <span className={conv.passing ? "badge badge-success" : "badge badge-danger"}>
                            {conv.passing ? "Lulus" : "Tidak Lulus"}
                          </span>
                        ) : (
                          <span className="mono" style={{ color: "var(--text-muted)", fontSize: 12 }}>
                            Belum diisi
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Footer Action */}
      <div
        style={{
          marginTop: 18,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
          Pastikan semua 32 mata kuliah Semester 1–4 telah terisi dengan benar sesuai transkrip resmi.
        </div>
        <button type="button" className="btn btn-gold" onClick={handleSaveAll} disabled={saving}>
          <Save size={16} />
          {saving
            ? "Menyimpan..."
            : isEditAfterComplete
              ? "Simpan Perubahan & Hitung Ulang Rekomendasi"
              : "Simpan Nilai Transkrip"}
        </button>
      </div>

      {/* Modal Pratinjau Impor (Bisa Edit Langsung Bila Ada Salah Baca) */}
      {previewResult && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div className="section-header" style={{ marginBottom: 12 }}>
              <div>
                <span className="eyebrow">PRATINJAU IMPOR ({previewResult.sourceType})</span>
                <h3 style={{ margin: 0, color: "var(--navy)" }}>
                  Periksa &amp; Koreksi Hasil Pembacaan Nilai
                </h3>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setPreviewResult(null)}
              >
                Tutup
              </button>
            </div>

            {previewResult.isScannedPdf && (
              <div className="notice notice-danger" style={{ marginBottom: 14 }}>
                <strong>PDF Terdeteksi Sebagai Hasil Scan Gambar</strong>
                <p style={{ margin: "6px 0 8px" }}>{previewResult.errors[0]}</p>
                <p style={{ margin: "0 0 10px", fontSize: 12.5 }}>{previewResult.warnings[0]}</p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setPreviewResult(null);
                      setActiveTab("excel");
                    }}
                  >
                    Beralih ke Template Excel
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setPreviewResult(null);
                      setActiveTab("manual");
                    }}
                  >
                    Isi Manual
                  </button>
                </div>
              </div>
            )}

            {!previewResult.isScannedPdf && previewResult.errors.length > 0 && (
              <div className="notice notice-danger" style={{ marginBottom: 12 }}>
                <strong>Ditemukan Kesalahan:</strong>
                <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                  {previewResult.errors.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </div>
            )}

            {!previewResult.isScannedPdf && previewResult.warnings.length > 0 && (
              <div className="notice notice-gold" style={{ marginBottom: 12 }}>
                <strong>Catatan Pembacaan:</strong>
                <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                  {previewResult.warnings.slice(0, 6).map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {previewResult.matchedRows.length > 0 && (
              <>
                <p style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 10 }}>
                  Terbaca <strong>{previewResult.matchedRows.length}</strong> dari 32 mata kuliah.
                  Anda dapat langsung mengoreksi nilai di tabel pratinjau ini sebelum diterapkan:
                </p>
                <div className="table-wrap" style={{ maxHeight: 330, overflowY: "auto" }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Sem</th>
                        <th>Kode</th>
                        <th>Mata Kuliah</th>
                        <th style={{ width: 130 }}>Nilai Terbaca (Edit)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewResult.matchedRows.map((row: ParsedTranscriptRow) => (
                        <tr key={row.courseCode}>
                          <td className="mono">{row.semester}</td>
                          <td className="mono">{row.courseCode}</td>
                          <td>{row.courseName}</td>
                          <td>
                            <GradeCombobox
                              ariaLabel={`Edit nilai terbaca ${row.courseName}`}
                              value={previewEditableGrades[row.courseCode] ?? row.letterGrade}
                              onChange={(val) =>
                                setPreviewEditableGrades((prev) => ({
                                  ...prev,
                                  [row.courseCode]: val,
                                }))
                              }
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {previewResult.missingCourseCodes.length > 0 && (
                  <p className="mono" style={{ fontSize: 12, color: "var(--gold-deep)", marginTop: 10 }}>
                    Belum terbaca ({previewResult.missingCourseCodes.length} MK):{" "}
                    {previewResult.missingCourseCodes.join(", ")} (dapat dilengkapi di form manual setelah diterapkan).
                  </p>
                )}

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setPreviewResult(null)}>
                    Batal
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={previewResult.errors.length > 0}
                    onClick={applyPreviewToForm}
                  >
                    Terapkan {previewResult.matchedRows.length} Nilai ke Form
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
