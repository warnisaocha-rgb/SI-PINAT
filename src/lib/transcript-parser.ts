import ExcelJS from "exceljs";
import { extractText } from "unpdf";
import {
  COURSE_BY_CODE,
  COURSES,
  normalizeCourseNameText,
  normalizeLetterGrade,
} from "./curriculum";

export interface ParsedTranscriptRow {
  rowNumber: number;
  semester: number;
  courseCode: string;
  courseName: string;
  credits: number;
  letterGrade: string;
  gradePoints: number;
  normalizedScore: number;
  matchedBy: "CODE" | "NAME";
}

export interface TranscriptParseResult {
  ok: boolean;
  isScannedPdf: boolean;
  sourceType: "EXCEL" | "CSV" | "PDF";
  matchedRows: ParsedTranscriptRow[];
  missingCourseCodes: string[];
  errors: string[];
  warnings: string[];
  rawTextPreview?: string;
}

function safeSpreadsheetText(value: unknown): string {
  const s = String(value ?? "").trim();
  if (/^[=+\-@]/.test(s)) return "'" + s;
  return s;
}

export async function buildTranscriptTemplateXlsx(): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "SI-PINAT TEKOM UNM";

  const sheet = wb.addWorksheet("Transkrip Nilai");
  sheet.views = [{ state: "frozen", ySplit: 1 }];

  const headers = ["Semester", "Kode MK", "Nama Mata Kuliah", "SKS", "Nilai Huruf"];
  const headerRow = sheet.addRow(headers);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF011E60" } };
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, name: "Calibri", size: 11 };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = {
      top: { style: "thin", color: { argb: "FFCBD5E1" } },
      bottom: { style: "medium", color: { argb: "FFF7B700" } },
      left: { style: "thin", color: { argb: "FFCBD5E1" } },
      right: { style: "thin", color: { argb: "FFCBD5E1" } },
    };
  });

  const validGradesFormula = '"A,A-,B+,B,B-,C+,C,C-,D+,D,D-,E"';

  COURSES.forEach((course, idx) => {
    const row = sheet.addRow([
      course.semester,
      safeSpreadsheetText(course.code),
      safeSpreadsheetText(course.name),
      course.credits,
      "",
    ]);
    row.height = 20;
    row.eachCell((cell, colNumber) => {
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: idx % 2 === 0 ? "FFFFFFFF" : "FFF2F1EF" },
      };
      cell.font = { name: "Calibri", size: 10.5, color: { argb: "FF0F172A" } };
      cell.alignment = {
        vertical: "middle",
        horizontal: colNumber === 3 ? "left" : "center",
      };
      cell.border = {
        top: { style: "thin", color: { argb: "FFE2E8F0" } },
        bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } },
      };
    });

    const gradeCell = row.getCell(5);
    gradeCell.dataValidation = {
      type: "list",
      allowBlank: false,
      formulae: [validGradesFormula],
      showErrorMessage: true,
      errorTitle: "Nilai Tidak Valid",
      error: "Pilih nilai huruf resmi UNM: A, A-, B+, B, B-, C+, C, C-, D+, D, D-, atau E.",
    };
  });

  sheet.getColumn(1).width = 12;
  sheet.getColumn(2).width = 16;
  sheet.getColumn(3).width = 40;
  sheet.getColumn(4).width = 10;
  sheet.getColumn(5).width = 15;

  const arrayBuffer = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export function buildTranscriptTemplateCsv(): Buffer {
  const lines = ["semester,kode_mk,nama_mk,sks,nilai_huruf"];
  for (const c of COURSES) {
    const escapedName = c.name.includes(",") ? `"${c.name}"` : c.name;
    lines.push(`${c.semester},${c.code},${escapedName},${c.credits},`);
  }
  return Buffer.from("\ufeff" + lines.join("\r\n"), "utf8");
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function detectColumnIndices(headers: string[]) {
  const norm = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""));
  const findCol = (candidates: string[]) => norm.findIndex((h) => candidates.includes(h));
  return {
    codeIdx: findCol(["kode_mk", "kode", "code", "kd_mk"]),
    nameIdx: findCol(["nama_mk", "nama_mata_kuliah", "mata_kuliah", "nama", "name"]),
    gradeIdx: findCol(["nilai_huruf", "nilai", "huruf", "hm", "grade"]),
    semIdx: findCol(["semester", "sem", "smt"]),
  };
}

function resolveCourse(rawCode: string, rawName: string) {
  const cleanCode = rawCode.trim().replace(/^'/, "").toUpperCase();
  if (cleanCode && COURSE_BY_CODE.has(cleanCode)) {
    return { course: COURSE_BY_CODE.get(cleanCode)!, matchedBy: "CODE" as const };
  }
  const normName = normalizeCourseNameText(rawName.replace(/^'/, ""));
  if (normName) {
    const byExactName = COURSES.find((c) => normalizeCourseNameText(c.name) === normName);
    if (byExactName) return { course: byExactName, matchedBy: "NAME" as const };
    const byContains = COURSES.find(
      (c) =>
        normName.length >= 5 &&
        (normalizeCourseNameText(c.name).includes(normName) ||
          normName.includes(normalizeCourseNameText(c.name)))
    );
    if (byContains) return { course: byContains, matchedBy: "NAME" as const };
  }
  return null;
}

export async function parseSpreadsheetTranscript(
  buffer: Buffer,
  filename: string
): Promise<TranscriptParseResult> {
  const lower = filename.toLowerCase();
  const isCsv = lower.endsWith(".csv");
  const errors: string[] = [];
  const warnings: string[] = [];
  let rawRows: Array<{ rowNumber: number; cells: string[] }> = [];

  if (isCsv) {
    const text = buffer.toString("utf8").replace(/^\uFEFF/, "");
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      return {
        ok: false,
        isScannedPdf: false,
        sourceType: "CSV",
        matchedRows: [],
        missingCourseCodes: COURSES.map((c) => c.code),
        errors: ["Berkas CSV kosong atau hanya berisi baris header."],
        warnings: [],
      };
    }
    const delimiter = lines[0].includes(";") && !lines[0].includes(",") ? ";" : ",";
    rawRows = lines.map((line, i) => ({
      rowNumber: i + 1,
      cells: splitCsvLine(line, delimiter),
    }));
  } else {
    try {
      const wb = new ExcelJS.Workbook();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await wb.xlsx.load(buffer as any);
      const sheet = wb.worksheets[0];
      if (!sheet) {
        return {
          ok: false,
          isScannedPdf: false,
          sourceType: "EXCEL",
          matchedRows: [],
          missingCourseCodes: COURSES.map((c) => c.code),
          errors: ["Workbook Excel tidak memiliki worksheet."],
          warnings: [],
        };
      }
      sheet.eachRow((row, rowNumber) => {
        const vals: string[] = [];
        for (let col = 1; col <= Math.max(row.cellCount, 5); col++) {
          const cellVal = row.getCell(col).text ?? row.getCell(col).value ?? "";
          vals.push(String(cellVal).trim());
        }
        if (vals.some((v) => v.length > 0)) {
          rawRows.push({ rowNumber, cells: vals });
        }
      });
    } catch {
      return {
        ok: false,
        isScannedPdf: false,
        sourceType: "EXCEL",
        matchedRows: [],
        missingCourseCodes: COURSES.map((c) => c.code),
        errors: ["File Excel (.xlsx) tidak dapat dibaca atau rusak."],
        warnings: [],
      };
    }
  }

  if (rawRows.length < 2) {
    return {
      ok: false,
      isScannedPdf: false,
      sourceType: isCsv ? "CSV" : "EXCEL",
      matchedRows: [],
      missingCourseCodes: COURSES.map((c) => c.code),
      errors: ["Tidak ditemukan baris data mata kuliah setelah header."],
      warnings: [],
    };
  }

  const { codeIdx, nameIdx, gradeIdx } = detectColumnIndices(rawRows[0].cells);
  if ((codeIdx === -1 && nameIdx === -1) || gradeIdx === -1) {
    return {
      ok: false,
      isScannedPdf: false,
      sourceType: isCsv ? "CSV" : "EXCEL",
      matchedRows: [],
      missingCourseCodes: COURSES.map((c) => c.code),
      errors: [
        "Kolom wajib tidak ditemukan. Gunakan template resmi dengan kolom: semester, kode_mk, nama_mk, nilai_huruf.",
      ],
      warnings: [],
    };
  }

  const seen = new Set<string>();
  const matchedRows: ParsedTranscriptRow[] = [];

  for (const row of rawRows.slice(1)) {
    const rawCode = codeIdx >= 0 ? row.cells[codeIdx] ?? "" : "";
    const rawName = nameIdx >= 0 ? row.cells[nameIdx] ?? "" : "";
    const rawGrade = row.cells[gradeIdx] ?? "";

    if (!rawCode && !rawName && !rawGrade) continue;

    if (/^[=+\-@]/.test(rawGrade) || /^[=+\-@]/.test(rawCode)) {
      errors.push(`Baris ${row.rowNumber}: formula spreadsheet tidak diperbolehkan.`);
      continue;
    }

    const resolved = resolveCourse(rawCode, rawName);
    if (!resolved) {
      warnings.push(`Baris ${row.rowNumber}: mata kuliah "${rawCode || rawName}" di luar kurikulum 32 MK Semester 1–4 (dilewati).`);
      continue;
    }

    if (seen.has(resolved.course.code)) {
      errors.push(`Baris ${row.rowNumber}: kode mata kuliah ${resolved.course.code} (${resolved.course.name}) duplikat.`);
      continue;
    }

    if (!rawGrade) {
      warnings.push(`Baris ${row.rowNumber}: nilai huruf untuk ${resolved.course.code} (${resolved.course.name}) masih kosong.`);
      continue;
    }

    const conv = normalizeLetterGrade(rawGrade);
    if (!conv) {
      errors.push(
        `Baris ${row.rowNumber}: nilai huruf "${rawGrade}" pada ${resolved.course.name} tidak valid. Gunakan skala UNM: A, A-, B+, B, B-, C+, C, C-, D+, D, D-, E.`
      );
      continue;
    }

    seen.add(resolved.course.code);
    matchedRows.push({
      rowNumber: row.rowNumber,
      semester: resolved.course.semester,
      courseCode: resolved.course.code,
      courseName: resolved.course.name,
      credits: resolved.course.credits,
      letterGrade: conv.letter,
      gradePoints: conv.points,
      normalizedScore: conv.normalized,
      matchedBy: resolved.matchedBy,
    });
  }

  const missingCourseCodes = COURSES.filter((c) => !seen.has(c.code)).map((c) => c.code);

  return {
    ok: errors.length === 0 && matchedRows.length > 0,
    isScannedPdf: false,
    sourceType: isCsv ? "CSV" : "EXCEL",
    matchedRows,
    missingCourseCodes,
    errors,
    warnings,
  };
}

/**
 * Mengekstrak nilai transkrip dari PDF digital (unduhan SIAKAD UNM).
 * Mendeteksi otomatis bila PDF hanya berupa gambar hasil scan kamera/scanner.
 */
export async function parsePdfTranscript(buffer: Buffer): Promise<TranscriptParseResult> {
  let fullText = "";
  try {
    const result = await extractText(new Uint8Array(buffer), { mergePages: true });
    fullText = (result.text ?? "").trim();
  } catch {
    return {
      ok: false,
      isScannedPdf: false,
      sourceType: "PDF",
      matchedRows: [],
      missingCourseCodes: COURSES.map((c) => c.code),
      errors: ["File PDF tidak dapat dibaca atau rusak."],
      warnings: [],
    };
  }

  const meaningfulChars = fullText.replace(/[^a-zA-Z0-9]/g, "");
  if (meaningfulChars.length < 40) {
    return {
      ok: false,
      isScannedPdf: true,
      sourceType: "PDF",
      matchedRows: [],
      missingCourseCodes: COURSES.map((c) => c.code),
      errors: [
        "PDF ini terdeteksi sebagai hasil scan/foto (tidak memiliki lapisan teks digital). Sistem hanya membaca PDF Transkrip digital asli dari SIAKAD ('Save as PDF').",
      ],
      warnings: [
        "Cara membedakan: coba blok/salin teks di PDF tersebut. Jika teks tidak bisa diblok, berarti itu gambar scan — silakan unduh PDF asli dari SIAKAD, gunakan template Excel, atau isi secara manual.",
      ],
    };
  }

  const lines = fullText
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 0);

  const matchedMap = new Map<string, ParsedTranscriptRow>();
  const warnings: string[] = [];

  // Pola kode mata kuliah Teknik Komputer UNM: mis. 21B10C101 atau 21B01C102
  const codeRegex = /\b21B(?:01|10)C\d{3}\b/gi;
  // Nilai huruf valid UNM 12 tingkat sebagai token terpisah
  const gradeTokenRegex = /(?:^|[\s|;:,])(A-|A|B\+|B-|B|C\+|C-|C|D\+|D-|D|E)(?=$|[\s|;:,])/g;

  lines.forEach((line, idx) => {
    const codeMatches = line.match(codeRegex);
    let resolvedCourse = null as { course: (typeof COURSES)[number]; matchedBy: "CODE" | "NAME" } | null;

    if (codeMatches && codeMatches.length > 0) {
      const candidate = COURSE_BY_CODE.get(codeMatches[0].toUpperCase());
      if (candidate) resolvedCourse = { course: candidate, matchedBy: "CODE" };
    }

    if (!resolvedCourse) {
      const normLine = normalizeCourseNameText(line);
      const found = COURSES.find((c) => {
        const nc = normalizeCourseNameText(c.name);
        return nc.length >= 6 && normLine.includes(nc);
      });
      if (found) resolvedCourse = { course: found, matchedBy: "NAME" };
    }

    if (!resolvedCourse || matchedMap.has(resolvedCourse.course.code)) return;

    // Cari token nilai huruf setelah bagian nama/kode MK (ambil token nilai huruf yang sah, prioritaskan setelah angka SKS/bobot)
    let searchSegment = line;
    const afterCodeIdx = codeMatches ? line.toUpperCase().indexOf(codeMatches[0].toUpperCase()) + codeMatches[0].length : 0;
    if (afterCodeIdx > 0) searchSegment = line.slice(afterCodeIdx);

    // Abaikan kata "LAB", "SKS", angka semester/angka mutu sebelum mencocokkan nilai huruf
    const tokens = Array.from(searchSegment.matchAll(gradeTokenRegex)).map((m) => m[1]);
    if (tokens.length === 0 && idx + 1 < lines.length) {
      // Kadang SIAKAD membungkus nilai ke baris tepat di bawah nama MK
      const nextLineTokens = Array.from(lines[idx + 1].matchAll(gradeTokenRegex)).map((m) => m[1]);
      if (nextLineTokens.length > 0 && nextLineTokens.length <= 2) {
        tokens.push(nextLineTokens[nextLineTokens.length - 1]);
      }
    }

    if (tokens.length === 0) {
      warnings.push(
        `Mata kuliah ${resolvedCourse.course.code} (${resolvedCourse.course.name}) ditemukan di PDF, tetapi nilai hurufnya tidak terbaca otomatis.`
      );
      return;
    }

    // Biasanya nilai huruf terletak di kolom akhir atau sebelum angka mutu
    const pickedLetter = tokens[tokens.length - 1];
    const conv = normalizeLetterGrade(pickedLetter);
    if (!conv) return;

    matchedMap.set(resolvedCourse.course.code, {
      rowNumber: idx + 1,
      semester: resolvedCourse.course.semester,
      courseCode: resolvedCourse.course.code,
      courseName: resolvedCourse.course.name,
      credits: resolvedCourse.course.credits,
      letterGrade: conv.letter,
      gradePoints: conv.points,
      normalizedScore: conv.normalized,
      matchedBy: resolvedCourse.matchedBy,
    });
  });

  const matchedRows = Array.from(matchedMap.values()).sort((a, b) => {
    const ca = COURSES.findIndex((c) => c.code === a.courseCode);
    const cb = COURSES.findIndex((c) => c.code === b.courseCode);
    return ca - cb;
  });
  const missingCourseCodes = COURSES.filter((c) => !matchedMap.has(c.code)).map((c) => c.code);

  if (matchedRows.length === 0) {
    return {
      ok: false,
      isScannedPdf: false,
      sourceType: "PDF",
      matchedRows: [],
      missingCourseCodes,
      errors: [
        "Teks PDF terbaca, namun tidak ada mata kuliah Kurikulum Teknik Komputer UNM (Semester 1–4) yang cocok. Pastikan dokumen yang diunggah adalah Transkrip Nilai Teknik Komputer UNM atau gunakan template Excel.",
      ],
      warnings,
      rawTextPreview: lines.slice(0, 8).join("\n"),
    };
  }

  return {
    ok: true,
    isScannedPdf: false,
    sourceType: "PDF",
    matchedRows,
    missingCourseCodes,
    errors: [],
    warnings,
  };
}
