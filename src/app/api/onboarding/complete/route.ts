import { NextRequest } from "next/server";
import { markOnboardingSeen } from "@/db/student-repo";
import { jsonError, jsonOk, requireTekomStudent } from "@/lib/api-helper";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireTekomStudent(req);
    if ("response" in auth) return auth.response;
    await markOnboardingSeen(auth.student.id);
    return jsonOk({ hasSeenOnboarding: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui status panduan.";
    return jsonError(msg, 500);
  }
}
