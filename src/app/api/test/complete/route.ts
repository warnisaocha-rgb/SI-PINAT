import { NextRequest } from "next/server";
import { completeTestAndCompute } from "@/db/student-repo";
import { jsonError, jsonOk, requireTekomStudent } from "@/lib/api-helper";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireTekomStudent(req);
    if ("response" in auth) return auth.response;

    let allowIncompleteOnTimeout = false;
    try {
      const body = (await req.json()) as { timeout?: boolean };
      allowIncompleteOnTimeout = Boolean(body?.timeout);
    } catch {
      allowIncompleteOnTimeout = false;
    }

    await completeTestAndCompute(auth.student.id, allowIncompleteOnTimeout);
    return jsonOk({ completed: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menyelesaikan tes.";
    return jsonError(msg, 422);
  }
}
