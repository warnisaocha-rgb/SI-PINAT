import { NextRequest } from "next/server";
import {
  getLockedTestScores,
  getStoredRecommendations,
  getStudentGrades,
} from "@/db/student-repo";
import { jsonError, jsonOk, requireTekomStudent } from "@/lib/api-helper";
import { SPECIALIZATION_MAP } from "@/lib/curriculum";
import { roundTo } from "@/lib/fuzzy";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireTekomStudent(req);
    if ("response" in auth) return auth.response;

    const { student } = auth;
    const grades = await getStudentGrades(student.id);
    const lockedTestScores = await getLockedTestScores(student.id);
    const recommendations =
      student.workflow_status === "COMPLETED"
        ? await getStoredRecommendations(student.id)
        : [];

    let preferenceComparison: {
      preferredCode: string;
      preferredName: string;
      status: "SANGAT_SESUAI" | "EVALUASI_MINAT";
      gapToTop: number;
    } | null = null;

    if (
      recommendations.length > 0 &&
      student.preferred_specialization_code &&
      SPECIALIZATION_MAP[student.preferred_specialization_code]
    ) {
      const prefItem = recommendations.find(
        (r) => r.specializationCode === student.preferred_specialization_code
      );
      if (prefItem) {
        preferenceComparison = {
          preferredCode: student.preferred_specialization_code,
          preferredName: SPECIALIZATION_MAP[student.preferred_specialization_code].name,
          status: prefItem.rankPosition === 1 ? "SANGAT_SESUAI" : "EVALUASI_MINAT",
          gapToTop: roundTo(recommendations[0].suitabilityScore - prefItem.suitabilityScore, 2),
        };
      }
    }

    return jsonOk({
      student: {
        nim: student.nim,
        fullName: student.full_name,
        prodi: student.prodi,
        className: student.class_name,
        angkatan: student.angkatan,
        semester: student.semester,
        hasSeenOnboarding: Boolean(student.has_seen_onboarding),
        preferredSpecializationCode: student.preferred_specialization_code,
        workflowStatus: student.workflow_status,
        testLocked: Boolean(student.test_locked),
        testCompletedAt: student.test_completed_at,
        lastCalculatedAt: student.last_calculated_at,
      },
      grades,
      lockedTestScores,
      recommendations,
      preferenceComparison,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal memuat data mahasiswa.";
    return jsonError(msg, 500);
  }
}
