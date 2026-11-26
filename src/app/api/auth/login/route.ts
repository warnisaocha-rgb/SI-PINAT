import { NextRequest, NextResponse } from "next/server";
import { findStudentByNim } from "@/db/student-repo";
import { SESSION_COOKIE_NAME, signSessionToken, verifyPassword } from "@/lib/auth";
import { jsonError } from "@/lib/api-helper";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { nim?: string; password?: string };
    const nim = String(body.nim ?? "").trim();
    const password = String(body.password ?? "");

    if (!nim || !password) {
      return jsonError("NIM dan kata sandi wajib diisi.", 422);
    }

    const student = await findStudentByNim(nim);
    if (!student) {
      return jsonError(
        "NIM tidak terdaftar pada database mahasiswa Teknik Komputer UNM.",
        401
      );
    }

    if (student.prodi !== "Teknik Komputer") {
      return jsonError(
        `Akses ditolak: Akun dengan NIM ${nim} terdaftar pada prodi "${student.prodi}". Aplikasi SI-PINAT hanya diperuntukkan bagi Program Studi Teknik Komputer UNM.`,
        403
      );
    }

    if (!verifyPassword(password, student.password_hash)) {
      return jsonError("Kata sandi tidak sesuai.", 401);
    }

    const token = signSessionToken({ studentId: student.id, nim: student.nim });
    const res = NextResponse.json({
      ok: true,
      data: {
        nim: student.nim,
        fullName: student.full_name,
        prodi: student.prodi,
        hasSeenOnboarding: Boolean(student.has_seen_onboarding),
        workflowStatus: student.workflow_status,
        testLocked: Boolean(student.test_locked),
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat login.";
    return jsonError(msg, 500);
  }
}
