import fs from "fs";
import path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ensureDatabaseAndSchema, getPool } from "../src/db";
import {
  completeTestAndCompute,
  findStudentByNim,
  getLockedTestScores,
  getStoredRecommendations,
  markOnboardingSeen,
  resetStudentHistoryKeepLockedTest,
  saveStudentGradesAndMaybeRecalculate,
  saveTestAnswer,
  startOrLoadRandomizedTest,
} from "../src/db/student-repo";
import { hashPassword } from "../src/lib/auth";
import { COURSES } from "../src/lib/curriculum";

if (typeof process.loadEnvFile === "function" && fs.existsSync(path.resolve(process.cwd(), ".env"))) {
  process.loadEnvFile(path.resolve(process.cwd(), ".env"));
}

const TEST_NIMS = ["990210509991", "990210509992"];

describe("Alur End-to-End MySQL (Onboarding, Soal Acak, Kunci Tes, Edit Nilai, Hapus Riwayat)", () => {
  beforeAll(async () => {
    await ensureDatabaseAndSchema();
    const pool = getPool();
    await pool.query("DELETE FROM students WHERE nim IN (?, ?)", TEST_NIMS);
    for (const nim of TEST_NIMS) {
      await pool.query(
        `INSERT INTO students (nim, full_name, prodi, class_name, angkatan, semester, password_hash)
         VALUES (?, ?, 'Teknik Komputer', 'TEKOM TEST', 2025, 4, ?)`,
        [nim, `Mahasiswa Uji ${nim}`, hashPassword("uji123")]
      );
    }
  });

  afterAll(async () => {
    const pool = getPool();
    await pool.query("DELETE FROM students WHERE nim IN (?, ?)", TEST_NIMS);
    await pool.end();
  });

  it("mengacak urutan soal antar akun, mengunci tes setelah selesai, menghitung ulang saat edit nilai, dan menjaga kunci tes saat hapus riwayat", async () => {
    const s1 = (await findStudentByNim(TEST_NIMS[0]))!;
    const s2 = (await findStudentByNim(TEST_NIMS[1]))!;
    expect(Boolean(s1.has_seen_onboarding)).toBe(false);

    await markOnboardingSeen(s1.id);
    const s1AfterOnboard = (await findStudentByNim(TEST_NIMS[0]))!;
    expect(Boolean(s1AfterOnboard.has_seen_onboarding)).toBe(true);

    const allGrades = COURSES.map((c) => ({
      courseCode: c.code,
      letterGrade: "B",
      source: "MANUAL" as const,
    }));

    const r1 = await saveStudentGradesAndMaybeRecalculate(s1.id, "SC-02", allGrades);
    const r2 = await saveStudentGradesAndMaybeRecalculate(s2.id, "ES-01", allGrades);
    expect(r1.recalculated).toBe(false);
    expect(r2.recalculated).toBe(false);

    const test1 = await startOrLoadRandomizedTest(s1.id);
    const test2 = await startOrLoadRandomizedTest(s2.id);
    expect(test1.items).toHaveLength(30);
    expect(test2.items).toHaveLength(30);

    const samePromptsOrder = test1.items.every(
      (item, idx) => item.prompt === test2.items[idx].prompt
    );
    expect(samePromptsOrder).toBe(false);

    // Muat ulang tes sebelum selesai -> urutan harus tetap konsisten untuk s1
    const test1Reloaded = await startOrLoadRandomizedTest(s1.id);
    expect(test1Reloaded.items.map((i) => i.id)).toEqual(test1.items.map((i) => i.id));

    for (const item of test1.items) {
      await saveTestAnswer(s1.id, item.id, 0);
    }
    await completeTestAndCompute(s1.id, false);

    const locked1 = (await findStudentByNim(TEST_NIMS[0]))!;
    expect(Boolean(locked1.test_locked)).toBe(true);
    expect(locked1.workflow_status).toBe("COMPLETED");

    // Tidak boleh memulai tes lagi
    await expect(startOrLoadRandomizedTest(s1.id)).rejects.toThrow(/terkunci/i);

    const lockedScoresBefore = await getLockedTestScores(s1.id);
    const recsBefore = await getStoredRecommendations(s1.id);
    expect(lockedScoresBefore).toHaveLength(3);
    expect(recsBefore).toHaveLength(3);

    // Edit nilai menjadi A semua -> otomatis hitung ulang tanpa tes ulang
    const editedGrades = COURSES.map((c) => ({
      courseCode: c.code,
      letterGrade: "A",
      source: "MANUAL" as const,
    }));
    const editRes = await saveStudentGradesAndMaybeRecalculate(s1.id, null, editedGrades);
    expect(editRes.recalculated).toBe(true);

    const recsAfterEdit = await getStoredRecommendations(s1.id);
    expect(recsAfterEdit[0].academicScore).toBe(100);
    expect(recsAfterEdit[0].suitabilityScore).toBeGreaterThanOrEqual(recsBefore[0].suitabilityScore);

    // Hapus riwayat -> nilai & rekomendasi dihapus, TAPI test_locked dan student_test_scores tetap ada
    await resetStudentHistoryKeepLockedTest(s1.id);
    const afterReset = (await findStudentByNim(TEST_NIMS[0]))!;
    expect(afterReset.workflow_status).toBe("NOT_STARTED");
    expect(Boolean(afterReset.test_locked)).toBe(true);
    expect(await getLockedTestScores(s1.id)).toHaveLength(3);

    // Saat isi nilai lagi setelah hapus riwayat -> langsung hitung ulang tanpa tes
    const refillRes = await saveStudentGradesAndMaybeRecalculate(s1.id, "ES-01", editedGrades);
    expect(refillRes.recalculated).toBe(true);
    expect((await findStudentByNim(TEST_NIMS[0]))!.workflow_status).toBe("COMPLETED");
  });
});
