import { NextRequest } from "next/server";
import { saveInitialPreferenceOnly } from "@/db/student-repo";
import { jsonError, jsonOk, requireTekomStudent } from "@/lib/api-helper";
import { SPECIALIZATION_MAP, type SpecializationCode } from "@/lib/curriculum";

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireTekomStudent(req);
    if ("response" in auth) return auth.response;

    const body = (await req.json()) as { preferredCode?: string };
    const code = String(body.preferredCode ?? "").trim() as SpecializationCode;
    if (!SPECIALIZATION_MAP[code]) {
      return jsonError("Pilihan peminatan awal tidak valid.", 422);
    }

    await saveInitialPreferenceOnly(auth.student.id, code);
    return jsonOk({ preferredSpecializationCode: code });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan pilihan peminatan.";
    return jsonError(msg, 400);
  }
}
