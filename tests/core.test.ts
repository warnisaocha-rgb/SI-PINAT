import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import {
  COURSES,
  normalizeLetterGrade,
  UNM_GRADE_CONVERSIONS,
} from "../src/lib/curriculum";
import {
  computeAcademicScoresByTrack,
  computeFullRecommendations,
  evaluateMamdani,
  membershipDegree,
  PROPOSAL_FUZZY_SETS,
} from "../src/lib/fuzzy";
import {
  generateRandomizedTestPacket,
  pickNextUnansweredQuestionIndex,
  QUESTION_BANK,
} from "../src/lib/questions";
import {
  buildTranscriptTemplateCsv,
  buildTranscriptTemplateXlsx,
  parsePdfTranscript,
  parseSpreadsheetTranscript,
} from "../src/lib/transcript-parser";
import { generateRecommendationLetterPdf } from "../src/lib/pdf-letter";

function createTestPdfBuffer(lines: string[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    for (const line of lines) {
      doc.text(line);
    }
    doc.end();
  });
}

describe("Kurikulum & Konversi Nilai UNM 2025", () => {
  it("memuat tepat 32 mata kuliah dan 90 SKS", () => {
    expect(COURSES).toHaveLength(32);
    const totalSks = COURSES.reduce((acc, c) => acc + c.credits, 0);
    expect(totalSks).toBe(90);
  });

  it("mengonversi 12 tingkat nilai huruf sesuai Peraturan Rektor UNM No. 2/2025", () => {
    expect(UNM_GRADE_CONVERSIONS).toHaveLength(12);
    expect(normalizeLetterGrade("A")).toMatchObject({ points: 4.0, normalized: 100, passing: true });
    expect(normalizeLetterGrade("B+")).toMatchObject({ points: 3.25, normalized: 81.25, passing: true });
    expect(normalizeLetterGrade("C+")).toMatchObject({ points: 2.25, normalized: 56.25, passing: true });
    expect(normalizeLetterGrade("C-")).toMatchObject({ points: 1.75, normalized: 43.75, passing: false });
    expect(normalizeLetterGrade("D-")).toMatchObject({ points: 0.75, normalized: 18.75, passing: false });
    expect(normalizeLetterGrade("E")).toMatchObject({ points: 0, normalized: 0, passing: false });
    expect(normalizeLetterGrade("Z")).toBeNull();
  });
});

describe("Mesin Inferensi Fuzzy Logic Mamdani (Profil 20-50-80 + Tie-Breaker)", () => {
  it("menghitung derajat keanggotaan sesuai batas himpunan fuzzy", () => {
    expect(membershipDegree(20, PROPOSAL_FUZZY_SETS.LOW)).toBe(1);
    expect(membershipDegree(30, PROPOSAL_FUZZY_SETS.LOW)).toBe(0.5);
    expect(membershipDegree(30, PROPOSAL_FUZZY_SETS.MEDIUM)).toBeCloseTo(1 / 3, 4);
    expect(membershipDegree(50, PROPOSAL_FUZZY_SETS.MEDIUM)).toBe(1);
    expect(membershipDegree(70, PROPOSAL_FUZZY_SETS.HIGH)).toBe(0.5);
    expect(membershipDegree(90, PROPOSAL_FUZZY_SETS.HIGH)).toBe(1);
  });

  it("menghasilkan centroid konsisten pada kondisi batas dan irisan", () => {
    const low = evaluateMamdani(10, 10);
    const mid = evaluateMamdani(50, 50);
    const high = evaluateMamdani(95, 95);
    const overlap = evaluateMamdani(83.62, 30);

    expect(low.suitabilityScore).toBeLessThan(20);
    expect(mid.suitabilityScore).toBeCloseTo(50, 1);
    expect(high.suitabilityScore).toBeGreaterThan(80);
    expect(overlap.suitabilityScore).toBeCloseTo(60.09, 1);
    expect(overlap.ruleActivations.filter((r) => r.alpha > 0).length).toBeGreaterThan(1);
  });

  it("memecah seri nilai Z* menggunakan skor tes lalu skor akademik", () => {
    const grades: Record<string, number> = {};
    for (const c of COURSES) grades[c.code] = 100;

    const out = computeFullRecommendations(
      grades,
      { "ES-01": 10, "SC-02": 0, "JDF-03": 30 },
      "ES-01"
    );
    expect(out.recommendations.map((r) => [r.specializationCode, r.suitabilityScore, r.rankPosition])).toEqual([
      ["JDF-03", 60.09, 1],
      ["ES-01", 50, 2],
      ["SC-02", 50, 3],
    ]);
    expect(out.hasTie).toBe(false);
  });

  it("memilih Embedded System bila nilai elektronika/mikroprosesor & tes ES unggul", () => {
    const grades: Record<string, number> = {};
    for (const c of COURSES) {
      if (c.weights["ES-01"] >= 0.9) grades[c.code] = 100;
      else if (c.weights["SC-02"] >= 0.9) grades[c.code] = 50;
      else grades[c.code] = 75;
    }

    const acad = computeAcademicScoresByTrack(grades);
    expect(acad["ES-01"]).toBeGreaterThan(acad["SC-02"]);

    const out = computeFullRecommendations(
      grades,
      { "ES-01": 90, "SC-02": 40, "JDF-03": 50 },
      "SC-02"
    );
    expect(out.recommendations[0].specializationCode).toBe("ES-01");
    expect(out.preferenceStatus).toBe("EVALUASI_MINAT");
    expect(out.gapToTop).toBeGreaterThan(0);
  });
});

describe("Pengacakan Soal & Opsi per Akun", () => {
  it("menghasilkan 30 soal unik dengan urutan soal dan opsi teracak", () => {
    expect(QUESTION_BANK).toHaveLength(30);
    const p1 = generateRandomizedTestPacket();
    const p2 = generateRandomizedTestPacket();

    expect(p1).toHaveLength(30);
    expect(new Set(p1.map((i) => i.questionCode)).size).toBe(30);
    expect([...p1[0].optionOrder].sort()).toEqual([0, 1, 2, 3]);

    // Sangat kecil kemungkinannya dua pengacakan 30 item identik
    const sameOrder = p1.every((item, idx) => item.questionCode === p2[idx].questionCode);
    expect(sameOrder).toBe(false);
  });
});

describe("Parser Transkrip Excel, CSV, PDF & Surat Rekomendasi PDF", () => {
  it("membuat dan mem-parsing template Excel dan CSV", async () => {
    const xlsxBuf = await buildTranscriptTemplateXlsx();
    expect(xlsxBuf.byteLength).toBeGreaterThan(1000);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(xlsxBuf as unknown as ArrayBuffer);
    expect(wb.worksheets.map((s) => s.name)).toEqual(["Transkrip Nilai"]);

    const csvBuf = buildTranscriptTemplateCsv();
    const csvWithGrades = csvBuf
      .toString("utf8")
      .split(/\r?\n/)
      .map((line, i) => (i === 0 ? line : line.endsWith(",") ? line + "A" : line))
      .join("\r\n");

    const parsed = await parseSpreadsheetTranscript(Buffer.from(csvWithGrades, "utf8"), "uji.csv");
    expect(parsed.ok).toBe(true);
    expect(parsed.matchedRows).toHaveLength(32);
    expect(parsed.missingCourseCodes).toHaveLength(0);
  });

  it("mendeteksi PDF tanpa lapisan teks sebagai hasil scan dan mem-parsing PDF digital", async () => {
    const emptyPdf = await createTestPdfBuffer([""]);
    const scannedResult = await parsePdfTranscript(emptyPdf);
    expect(scannedResult.ok).toBe(false);
    expect(scannedResult.isScannedPdf).toBe(true);

    const digitalPdf = await createTestPdfBuffer([
      "UNIVERSITAS NEGERI MAKASSAR - TRANSKRIP NILAI TEKNIK KOMPUTER",
      "1  21B10C101  Rangkaian Elektronika  3  A  12.00",
      "2  21B01C102  Algoritme & Pemrograman Dasar  3  B+  9.75",
      "3  21B01C408  Logika Fuzzy  3  A-  11.25",
    ]);
    const digitalResult = await parsePdfTranscript(digitalPdf);
    expect(digitalResult.ok).toBe(true);
    expect(digitalResult.isScannedPdf).toBe(false);
    expect(digitalResult.matchedRows.map((r) => [r.courseCode, r.letterGrade])).toEqual([
      ["21B01C102", "B+"],
      ["21B10C101", "A"],
      ["21B01C408", "A-"],
    ]);
  });

  it("menghasilkan PDF Surat Rekomendasi PA yang valid", async () => {
    const grades: Record<string, number> = {};
    for (const c of COURSES) grades[c.code] = 81.25;
    const computed = computeFullRecommendations(
      grades,
      { "ES-01": 80, "SC-02": 90, "JDF-03": 70 },
      "SC-02"
    );

    const pdf = await generateRecommendationLetterPdf({
      student: {
        nim: "250210500014",
        fullName: "Asyifa Nur Cahya Kamila",
        prodi: "Teknik Komputer",
        className: "TEKOM A",
        angkatan: 2025,
        semester: 4,
        preferredCode: "SC-02",
      },
      recommendations: computed.recommendations,
      preferenceStatus: computed.preferenceStatus,
      gapToTop: computed.gapToTop,
      calculatedAt: new Date(),
    });
    expect(pdf.subarray(0, 4).toString("ascii")).toBe("%PDF");
  });

  it("beralih ke soal berikutnya yang kosong dan melompat ke soal kosong paling atas bila soal bawah sudah terisi", () => {
    const mockItems = (filledIndices: number[]) =>
      Array.from({ length: 6 }, (_, idx) => ({
        selectedDisplayIndex: filledIndices.includes(idx) ? 0 : null,
      }));

    // Menjawab indeks 0 -> berlanjut ke indeks 1
    expect(pickNextUnansweredQuestionIndex(mockItems([0]), 0)).toBe(1);

    // Indeks 4 & 5 (bawah) sudah terisi, baru menjawab indeks 3, tapi indeks 1 & 2 masih kosong -> lompat ke 1 (dari atas)
    expect(pickNextUnansweredQuestionIndex(mockItems([0, 3, 4, 5]), 3)).toBe(1);

    // Indeks 3 & 4 terisi, menjawab indeks 2, indeks 5 kosong -> tetap lanjut ke 5
    expect(pickNextUnansweredQuestionIndex(mockItems([0, 2, 3, 4]), 2)).toBe(5);

    // Semua terisi -> -1
    expect(pickNextUnansweredQuestionIndex(mockItems([0, 1, 2, 3, 4, 5]), 5)).toBe(-1);
  });
});
