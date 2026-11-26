import type { RowDataPacket } from "mysql2/promise";
import { ensureDatabaseAndSchema, getPool } from "./index";
import { COURSES, GRADE_MAP, normalizeLetterGrade, type SpecializationCode } from "../lib/curriculum";
import {
  computeFullRecommendations,
  roundTo,
  type FuzzyCalculationTrace,
  type SpecializationRecommendation,
} from "../lib/fuzzy";
import {
  answerLetterToIndex,
  generateRandomizedTestPacket,
  QUESTION_BY_CODE,
} from "../lib/questions";

export type WorkflowStatus = "NOT_STARTED" | "GRADES_READY" | "TESTING" | "COMPLETED";

export interface StudentRow {
  id: number;
  nim: string;
  full_name: string;
  prodi: string;
  class_name: string | null;
  angkatan: number;
  semester: number;
  password_hash: string;
  has_seen_onboarding: number | boolean;
  preferred_specialization_code: SpecializationCode | null;
  workflow_status: WorkflowStatus;
  test_locked: number | boolean;
  test_started_at: Date | null;
  test_completed_at: Date | null;
  last_calculated_at: Date | null;
}

export interface GradeRecord {
  courseCode: string;
  letterGrade: string;
  gradePoints: number;
  normalizedScore: number;
  source: "MANUAL" | "EXCEL" | "PDF";
}

export interface LockedTestScoreRecord {
  specializationCode: SpecializationCode;
  correctCount: number;
  totalQuestions: number;
  competencyScore: number;
}

export async function findStudentByNim(nim: string): Promise<StudentRow | null> {
  await ensureDatabaseAndSchema();
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>("SELECT * FROM students WHERE nim = ? LIMIT 1", [
    nim.trim(),
  ]);
  if (!rows.length) return null;
  return rows[0] as unknown as StudentRow;
}

export async function findStudentById(id: number): Promise<StudentRow | null> {
  await ensureDatabaseAndSchema();
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>("SELECT * FROM students WHERE id = ? LIMIT 1", [id]);
  if (!rows.length) return null;
  return rows[0] as unknown as StudentRow;
}

export async function markOnboardingSeen(studentId: number): Promise<void> {
  const pool = getPool();
  await pool.query("UPDATE students SET has_seen_onboarding = 1 WHERE id = ?", [studentId]);
}

export async function getStudentGrades(studentId: number): Promise<GradeRecord[]> {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT course_code, letter_grade, grade_points, normalized_score, source FROM student_grades WHERE student_id = ?",
    [studentId]
  );
  return rows.map((r) => ({
    courseCode: String(r.course_code),
    letterGrade: String(r.letter_grade),
    gradePoints: Number(r.grade_points),
    normalizedScore: Number(r.normalized_score),
    source: (r.source as "MANUAL" | "EXCEL" | "PDF") ?? "MANUAL",
  }));
}

export async function getLockedTestScores(studentId: number): Promise<LockedTestScoreRecord[]> {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT specialization_code, correct_count, total_questions, competency_score FROM student_test_scores WHERE student_id = ?",
    [studentId]
  );
  return rows.map((r) => ({
    specializationCode: r.specialization_code as SpecializationCode,
    correctCount: Number(r.correct_count),
    totalQuestions: Number(r.total_questions),
    competencyScore: Number(r.competency_score),
  }));
}

export async function getStoredRecommendations(
  studentId: number
): Promise<SpecializationRecommendation[]> {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT specialization_code, academic_score, competency_score, suitability_score, rank_position, reason, advice, trace_json
     FROM student_recommendations
     WHERE student_id = ?
     ORDER BY rank_position ASC, specialization_code ASC`,
    [studentId]
  );

  return rows.map((r) => {
    const trace = JSON.parse(String(r.trace_json)) as FuzzyCalculationTrace;
    const specCode = r.specialization_code as SpecializationCode;
    const specNames: Record<SpecializationCode, string> = {
      "ES-01": "Embedded System",
      "SC-02": "Sistem Cerdas",
      "JDF-03": "Jaringan & Digital Forensik",
    };
    return {
      specializationCode: specCode,
      specializationName: specNames[specCode],
      academicScore: Number(r.academic_score),
      competencyScore: Number(r.competency_score),
      suitabilityScore: Number(r.suitability_score),
      rankPosition: Number(r.rank_position),
      reason: String(r.reason),
      advice: String(r.advice),
      trace,
    };
  });
}

export async function saveStudentGradesAndMaybeRecalculate(
  studentId: number,
  preferredCode: SpecializationCode | null,
  grades: Array<{ courseCode: string; letterGrade: string; source?: "MANUAL" | "EXCEL" | "PDF" }>
): Promise<{ recalculated: boolean }> {
  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [studentRows] = await conn.query<RowDataPacket[]>(
      "SELECT * FROM students WHERE id = ? FOR UPDATE",
      [studentId]
    );
    if (!studentRows.length) throw new Error("Akun mahasiswa tidak ditemukan.");
    const student = studentRows[0] as unknown as StudentRow;

    // Pastikan semua 32 mata kuliah ada dan valid
    const gradeMapInput = new Map<string, { letter: string; points: number; normalized: number; source: string }>();
    for (const item of grades) {
      const conv = normalizeLetterGrade(item.letterGrade);
      if (!conv) throw new Error(`Nilai huruf tidak valid untuk ${item.courseCode}`);
      gradeMapInput.set(item.courseCode.toUpperCase(), {
        letter: conv.letter,
        points: conv.points,
        normalized: conv.normalized,
        source: item.source ?? "MANUAL",
      });
    }

    for (const c of COURSES) {
      if (!gradeMapInput.has(c.code)) {
        throw new Error(`Nilai untuk mata kuliah ${c.name} (${c.code}) wajib diisi.`);
      }
    }

    await conn.query("DELETE FROM student_grades WHERE student_id = ?", [studentId]);

    for (const c of COURSES) {
      const g = gradeMapInput.get(c.code)!;
      await conn.query(
        `INSERT INTO student_grades (student_id, course_code, letter_grade, grade_points, normalized_score, source)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [studentId, c.code, g.letter, g.points, g.normalized, g.source]
      );
    }

    const nextPreference = preferredCode ?? student.preferred_specialization_code;
    const isTestLocked = Boolean(student.test_locked);

    if (isTestLocked) {
      // Skor tes sudah terkunci permanen -> langsung hitung ulang Fuzzy Mamdani tanpa mengulang tes!
      const [lockedRows] = await conn.query<RowDataPacket[]>(
        "SELECT specialization_code, competency_score FROM student_test_scores WHERE student_id = ?",
        [studentId]
      );
      if (lockedRows.length !== 3) {
        throw new Error("Skor tes terkunci tidak lengkap di database.");
      }
      const compMap = {} as Record<SpecializationCode, number>;
      for (const r of lockedRows) {
        compMap[r.specialization_code as SpecializationCode] = Number(r.competency_score);
      }

      const gradesNormalized: Record<string, number> = {};
      for (const c of COURSES) {
        gradesNormalized[c.code] = gradeMapInput.get(c.code)!.normalized;
      }

      const computed = computeFullRecommendations(gradesNormalized, compMap, nextPreference);
      await conn.query("DELETE FROM student_recommendations WHERE student_id = ?", [studentId]);
      for (const rec of computed.recommendations) {
        await conn.query(
          `INSERT INTO student_recommendations
           (student_id, specialization_code, academic_score, competency_score, suitability_score, rank_position, reason, advice, trace_json, calculated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
          [
            studentId,
            rec.specializationCode,
            rec.academicScore,
            rec.competencyScore,
            rec.suitabilityScore,
            rec.rankPosition,
            rec.reason,
            rec.advice,
            JSON.stringify(rec.trace),
          ]
        );
      }

      await conn.query(
        `UPDATE students
         SET preferred_specialization_code = ?, workflow_status = 'COMPLETED', last_calculated_at = NOW()
         WHERE id = ?`,
        [nextPreference, studentId]
      );
      await conn.commit();
      return { recalculated: true };
    }

    // Jika belum tes: update preference & status GRADES_READY (kecuali sudah TESTING)
    const nextStatus: WorkflowStatus =
      student.workflow_status === "TESTING" ? "TESTING" : "GRADES_READY";
    await conn.query(
      `UPDATE students SET preferred_specialization_code = ?, workflow_status = ? WHERE id = ?`,
      [nextPreference, nextStatus, studentId]
    );

    await conn.commit();
    return { recalculated: false };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function saveInitialPreferenceOnly(
  studentId: number,
  preferredCode: SpecializationCode
): Promise<void> {
  const pool = getPool();
  const student = await findStudentById(studentId);
  if (!student) throw new Error("Akun tidak ditemukan.");
  if (Boolean(student.test_locked) && student.workflow_status === "COMPLETED") {
    throw new Error("Pilihan peminatan awal sudah terkunci setelah hasil selesai.");
  }
  await pool.query("UPDATE students SET preferred_specialization_code = ? WHERE id = ?", [
    preferredCode,
    studentId,
  ]);
}

export interface ClientTestItem {
  id: number;
  orderNo: number;
  prompt: string;
  options: [string, string, string, string];
  selectedDisplayIndex: number | null;
}

export async function startOrLoadRandomizedTest(studentId: number): Promise<{
  items: ClientTestItem[];
  startedAt: Date;
  remainingSeconds: number;
}> {
  const pool = getPool();
  const conn = await pool.getConnection();
  const DURATION_SECONDS = 15 * 60;

  try {
    await conn.beginTransaction();
    const [studentRows] = await conn.query<RowDataPacket[]>(
      "SELECT * FROM students WHERE id = ? FOR UPDATE",
      [studentId]
    );
    if (!studentRows.length) throw new Error("Akun mahasiswa tidak ditemukan.");
    const student = studentRows[0] as unknown as StudentRow;

    if (Boolean(student.test_locked)) {
      throw new Error("Tes kompetensi sudah terkunci dan tidak dapat dikerjakan ulang.");
    }
    if (!student.preferred_specialization_code) {
      throw new Error("Silakan pilih peminatan awal terlebih dahulu.");
    }

    const [gradeCountRows] = await conn.query<RowDataPacket[]>(
      "SELECT COUNT(*) as total FROM student_grades WHERE student_id = ?",
      [studentId]
    );
    if (Number(gradeCountRows[0].total) < COURSES.length) {
      throw new Error("Lengkapi seluruh 32 nilai mata kuliah Semester 1–4 sebelum memulai tes.");
    }

    const [existingItems] = await conn.query<RowDataPacket[]>(
      "SELECT * FROM student_test_items WHERE student_id = ? ORDER BY order_no ASC",
      [studentId]
    );

    let startedAt = student.test_started_at ? new Date(student.test_started_at) : new Date();

    if (existingItems.length === 0) {
      const packet = generateRandomizedTestPacket();
      startedAt = new Date();
      for (const p of packet) {
        await conn.query(
          `INSERT INTO student_test_items (student_id, order_no, question_code, specialization_code, option_order_json)
           VALUES (?, ?, ?, ?, ?)`,
          [studentId, p.orderNo, p.questionCode, p.specializationCode, JSON.stringify(p.optionOrder)]
        );
      }
      await conn.query(
        `UPDATE students SET workflow_status = 'TESTING', test_started_at = ? WHERE id = ?`,
        [startedAt, studentId]
      );
    }

    const [finalItems] = await conn.query<RowDataPacket[]>(
      "SELECT * FROM student_test_items WHERE student_id = ? ORDER BY order_no ASC",
      [studentId]
    );

    await conn.commit();

    const elapsedSec = Math.max(0, Math.floor((Date.now() - startedAt.getTime()) / 1000));
    const remainingSeconds = Math.max(0, DURATION_SECONDS - elapsedSec);

    const items: ClientTestItem[] = finalItems.map((row) => {
      const q = QUESTION_BY_CODE.get(String(row.question_code));
      if (!q) throw new Error(`Soal ${row.question_code} tidak ditemukan di bank soal.`);
      const optionOrder = JSON.parse(String(row.option_order_json)) as [number, number, number, number];
      const shuffledOptions = optionOrder.map((origIdx) => q.options[origIdx]) as [
        string,
        string,
        string,
        string,
      ];
      return {
        id: Number(row.id),
        orderNo: Number(row.order_no),
        prompt: q.prompt,
        options: shuffledOptions,
        selectedDisplayIndex:
          row.selected_display_index !== null && row.selected_display_index !== undefined
            ? Number(row.selected_display_index)
            : null,
      };
    });

    return { items, startedAt, remainingSeconds };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function saveTestAnswer(
  studentId: number,
  itemId: number,
  selectedDisplayIndex: number
): Promise<void> {
  if (![0, 1, 2, 3].includes(selectedDisplayIndex)) {
    throw new Error("Pilihan jawaban tidak valid.");
  }
  const pool = getPool();
  const student = await findStudentById(studentId);
  if (!student || Boolean(student.test_locked)) {
    throw new Error("Tes sudah terkunci dan jawaban tidak dapat diubah.");
  }

  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT id, question_code, option_order_json FROM student_test_items WHERE id = ? AND student_id = ? LIMIT 1",
    [itemId, studentId]
  );
  if (!rows.length) {
    throw new Error("Item soal tidak ditemukan untuk akun ini.");
  }

  const row = rows[0];
  const q = QUESTION_BY_CODE.get(String(row.question_code));
  if (!q) throw new Error("Referensi soal tidak ditemukan.");

  const optionOrder = JSON.parse(String(row.option_order_json)) as number[];
  const originalSelectedIndex = optionOrder[selectedDisplayIndex];
  const correctOrigIndex = answerLetterToIndex(q.answer);
  const isCorrect = originalSelectedIndex === correctOrigIndex ? 1 : 0;

  await pool.query(
    `UPDATE student_test_items
     SET selected_display_index = ?, is_correct = ?, answered_at = NOW()
     WHERE id = ? AND student_id = ?`,
    [selectedDisplayIndex, isCorrect, itemId, studentId]
  );
}

export async function completeTestAndCompute(
  studentId: number,
  allowIncompleteOnTimeout = false
): Promise<void> {
  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [studentRows] = await conn.query<RowDataPacket[]>(
      "SELECT * FROM students WHERE id = ? FOR UPDATE",
      [studentId]
    );
    if (!studentRows.length) throw new Error("Akun mahasiswa tidak ditemukan.");
    const student = studentRows[0] as unknown as StudentRow;

    if (Boolean(student.test_locked) && student.workflow_status === "COMPLETED") {
      await conn.commit();
      return;
    }

    const [items] = await conn.query<RowDataPacket[]>(
      "SELECT * FROM student_test_items WHERE student_id = ? ORDER BY order_no ASC",
      [studentId]
    );
    if (items.length !== 30) {
      throw new Error("Paket soal belum lengkap.");
    }

    const unanswered = items.filter(
      (i) => i.selected_display_index === null || i.selected_display_index === undefined
    );
    if (unanswered.length > 0 && !allowIncompleteOnTimeout) {
      throw new Error(`Masih ada ${unanswered.length} soal yang belum dijawab.`);
    }

    const counts: Record<SpecializationCode, { correct: number; total: number }> = {
      "ES-01": { correct: 0, total: 0 },
      "SC-02": { correct: 0, total: 0 },
      "JDF-03": { correct: 0, total: 0 },
    };

    for (const item of items) {
      const spec = item.specialization_code as SpecializationCode;
      counts[spec].total += 1;
      if (Number(item.is_correct) === 1) {
        counts[spec].correct += 1;
      }
    }

    const competencyScores = {} as Record<SpecializationCode, number>;
    await conn.query("DELETE FROM student_test_scores WHERE student_id = ?", [studentId]);

    for (const spec of ["ES-01", "SC-02", "JDF-03"] as SpecializationCode[]) {
      const { correct, total } = counts[spec];
      const score = total > 0 ? roundTo((correct / total) * 100, 2) : 0;
      competencyScores[spec] = score;
      await conn.query(
        `INSERT INTO student_test_scores (student_id, specialization_code, correct_count, total_questions, competency_score, locked_at)
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [studentId, spec, correct, total, score]
      );
    }

    const [gradeRows] = await conn.query<RowDataPacket[]>(
      "SELECT course_code, normalized_score FROM student_grades WHERE student_id = ?",
      [studentId]
    );
    const gradesNormalized: Record<string, number> = {};
    for (const gr of gradeRows) {
      gradesNormalized[String(gr.course_code)] = Number(gr.normalized_score);
    }

    const computed = computeFullRecommendations(
      gradesNormalized,
      competencyScores,
      student.preferred_specialization_code
    );

    await conn.query("DELETE FROM student_recommendations WHERE student_id = ?", [studentId]);
    for (const rec of computed.recommendations) {
      await conn.query(
        `INSERT INTO student_recommendations
         (student_id, specialization_code, academic_score, competency_score, suitability_score, rank_position, reason, advice, trace_json, calculated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          studentId,
          rec.specializationCode,
          rec.academicScore,
          rec.competencyScore,
          rec.suitabilityScore,
          rec.rankPosition,
          rec.reason,
          rec.advice,
          JSON.stringify(rec.trace),
        ]
      );
    }

    await conn.query(
      `UPDATE students
       SET workflow_status = 'COMPLETED', test_locked = 1, test_completed_at = NOW(), last_calculated_at = NOW()
       WHERE id = ?`,
      [studentId]
    );

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Mode "Hapus Data Riwayat" (sesuai perilaku Java Frame5RiwayatSaya):
 * Menghapus nilai KHS, pilihan awal, dan hasil rekomendasi dari riwayat,
 * TETAPI mempertahankan test_locked = 1 dan student_test_scores secara permanen
 * sehingga mahasiswa tetap tidak dapat mengulang soal tes.
 */
export async function resetStudentHistoryKeepLockedTest(studentId: number): Promise<void> {
  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("DELETE FROM student_grades WHERE student_id = ?", [studentId]);
    await conn.query("DELETE FROM student_recommendations WHERE student_id = ?", [studentId]);
    await conn.query(
      `UPDATE students
       SET preferred_specialization_code = NULL,
           workflow_status = 'NOT_STARTED',
           last_calculated_at = NULL
       WHERE id = ?`,
      [studentId]
    );
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export function getGradePassingFlag(letter: string): boolean {
  return GRADE_MAP[letter.toUpperCase()]?.passing ?? false;
}
