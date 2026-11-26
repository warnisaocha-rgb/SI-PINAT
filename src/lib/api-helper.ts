import { NextRequest, NextResponse } from "next/server";
import { findStudentById, type StudentRow } from "@/db/student-repo";
import { getSessionFromRequest } from "./auth";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

export async function requireTekomStudent(
  req: NextRequest
): Promise<{ student: StudentRow } | { response: NextResponse }> {
  const session = getSessionFromRequest(req);
  if (!session) {
    return { response: jsonError("Sesi login tidak ditemukan atau telah berakhir.", 401) };
  }
  const student = await findStudentById(session.studentId);
  if (!student) {
    return { response: jsonError("Akun mahasiswa tidak ditemukan.", 401) };
  }
  if (student.prodi !== "Teknik Komputer") {
    return {
      response: jsonError(
        "Akses ditolak: Sistem ini khusus untuk mahasiswa Program Studi Teknik Komputer UNM.",
        403
      ),
    };
  }
  return { student };
}
