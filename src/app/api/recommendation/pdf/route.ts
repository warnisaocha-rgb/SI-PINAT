import { NextRequest, NextResponse } from "next/server";
import { getStoredRecommendations } from "@/db/student-repo";
import { jsonError, requireTekomStudent } from "@/lib/api-helper";
import { SPECIALIZATION_MAP } from "@/lib/curriculum";
import { roundTo } from "@/lib/fuzzy";
import { generateRecommendationLetterPdf } from "@/lib/pdf-letter";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireTekomStudent(req);
    if ("response" in auth) return auth.response;

    const { student } = auth;
    if (student.workflow_status !== "COMPLETED") {
      return jsonError("Hasil rekomendasi belum tersedia untuk dicetak.", 409);
    }

    const recommendations = await getStoredRecommendations(student.id);
    if (recommendations.length === 0) {
      return jsonError("Data rekomendasi tidak ditemukan.", 404);
    }

    let preferenceStatus: "SANGAT_SESUAI" | "EVALUASI_MINAT" | "TANPA_PREFERENSI" =
      "TANPA_PREFERENSI";
    let gapToTop: number | null = null;

    if (
      student.preferred_specialization_code &&
      SPECIALIZATION_MAP[student.preferred_specialization_code]
    ) {
      const prefItem = recommendations.find(
        (r) => r.specializationCode === student.preferred_specialization_code
      );
      if (prefItem) {
        preferenceStatus = prefItem.rankPosition === 1 ? "SANGAT_SESUAI" : "EVALUASI_MINAT";
        gapToTop = roundTo(recommendations[0].suitabilityScore - prefItem.suitabilityScore, 2);
      }
    }

    const pdfBuffer = await generateRecommendationLetterPdf({
      student: {
        nim: student.nim,
        fullName: student.full_name,
        prodi: student.prodi,
        className: student.class_name,
        angkatan: student.angkatan,
        semester: student.semester,
        preferredCode: student.preferred_specialization_code,
      },
      recommendations,
      preferenceStatus,
      gapToTop,
      calculatedAt: student.last_calculated_at
        ? new Date(student.last_calculated_at)
        : new Date(),
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Surat-Rekomendasi-PA-${student.nim}.pdf"`,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal mencetak surat rekomendasi PDF.";
    return jsonError(msg, 500);
  }
}
