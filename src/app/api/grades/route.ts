import { NextRequest } from "next/server";
import { saveStudentGradesAndMaybeRecalculate } from "@/db/student-repo";
import { jsonError, jsonOk, requireTekomStudent } from "@/lib/api-helper";
import { SPECIALIZATION_MAP, type SpecializationCode } from "@/lib/curriculum";

export async function PUT(req: NextRequest) {
  try {
    const auth = await requireTekomStudent(req);
    if ("response" in auth) return auth.response;

    const body = (await req.json()) as {
      preferredCode?: string | null;
      grades?: Array<{ courseCode: string; letterGrade: string; source?: "MANUAL" | "EXCEL" | "PDF" }>;
    };

    if (!Array.isArray(body.grades) || body.grades.length === 0) {
      return jsonError("Daftar nilai mata kuliah wajib diisi.", 422);
    }

    let preferredCode: SpecializationCode | null = null;
    if (auth.student.workflow_status !== "COMPLETED" && body.preferredCode) {
      const cand = String(body.preferredCode).trim() as SpecializationCode;
      if (!SPECIALIZATION_MAP[cand]) {
        return jsonError("Pilihan peminatan awal tidak valid.", 422);
      }
      preferredCode = cand;
    }

    const result = await saveStudentGradesAndMaybeRecalculate(
      auth.student.id,
      preferredCode,
      body.grades
    );

    return jsonOk(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan nilai transkrip.";
    return jsonError(msg, 422);
  }
}
