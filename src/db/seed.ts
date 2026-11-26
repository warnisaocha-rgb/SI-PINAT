import fs from "fs";
import path from "path";
import { ensureDatabaseAndSchema, getPool } from "./index";
import { hashPassword } from "../lib/auth";

if (typeof process.loadEnvFile === "function" && fs.existsSync(path.resolve(process.cwd(), ".env"))) {
  process.loadEnvFile(path.resolve(process.cwd(), ".env"));
}

interface SeedStudentRecord {
  nim: string;
  full_name: string;
  prodi: string;
  class_name: string | null;
  angkatan: number;
  semester: number;
  password_plain: string;
}

async function seed() {
  await ensureDatabaseAndSchema();
  const pool = getPool();

  const filePath = path.resolve(process.cwd(), "src/data/students_seed.json");
  const records = JSON.parse(fs.readFileSync(filePath, "utf8")) as SeedStudentRecord[];

  let inserted = 0;
  let updated = 0;

  for (const item of records) {
    const [rows] = await pool.query("SELECT id FROM students WHERE nim = ?", [item.nim]);
    const existing = Array.isArray(rows) && rows.length > 0;
    const pwdHash = hashPassword(item.password_plain);

    if (existing) {
      await pool.query(
        `UPDATE students
         SET full_name = ?, prodi = ?, class_name = ?, angkatan = ?, semester = ?, password_hash = ?
         WHERE nim = ?`,
        [item.full_name, item.prodi, item.class_name, item.angkatan, item.semester, pwdHash, item.nim]
      );
      updated++;
    } else {
      await pool.query(
        `INSERT INTO students (nim, full_name, prodi, class_name, angkatan, semester, password_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [item.nim, item.full_name, item.prodi, item.class_name, item.angkatan, item.semester, pwdHash]
      );
      inserted++;
    }
  }

  console.log(`Seed selesai: ${inserted} akun ditambahkan, ${updated} akun diperbarui.`);
  await pool.end();
}

seed().catch((err) => {
  console.error("Gagal melakukan seed database:", err);
  process.exit(1);
});
