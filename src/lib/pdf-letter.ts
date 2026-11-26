import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import { SPECIALIZATION_MAP, type SpecializationCode } from "./curriculum";
import type { SpecializationRecommendation } from "./fuzzy";

export interface LetterPdfInput {
  student: {
    nim: string;
    fullName: string;
    prodi: string;
    className: string | null;
    angkatan: number;
    semester: number;
    preferredCode: SpecializationCode | null;
  };
  recommendations: SpecializationRecommendation[];
  preferenceStatus: "SANGAT_SESUAI" | "EVALUASI_MINAT" | "TANPA_PREFERENSI";
  gapToTop: number | null;
  calculatedAt: Date;
}

function formatScore(val: number): string {
  return val.toFixed(2).replace(".", ",");
}

export function generateRecommendationLetterPdf(input: LetterPdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 46,
      info: {
        Title: `Surat Rekomendasi Peminatan - ${input.student.nim}`,
        Author: "Jurusan Teknik Informatika dan Komputer - FT UNM",
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", (err: Error) => reject(err));

    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const left = doc.page.margins.left;
    const kopTop = doc.page.margins.top;

    // Kop Surat Resmi JTIK FT UNM (Logo UNM Hitam Kiri + Teks Resmi Kanan)
    const logoPath = path.join(process.cwd(), "public", "images", "logo-unm-black.png");
    const hasLogo = fs.existsSync(logoPath);
    if (hasLogo) {
      doc.image(logoPath, left + 2, kopTop, { width: 70 });
    }

    const headerLeft = hasLogo ? left + 78 : left;
    const headerWidth = pageWidth - (headerLeft - left);

    doc.fillColor("#000000").font("Times-Roman").fontSize(10.5);
    doc.text("KEMENTERIAN PENDIDIKAN TINGGI, SAINS, DAN TEKNOLOGI", headerLeft, kopTop, {
      width: headerWidth,
      align: "center",
    });
    doc.fontSize(11.5).text("UNIVERSITAS NEGERI MAKASSAR", headerLeft, doc.y + 1, {
      width: headerWidth,
      align: "center",
    });
    doc.fontSize(11.5).text("FAKULTAS TEKNIK", headerLeft, doc.y + 1, {
      width: headerWidth,
      align: "center",
    });
    doc.font("Times-Bold").fontSize(12).text("JURUSAN TEKNIK INFORMATIKA DAN KOMPUTER", headerLeft, doc.y + 1, {
      width: headerWidth,
      align: "center",
    });
    doc.font("Times-Roman").fontSize(8.5).text(
      "Alamat: JL. Daeng Tata Raya Parangtambung Makassar - 90224",
      headerLeft,
      doc.y + 2,
      { width: headerWidth, align: "center" }
    );
    doc.fontSize(8).text(
      "Telp. 0411-864935, Fax. 0411 - 861507, HP. 0853-1122-4040, Email: jtik@unm.ac.id | Laman tik.ft.unm.ac.id",
      headerLeft,
      doc.y + 1,
      { width: headerWidth, align: "center" }
    );

    const lineY = Math.max(doc.y + 6, kopTop + 76);
    doc.moveTo(left, lineY).lineTo(left + pageWidth, lineY).lineWidth(1.6).strokeColor("#000000").stroke();
    doc.y = lineY + 14;

    // Judul Surat (Tebal + Garis Bawah) & Nomor Surat
    doc
      .fillColor("#000000")
      .font("Times-Bold")
      .fontSize(12.5)
      .text("SURAT REKOMENDASI JALUR PEMINATAN AKADEMIK", left, doc.y, {
        width: pageWidth,
        align: "center",
        underline: true,
      });

    const dateStr = input.calculatedAt.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    doc
      .font("Times-Roman")
      .fontSize(10.5)
      .text(`Nomor: SIPINAT/${input.student.angkatan}/${input.student.nim}`, left, doc.y + 2, {
        width: pageWidth,
        align: "center",
      });

    doc.moveDown(1);

    // Kalimat Pembuka
    doc
      .font("Times-Roman")
      .fontSize(10.5)
      .text(
        "Berdasarkan hasil evaluasi nilai transkrip akademik dan tes kompetensi pada Sistem Rekomendasi Jalur Peminatan (SI-PINAT) Jurusan Teknik Informatika dan Komputer Fakultas Teknik Universitas Negeri Makassar, diterangkan bahwa:",
        left,
        doc.y,
        { width: pageWidth, align: "left" }
      );

    doc.moveDown(0.5);

    const prefName = input.student.preferredCode
      ? SPECIALIZATION_MAP[input.student.preferredCode]?.name ?? "-"
      : "-";
    const prodiLabel = input.student.className
      ? `${input.student.prodi} (${input.student.className})`
      : input.student.prodi;

    const bioRows: Array<{ label: string; val: string; bold?: boolean }> = [
      { label: "Nama", val: input.student.fullName, bold: true },
      { label: "NIM", val: input.student.nim },
      { label: "Program Studi", val: prodiLabel },
      { label: "Peminatan Awal", val: prefName },
      { label: "Keperluan", val: "Konsultasi Pemilihan Jalur Peminatan dengan Dosen PA" },
    ];

    doc.fontSize(10.5).fillColor("#000000");
    for (const row of bioRows) {
      const y = doc.y;
      doc.font("Times-Roman").text(row.label, left + 18, y, { width: 112 });
      doc
        .font(row.bold ? "Times-Bold" : "Times-Roman")
        .text(`: ${row.val}`, left + 132, y, { width: pageWidth - 132 });
      doc.moveDown(0.18);
    }

    doc.moveDown(0.55);

    // Pengantar Tabel
    doc
      .font("Times-Roman")
      .fontSize(10.5)
      .text(
        "Hasil perhitungan kesesuaian menggunakan metode Fuzzy Logic Mamdani berdasarkan capaian mata kuliah Semester 1–4 dan tes kompetensi disajikan pada tabel berikut:",
        left,
        doc.y,
        { width: pageWidth, align: "left" }
      );

    doc.moveDown(0.45);

    // Tabel Resmi Bergaris Hitam (Gaya Surat Akademik JTIK)
    const colWidths = [34, pageWidth - 322, 78, 64, 74, 72];
    const headers = ["No.", "Jalur Peminatan", "Skor Akademik", "Skor Tes", "Kesesuaian", "Peringkat"];
    let tableY = doc.y;

    const rowHeight = 22;
    let cx = left;
    headers.forEach((h, i) => {
      doc.rect(cx, tableY, colWidths[i], rowHeight).lineWidth(0.7).strokeColor("#000000").stroke();
      doc.font("Times-Bold").fontSize(9.5).fillColor("#000000").text(h, cx + 4, tableY + 6, {
        width: colWidths[i] - 8,
        align: i === 1 ? "left" : "center",
      });
      cx += colWidths[i];
    });
    tableY += rowHeight;

    input.recommendations.forEach((rec, idx) => {
      const isWinner = rec.rankPosition === 1;
      const cells = [
        `${idx + 1}.`,
        rec.specializationName,
        formatScore(rec.academicScore),
        formatScore(rec.competencyScore),
        `${formatScore(rec.suitabilityScore)}%`,
        `#${rec.rankPosition}`,
      ];
      let xCell = left;
      cells.forEach((txt, i) => {
        doc.rect(xCell, tableY, colWidths[i], rowHeight).lineWidth(0.7).strokeColor("#000000").stroke();
        doc
          .font(isWinner ? "Times-Bold" : "Times-Roman")
          .fontSize(9.5)
          .fillColor("#000000")
          .text(txt, xCell + 4, tableY + 6, {
            width: colWidths[i] - 8,
            align: i === 1 ? "left" : "center",
          });
        xCell += colWidths[i];
      });
      tableY += rowHeight;
    });

    doc.y = tableY + 10;

    // Ringkasan Rekomendasi & Keterangan
    const topRecs = input.recommendations.filter((r) => r.rankPosition === 1);
    const topNames = topRecs
      .map((r) => `${r.specializationName} (${formatScore(r.suitabilityScore)}%)`)
      .join(", ");
    const statusText =
      input.preferenceStatus === "SANGAT_SESUAI"
        ? "Sesuai rekomendasi — pilihan peminatan awal sejalan dengan hasil tertinggi sistem."
        : input.preferenceStatus === "EVALUASI_MINAT"
          ? `Perlu pertimbangan PA — terdapat selisih ${formatScore(input.gapToTop ?? 0)} poin dari pilihan awal (${prefName}).`
          : "Belum ada pilihan peminatan awal sebagai pembanding.";

    doc.font("Times-Bold").fontSize(10).text("Rekomendasi Utama: ", left, doc.y, { continued: true });
    doc.font("Times-Roman").text(topNames, { width: pageWidth });
    doc.moveDown(0.18);

    doc.font("Times-Bold").fontSize(10).text("Evaluasi Pilihan Awal: ", left, doc.y, { continued: true });
    doc.font("Times-Roman").text(statusText, { width: pageWidth });

    doc.moveDown(0.75);
    doc
      .font("Times-Roman")
      .fontSize(10.5)
      .text(
        "Demikian surat rekomendasi ini diberikan untuk dipergunakan sebagai bahan konsultasi akademik sebagaimana mestinya.",
        left,
        doc.y,
        { width: pageWidth }
      );

    // Tanggal Kanan + Area Tanda Tangan Resmi
    doc.moveDown(1);
    const sigTopY = Math.min(doc.y, doc.page.height - 140);
    const rightColX = left + pageWidth - 220;

    doc.fillColor("#000000").font("Times-Roman").fontSize(10.5);
    doc.text(`Makassar, ${dateStr}`, rightColX, sigTopY, { width: 220 });
    doc.text("Mahasiswa Yang Bersangkutan,", left, sigTopY + 18, { width: 220 });
    doc.text("Dosen Penasehat Akademik (PA),", rightColX, sigTopY + 18, { width: 220 });

    doc.font("Times-Bold").text(input.student.fullName, left, sigTopY + 72, { width: 220 });
    doc.font("Times-Roman").text(`NIM. ${input.student.nim}`, left, sigTopY + 86, { width: 220 });

    doc.text("_____________________________", rightColX, sigTopY + 72, { width: 220 });
    doc.text("NIP.", rightColX, sigTopY + 86, { width: 220 });

    doc.end();
  });
}
