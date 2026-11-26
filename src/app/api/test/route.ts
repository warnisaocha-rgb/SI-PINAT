import { NextRequest } from "next/server";
import { saveTestAnswer, startOrLoadRandomizedTest } from "@/db/student-repo";
import { jsonError, jsonOk, requireTekomStudent } from "@/lib/api-helper";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireTekomStudent(req);
    if ("response" in auth) return auth.response;

    if (Boolean(auth.student.test_locked)) {
      return jsonError(
        "Tes kompetensi sudah selesai dan terkunci permanen. Soal tidak dapat dikerjakan ulang.",
        403
      );
    }

    const packet = await startOrLoadRandomizedTest(auth.student.id);
    return jsonOk(packet);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal memuat soal tes kompetensi.";
    return jsonError(msg, 400);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = await requireTekomStudent(req);
    if ("response" in auth) return auth.response;

    const body = (await req.json()) as { itemId?: number; selectedDisplayIndex?: number };
    const itemId = Number(body.itemId);
    const idx = Number(body.selectedDisplayIndex);

    if (!Number.isInteger(itemId) || ![0, 1, 2, 3].includes(idx)) {
      return jsonError("Parameter jawaban tidak valid.", 422);
    }

    await saveTestAnswer(auth.student.id, itemId, idx);
    return jsonOk({ itemId, selectedDisplayIndex: idx });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan jawaban.";
    return jsonError(msg, 400);
  }
}
