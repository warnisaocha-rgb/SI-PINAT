"use client";

import { SPECIALIZATION_MAP } from "@/lib/curriculum";
import type { StudentDashboardPayload } from "@/lib/types";

interface Props {
  data: StudentDashboardPayload;
}

export function PrintableLetter({ data }: Props) {
  const { student, recommendations, preferenceComparison } = data;
  if (recommendations.length === 0) return null;

  const prefName = student.preferredSpecializationCode
    ? SPECIALIZATION_MAP[student.preferredSpecializationCode]?.name ?? "-"
    : "-";
  const dateText = (student.lastCalculatedAt ? new Date(student.lastCalculatedAt) : new Date()).toLocaleDateString(
    "id-ID",
    { day: "numeric", month: "long", year: "numeric" }
  );
  const topRecs = recommendations.filter((r) => r.rankPosition === 1);
  const prodiLabel = student.className ? `${student.prodi} (${student.className})` : student.prodi;

  return (
    <div
      className="print-only-letter"
      style={{
        fontFamily: '"Times New Roman", Times, serif',
        color: "#000000",
        lineHeight: 1.45,
      }}
    >
      {/* Kop Surat Resmi UNM / JTIK */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          borderBottom: "2.5px solid #000000",
          paddingBottom: 10,
          marginBottom: 16,
        }}
      >
        <img
          src="/images/logo-unm-black.png"
          alt="Logo Universitas Negeri Makassar"
          width={76}
          height={76}
          style={{ objectFit: "contain", flexShrink: 0 }}
        />
        <div style={{ flex: 1, textAlign: "center" }}>
          <div style={{ fontSize: 12, fontWeight: 400, letterSpacing: "0.01em" }}>
            KEMENTERIAN PENDIDIKAN TINGGI, SAINS, DAN TEKNOLOGI
          </div>
          <div style={{ fontSize: 13, fontWeight: 400 }}>
            UNIVERSITAS NEGERI MAKASSAR
          </div>
          <div style={{ fontSize: 13, fontWeight: 400 }}>
            FAKULTAS TEKNIK
          </div>
          <div style={{ fontSize: 13.5, fontWeight: 700 }}>
            JURUSAN TEKNIK INFORMATIKA DAN KOMPUTER
          </div>
          <div style={{ fontSize: 9.5, marginTop: 2 }}>
            Alamat: JL. Daeng Tata Raya Parangtambung Makassar - 90224
          </div>
          <div style={{ fontSize: 9 }}>
            Telp. 0411-864935, Fax. 0411 - 861507, HP. 0853-1122-4040, Email: jtik@unm.ac.id | Laman tik.ft.unm.ac.id
          </div>
        </div>
      </div>

      {/* Judul & Nomor Surat */}
      <div style={{ textAlign: "center", marginBottom: 16 }}>
        <div style={{ fontSize: 13.5, fontWeight: 700, textDecoration: "underline" }}>
          SURAT REKOMENDASI JALUR PEMINATAN AKADEMIK
        </div>
        <div style={{ fontSize: 11, marginTop: 3 }}>
          Nomor: SIPINAT/{student.angkatan}/{student.nim}
        </div>
      </div>

      <p style={{ margin: "0 0 10px", fontSize: 11.5 }}>
        Berdasarkan hasil evaluasi nilai transkrip akademik dan tes kompetensi pada Sistem Rekomendasi Jalur Peminatan (SI-PINAT) Jurusan Teknik Informatika dan Komputer Fakultas Teknik Universitas Negeri Makassar, diterangkan bahwa:
      </p>

      <table style={{ width: "100%", fontSize: 11.5, marginBottom: 12, borderCollapse: "collapse" }}>
        <tbody>
          <tr>
            <td style={{ width: 155, padding: "2px 0 2px 18px" }}>Nama</td>
            <td style={{ fontWeight: 700 }}>: {student.fullName}</td>
          </tr>
          <tr>
            <td style={{ padding: "2px 0 2px 18px" }}>NIM</td>
            <td>: {student.nim}</td>
          </tr>
          <tr>
            <td style={{ padding: "2px 0 2px 18px" }}>Program Studi</td>
            <td>: {prodiLabel}</td>
          </tr>
          <tr>
            <td style={{ padding: "2px 0 2px 18px" }}>Peminatan Awal</td>
            <td>: {prefName}</td>
          </tr>
          <tr>
            <td style={{ padding: "2px 0 2px 18px" }}>Keperluan</td>
            <td>: Konsultasi Pemilihan Jalur Peminatan dengan Dosen PA</td>
          </tr>
        </tbody>
      </table>

      <p style={{ margin: "0 0 10px", fontSize: 11.5 }}>
        Hasil perhitungan kesesuaian menggunakan metode Fuzzy Logic Mamdani berdasarkan capaian mata kuliah Semester 1–4 dan tes kompetensi disajikan pada tabel berikut:
      </p>

      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11, marginBottom: 14 }}>
        <thead>
          <tr>
            <th style={{ padding: "6px 8px", border: "1px solid #000", width: 42, textAlign: "center" }}>No.</th>
            <th style={{ padding: "6px 8px", border: "1px solid #000", textAlign: "left" }}>Jalur Peminatan</th>
            <th style={{ padding: "6px 8px", border: "1px solid #000", textAlign: "center" }}>Skor Akademik</th>
            <th style={{ padding: "6px 8px", border: "1px solid #000", textAlign: "center" }}>Skor Tes</th>
            <th style={{ padding: "6px 8px", border: "1px solid #000", textAlign: "center" }}>Kesesuaian</th>
            <th style={{ padding: "6px 8px", border: "1px solid #000", textAlign: "center" }}>Peringkat</th>
          </tr>
        </thead>
        <tbody>
          {recommendations.map((rec, idx) => (
            <tr
              key={rec.specializationCode}
              style={rec.rankPosition === 1 ? { fontWeight: 700 } : undefined}
            >
              <td style={{ padding: "6px 8px", border: "1px solid #000", textAlign: "center" }}>{idx + 1}.</td>
              <td style={{ padding: "6px 8px", border: "1px solid #000" }}>{rec.specializationName}</td>
              <td style={{ padding: "6px 8px", border: "1px solid #000", textAlign: "center" }}>{rec.academicScore.toFixed(2)}</td>
              <td style={{ padding: "6px 8px", border: "1px solid #000", textAlign: "center" }}>{rec.competencyScore.toFixed(2)}</td>
              <td style={{ padding: "6px 8px", border: "1px solid #000", textAlign: "center" }}>{rec.suitabilityScore.toFixed(2)}%</td>
              <td style={{ padding: "6px 8px", border: "1px solid #000", textAlign: "center" }}>#{rec.rankPosition}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ fontSize: 11, marginBottom: 14 }}>
        <div style={{ marginBottom: 4 }}>
          <strong>Rekomendasi Utama:</strong>{" "}
          {topRecs.map((r) => `${r.specializationName} (${r.suitabilityScore.toFixed(2)}%)`).join(", ")}
        </div>
        {preferenceComparison && (
          <div>
            <strong>Evaluasi Pilihan Awal:</strong>{" "}
            {preferenceComparison.status === "SANGAT_SESUAI"
              ? "Sesuai rekomendasi — pilihan peminatan awal sejalan dengan hasil tertinggi sistem."
              : `Perlu pertimbangan PA — selisih ${preferenceComparison.gapToTop.toFixed(2)} poin dari pilihan awal (${preferenceComparison.preferredName}).`}
          </div>
        )}
      </div>

      <p style={{ margin: "0 0 22px", fontSize: 11.5 }}>
        Demikian surat rekomendasi ini diberikan untuk dipergunakan sebagai bahan konsultasi akademik sebagaimana mestinya.
      </p>

      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}>
        <div style={{ paddingTop: 18 }}>
          <div>Mahasiswa Yang Bersangkutan,</div>
          <div style={{ marginTop: 56, fontWeight: 700 }}>{student.fullName}</div>
          <div>NIM. {student.nim}</div>
        </div>
        <div style={{ width: 240 }}>
          <div>Makassar, {dateText}</div>
          <div style={{ marginTop: 2 }}>Dosen Penasehat Akademik (PA),</div>
          <div style={{ marginTop: 56 }}>_______________________________</div>
          <div>NIP.</div>
        </div>
      </div>
    </div>
  );
}
