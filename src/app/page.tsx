import { redirect } from "next/navigation";
import {
  findStudentById,
  getLockedTestScores,
  getStoredRecommendations,
  getStudentGrades,
} from "@/db/student-repo";
import { getSessionFromCookies } from "@/lib/auth";
import { SPECIALIZATION_MAP } from "@/lib/curriculum";
import { roundTo } from "@/lib/fuzzy";
import type { StudentDashboardPayload } from "@/lib/types";
import { WorkspaceApp } from "@/components/WorkspaceApp";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSessionFromCookies();
  if (!session) {
    redirect("/login");
  }

  const student = await findStudentById(session.studentId);
  if (!student || student.prodi !== "Teknik Komputer") {
    redirect("/login");
  }

  const grades = await getStudentGrades(student.id);
  const lockedTestScores = await getLockedTestScores(student.id);
  const recommendations =
    student.workflow_status === "COMPLETED"
      ? await getStoredRecommendations(student.id)
      : [];

  let preferenceComparison: StudentDashboardPayload["preferenceComparison"] = null;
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

  const initialData: StudentDashboardPayload = {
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
      testCompletedAt: student.test_completed_at ? new Date(student.test_completed_at).toISOString() : null,
      lastCalculatedAt: student.last_calculated_at ? new Date(student.last_calculated_at).toISOString() : null,
    },
    grades,
    lockedTestScores,
    recommendations,
    preferenceComparison,
  };

  return <WorkspaceApp initialData={initialData} />;
}
