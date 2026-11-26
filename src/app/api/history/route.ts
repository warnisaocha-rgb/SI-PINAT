import { NextRequest } from "next/server";
import { resetStudentHistoryKeepLockedTest } from "@/db/student-repo";
import { jsonError, jsonOk, requireTekomStudent } from "@/lib/api-helper";

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireTekomStudent(req);
    if ("response" in auth) return auth.response;

    await resetStudentHistoryKeepLockedTest(auth.student.id);
    return jsonOk({
      reset: true,
      testLocked: Boolean(auth.student.test_locked),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menghapus riwayat mahasiswa.";
    return jsonError(msg, 500);
  }
}
