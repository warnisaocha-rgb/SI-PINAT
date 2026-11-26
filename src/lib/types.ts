import type { SpecializationCode } from "./curriculum";
import type { FuzzyCalculationTrace } from "./fuzzy";

export interface StudentProfile {
  nim: string;
  fullName: string;
  prodi: string;
  className: string | null;
  angkatan: number;
  semester: number;
  hasSeenOnboarding: boolean;
  preferredSpecializationCode: SpecializationCode | null;
  workflowStatus: "NOT_STARTED" | "GRADES_READY" | "TESTING" | "COMPLETED";
  testLocked: boolean;
  testCompletedAt: string | null;
  lastCalculatedAt: string | null;
}

export interface GradeItem {
  courseCode: string;
  letterGrade: string;
  gradePoints: number;
  normalizedScore: number;
  source: "MANUAL" | "EXCEL" | "PDF";
}

export interface LockedScoreItem {
  specializationCode: SpecializationCode;
  correctCount: number;
  totalQuestions: number;
  competencyScore: number;
}

export interface RecommendationItem {
  specializationCode: SpecializationCode;
  specializationName: string;
  academicScore: number;
  competencyScore: number;
  suitabilityScore: number;
  rankPosition: number;
  reason: string;
  advice: string;
  trace: FuzzyCalculationTrace;
}

export interface StudentDashboardPayload {
  student: StudentProfile;
  grades: GradeItem[];
  lockedTestScores: LockedScoreItem[];
  recommendations: RecommendationItem[];
  preferenceComparison: {
    preferredCode: SpecializationCode;
    preferredName: string;
    status: "SANGAT_SESUAI" | "EVALUASI_MINAT";
    gapToTop: number;
  } | null;
}
