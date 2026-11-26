import { NextRequest } from "next/server";
import { jsonError, jsonOk, requireTekomStudent } from "@/lib/api-helper";
import {
  parsePdfTranscript,
  parseSpreadsheetTranscript,
} from "@/lib/transcript-parser";

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

export async function POST(req: NextRequest) {
  try {
    const auth = await requireTekomStudent(req);
    if ("response" in auth) return auth.response;

    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return jsonError("Pilih berkas Excel (.xlsx) atau PDF Transkrip terlebih dahulu.", 422);
    }

    if (file.size === 0) {
      return jsonError("Berkas yang diunggah kosong.", 422);
    }
    if (file.size > MAX_BYTES) {
      return jsonError("Ukuran berkas melebihi batas maksimum 8 MB.", 422);
    }

    const filename = file.name.toLowerCase();
    const buffer = Buffer.from(await file.arrayBuffer());

    if (filename.endsWith(".pdf")) {
      const parsed = await parsePdfTranscript(buffer);
      return jsonOk(parsed);
    }

    if (filename.endsWith(".xlsx") || filename.endsWith(".csv")) {
      const parsed = await parseSpreadsheetTranscript(buffer, file.name);
      return jsonOk(parsed);
    }

    return jsonError(
      "Format berkas tidak didukung. Gunakan .xlsx atau .pdf (PDF teks digital SIAKAD, bukan foto/gambar).",
      422
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal memproses berkas transkrip.";
    return jsonError(msg, 500);
  }
}
