import { NextRequest, NextResponse } from "next/server";
import { jsonError, requireTekomStudent } from "@/lib/api-helper";
import {
  buildTranscriptTemplateCsv,
  buildTranscriptTemplateXlsx,
} from "@/lib/transcript-parser";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireTekomStudent(req);
    if ("response" in auth) return auth.response;

    const format = (req.nextUrl.searchParams.get("format") || "xlsx").toLowerCase();
    if (format === "csv") {
      const buf = buildTranscriptTemplateCsv();
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="template-transkrip-tekom.csv"',
        },
      });
    }

    if (format === "xlsx") {
      const buf = await buildTranscriptTemplateXlsx();
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": 'attachment; filename="template-transkrip-tekom.xlsx"',
        },
      });
    }

    return jsonError("Format template harus xlsx atau csv.", 422);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal membuat template transkrip.";
    return jsonError(msg, 500);
  }
}
