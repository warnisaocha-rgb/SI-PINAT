"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, HelpCircle, Lock, LogOut, Settings, User } from "lucide-react";
import { SPECIALIZATIONS, type SpecializationCode } from "@/lib/curriculum";
import type { StudentDashboardPayload } from "@/lib/types";
import { CompetencyTestView } from "./CompetencyTestView";
import { OnboardingTour } from "./OnboardingTour";
import { ResultsDashboard } from "./ResultsDashboard";
import { TranscriptManager } from "./TranscriptManager";

export function WorkspaceApp({ initialData }: { initialData: StudentDashboardPayload }) {
  const router = useRouter();
  const [data, setData] = useState<StudentDashboardPayload>(initialData);
  const [preferredCode, setPreferredCode] = useState<SpecializationCode | null>(
    initialData.student.preferredSpecializationCode
  );
  const [tourOpen, setTourOpen] = useState<boolean>(!initialData.student.hasSeenOnboarding);
  const [savingPref, setSavingPref] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pendingStepScrollRef = useRef<"test" | "results" | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const refreshData = useCallback(async () => {
    const res = await fetch("/api/me", { cache: "no-store" });
    if (res.status === 401 || res.status === 403) {
      router.push("/login");
      return;
    }
    const json = await res.json();
    if (json.ok && json.data) {
      setData(json.data);
      setPreferredCode(json.data.student.preferredSpecializationCode);
    }
  }, [router]);

  useEffect(() => {
    setPreferredCode(data.student.preferredSpecializationCode);
  }, [data.student.preferredSpecializationCode]);

  useEffect(() => {
    if (!menuOpen) return;
    function handleMouseDown(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  async function finishTour() {
    setTourOpen(false);
    if (!data.student.hasSeenOnboarding) {
      await fetch("/api/onboarding/complete", { method: "POST" });
      setData((prev) => ({
        ...prev,
        student: { ...prev.student, hasSeenOnboarding: true },
      }));
    }
  }

  async function selectPreference(code: SpecializationCode) {
    setPreferredCode(code);
    setSavingPref(true);
    try {
      await fetch("/api/preference", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferredCode: code }),
      });
      await refreshData();
    } finally {
      setSavingPref(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const { student } = data;
  const isCompleted = student.workflowStatus === "COMPLETED";
  const hasGrades = data.grades.length === 32;

  useEffect(() => {
    const target = pendingStepScrollRef.current;
    if (!target) return;
    if (target === "results" && isCompleted) {
      pendingStepScrollRef.current = null;
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (target === "test" && hasGrades && preferredCode && !student.testLocked) {
      pendingStepScrollRef.current = null;
      requestAnimationFrame(() => {
        const el = document.querySelector('[data-tour="tour-step-test"]');
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, [isCompleted, hasGrades, preferredCode, student.testLocked]);

  const step1Done = Boolean(preferredCode);
  const step2Done = hasGrades;
  const step3Done = student.testLocked;
  const step4Done = isCompleted;

  const steps = [
    {
      num: "1",
      title: "Peminatan Awal",
      subtitle: "Pembanding hasil",
      done: step1Done,
      active: !step1Done,
      locked: false,
    },
    {
      num: "2",
      title: "Transkrip Sem 1–4",
      subtitle: "Excel / PDF / Manual",
      done: step2Done,
      active: step1Done && !step2Done,
      locked: false,
    },
    {
      num: "3",
      title: "Tes Kompetensi",
      subtitle: step3Done ? "Skor Terkunci" : "30 Soal",
      done: step3Done,
      active: step1Done && step2Done && !step3Done,
      locked: step3Done,
    },
    {
      num: "4",
      title: "Hasil & Surat PA",
      subtitle: "Fuzzy Mamdani",
      done: step4Done,
      active: step1Done && step2Done && step3Done && !step4Done,
      locked: false,
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const activeStep = steps.find((s) => s.active);
  const progressLabel = isCompleted
    ? "4 / 4 Tahap Selesai"
    : activeStep
      ? `Tahap ${activeStep.num} dari 4: ${activeStep.title}`
      : `${completedCount} / 4 Selesai`;

  return (
    <div>
      {/* Header Navy + Garis Bawah Gold */}
      <header className="topbar no-print">
        <div className="topbar-inner">
          <div className="brand">
            <img
              src="/images/logo-unm-white.png"
              alt="Logo UNM"
              width={38}
              height={38}
              style={{ objectFit: "contain", flexShrink: 0 }}
            />
            <span
              aria-hidden="true"
              style={{
                width: 2,
                height: 30,
                background: "var(--gold)",
                borderRadius: 999,
                flexShrink: 0,
              }}
            />
            <div className="brand-text">
              <strong>SI-PINAT - Teknik Komputer UNM</strong>
              <small>Sistem Rekomendasi Jalur Peminatan Mahasiswa</small>
            </div>
          </div>

          <div className="topbar-menu" ref={menuRef}>
            <button
              type="button"
              className={`topbar-menu-trigger ${menuOpen ? "is-open" : ""}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Pengaturan dan menu akun"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <Settings size={16} />
              <span className="topbar-menu-label">Pengaturan</span>
              <ChevronDown
                size={14}
                style={{
                  transition: "transform 0.15s ease",
                  transform: menuOpen ? "rotate(180deg)" : "rotate(0deg)",
                  opacity: 0.85,
                }}
              />
            </button>

            {menuOpen && (
              <div className="topbar-dropdown" role="menu" aria-label="Menu pengaturan akun">
                <div className="topbar-dropdown-profile">
                  <div className="topbar-dropdown-nim-row">
                    <span className="topbar-dropdown-nim mono">
                      <User size={13} />
                      {student.nim}
                    </span>
                    <span className="topbar-dropdown-sem mono">Sem {student.semester}</span>
                  </div>
                  <div className="topbar-dropdown-name">{student.fullName}</div>
                  <div className="topbar-dropdown-meta">
                    {student.prodi}
                    {student.className ? ` • ${student.className}` : ""}
                  </div>
                </div>

                <div className="topbar-dropdown-divider" />

                <button
                  type="button"
                  role="menuitem"
                  className="topbar-dropdown-item"
                  onClick={() => {
                    setMenuOpen(false);
                    setTourOpen(true);
                  }}
                >
                  <HelpCircle size={15} />
                  <span>Panduan</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="topbar-dropdown-item is-danger"
                  onClick={() => {
                    setMenuOpen(false);
                    void handleLogout();
                  }}
                >
                  <LogOut size={15} />
                  <span>Keluar</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="container" style={{ paddingTop: 24, paddingBottom: 48 }}>
        {/* Indikator Progres Alur Pengerjaan (Timeline Terhubung, Non-Tombol) */}
        <section className="process-tracker no-print" aria-label="Progres proses asesmen">
          <div className="process-tracker-head">
            <span className="eyebrow" style={{ marginBottom: 0 }}>
              ALUR PROSES REKOMENDASI
            </span>
            <span className="mono" style={{ fontSize: 12, fontWeight: 600, color: "var(--navy)" }}>
              {progressLabel}
            </span>
          </div>

          <ol className="process-timeline">
            {steps.map((step, idx) => {
              const stateClass = step.done ? "is-done" : step.active ? "is-active" : "is-upcoming";
              const connectorDone = step.done;
              return (
                <li key={step.num} className={`process-step ${stateClass}`}>
                  {idx > 0 && (
                    <span
                      className={`process-line process-line-left ${steps[idx - 1].done ? "filled" : ""}`}
                      aria-hidden="true"
                    />
                  )}
                  {idx < steps.length - 1 && (
                    <span
                      className={`process-line process-line-right ${connectorDone ? "filled" : ""}`}
                      aria-hidden="true"
                    />
                  )}

                  <div className="process-node" aria-hidden="true">
                    {step.locked ? (
                      <Lock size={14} />
                    ) : step.done ? (
                      <Check size={15} />
                    ) : (
                      <span>{step.num}</span>
                    )}
                  </div>

                  <div className="process-labels">
                    <div className="process-title">{step.title}</div>
                    <div className="process-sub">
                      {step.active ? "Sedang berlangsung" : step.done ? "Selesai" : step.subtitle}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Jika sudah selesai -> tampilkan Dasbor Hasil & Aksi Terbatas */}
        {isCompleted ? (
          <ResultsDashboard data={data} onRefresh={refreshData} />
        ) : (
          <div style={{ display: "grid", gap: 20 }}>
            {/* Info bila pengguna baru saja menghapus riwayat nilai dan skor tes sudah terkunci */}
            {student.testLocked && (
              <div className="notice notice-gold">
                <strong>Skor Tes Kompetensi Anda Sudah Terkunci Permanen.</strong> Setelah Anda memilih peminatan awal dan menyimpan 32 nilai transkrip, sistem akan langsung menghitung ulang hasil rekomendasi tanpa mengulang tes.
              </div>
            )}

            {/* Tahap 1: Pilihan Peminatan Awal */}
            <section className="card card-accent-top" data-tour="tour-step-preference">
              <div className="section-header" style={{ marginBottom: 14 }}>
                <div>
                  <span className="eyebrow">Tahap 1: Peminatan Awal</span>
                  <h2 style={{ margin: "0 0 4px", fontSize: 19, color: "var(--navy)" }}>
                    Pilih Peminatan Awal Anda
                  </h2>
                  <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                    Pilihan ini dicatat sebagai pembanding terhadap hasil Fuzzy Logic Mamdani dan tidak mengubah bobot penilaian.
                  </p>
                </div>
                {savingPref && <span className="badge">Menyimpan…</span>}
              </div>

              <div className="spec-list" role="radiogroup" aria-label="Pilih Peminatan Awal">
                {SPECIALIZATIONS.map((spec) => {
                  const selected = preferredCode === spec.code;
                  return (
                    <button
                      key={spec.code}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`spec-option ${selected ? "is-selected" : ""}`}
                      onClick={() => void selectPreference(spec.code)}
                    >
                      <span className="spec-check" aria-hidden="true">
                        {selected && <Check size={13} strokeWidth={2.75} />}
                      </span>
                      <div className="spec-body">
                        <div className="spec-header">
                          <span className="spec-title">{spec.name}</span>
                        </div>
                        <p className="spec-desc">{spec.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Tahap 2: Transkrip Nilai */}
            <TranscriptManager
              initialGrades={data.grades}
              preferredCode={preferredCode}
              isEditAfterComplete={false}
              onSaved={async (recalculated) => {
                pendingStepScrollRef.current = recalculated ? "results" : "test";
                await refreshData();
              }}
            />

            {/* Tahap 3: Tes Kompetensi (aktif setelah 32 MK lengkap & belum terkunci) */}
            {!student.testLocked && (
              hasGrades && preferredCode ? (
                <CompetencyTestView
                  onCompleted={async () => {
                    pendingStepScrollRef.current = "results";
                    await refreshData();
                  }}
                />
              ) : (
                <section className="card" data-tour="tour-step-test" style={{ opacity: 0.78 }}>
                  <span className="eyebrow">TAHAP 3: TES KOMPETENSI</span>
                  <h3 style={{ margin: "0 0 6px", color: "var(--navy)" }}>
                    Tes Kompetensi Belum Terbuka
                  </h3>
                  <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                    Lengkapi pilihan peminatan awal dan simpan semua 32 nilai mata kuliah Semester 1–4 terlebih dahulu untuk membuka tes kompetensi.
                  </p>
                </section>
              )
            )}

            {/* Placeholder Tour Step 4 */}
            <section className="card" data-tour="tour-step-result" style={{ background: "var(--surface-alt)" }}>
              <span className="eyebrow">TAHAP 4: HASIL &amp; SURAT REKOMENDASI PA</span>
              <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                Setelah tes selesai, halaman hasil rekomendasi Fuzzy Mamdani beserta tombol cetak Surat Rekomendasi PA (.PDF) dan fitur Edit Nilai akan tampil di sini.
              </p>
            </section>
          </div>
        )}
      </main>

      <OnboardingTour open={tourOpen} onFinish={() => void finishTour()} />
    </div>
  );
}
