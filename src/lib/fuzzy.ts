import {
  COURSES,
  SPECIALIZATIONS,
  SPECIALIZATION_MAP,
  type SpecializationCode,
} from "./curriculum";

export type FuzzyLabel = "LOW" | "MEDIUM" | "HIGH";

export interface FuzzySetDefinition {
  code: FuzzyLabel;
  labelId: string;
  shape: "TRAPEZOID" | "TRIANGLE";
  points: [number, number, number, number?];
}

/**
 * Parameter Himpunan Fuzzy Mamdani SI-PINAT (Profil 0-20-40 / 20-50-80 / 60-80-100):
 * - Rendah (LOW): Trapesium (0, 0, 20, 40)
 * - Sedang (MEDIUM): Segitiga (20, 50, 80)
 * - Tinggi (HIGH): Trapesium (60, 80, 100, 100)
 */
export const PROPOSAL_FUZZY_SETS: Record<FuzzyLabel, FuzzySetDefinition> = {
  LOW: { code: "LOW", labelId: "Rendah", shape: "TRAPEZOID", points: [0, 0, 20, 40] },
  MEDIUM: { code: "MEDIUM", labelId: "Sedang", shape: "TRIANGLE", points: [20, 50, 80] },
  HIGH: { code: "HIGH", labelId: "Tinggi", shape: "TRAPEZOID", points: [60, 80, 100, 100] },
};

export interface FuzzyRule {
  code: string;
  academic: FuzzyLabel;
  competency: FuzzyLabel;
  output: FuzzyLabel;
  description: string;
}

/**
 * 9 Aturan IF–THEN sesuai Proposal SI-PINAT (Tabel 4 & Tabel 5)
 */
export const PROPOSAL_FUZZY_RULES: FuzzyRule[] = [
  { code: "R1", academic: "LOW", competency: "LOW", output: "LOW", description: "Akademik Rendah AND Tes Rendah -> Kesesuaian Rendah" },
  { code: "R2", academic: "LOW", competency: "MEDIUM", output: "LOW", description: "Akademik Rendah AND Tes Sedang -> Kesesuaian Rendah" },
  { code: "R3", academic: "LOW", competency: "HIGH", output: "MEDIUM", description: "Akademik Rendah AND Tes Tinggi -> Kesesuaian Sedang" },
  { code: "R4", academic: "MEDIUM", competency: "LOW", output: "LOW", description: "Akademik Sedang AND Tes Rendah -> Kesesuaian Rendah" },
  { code: "R5", academic: "MEDIUM", competency: "MEDIUM", output: "MEDIUM", description: "Akademik Sedang AND Tes Sedang -> Kesesuaian Sedang" },
  { code: "R6", academic: "MEDIUM", competency: "HIGH", output: "HIGH", description: "Akademik Sedang AND Tes Tinggi -> Kesesuaian Tinggi" },
  { code: "R7", academic: "HIGH", competency: "LOW", output: "MEDIUM", description: "Akademik Tinggi AND Tes Rendah -> Kesesuaian Sedang" },
  { code: "R8", academic: "HIGH", competency: "MEDIUM", output: "HIGH", description: "Akademik Tinggi AND Tes Sedang -> Kesesuaian Tinggi" },
  { code: "R9", academic: "HIGH", competency: "HIGH", output: "HIGH", description: "Akademik Tinggi AND Tes Tinggi -> Kesesuaian Tinggi" },
];

export function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function membershipDegree(x: number, def: FuzzySetDefinition): number {
  if (!Number.isFinite(x)) throw new Error("Nilai input fuzzy tidak valid.");
  const [a, b, c, dRaw] = def.points;
  const d = def.shape === "TRAPEZOID" ? (dRaw ?? c) : c;
  if (x < a || x > d) return 0;

  if (def.shape === "TRIANGLE") {
    if (x === b) return 1;
    if (x < b) return b === a ? 1 : Math.max(0, Math.min(1, (x - a) / (b - a)));
    return c === b ? 1 : Math.max(0, Math.min(1, (c - x) / (c - b)));
  }

  if (x >= b && x <= c) return 1;
  if (x < b) return b === a ? 1 : Math.max(0, Math.min(1, (x - a) / (b - a)));
  return d === c ? 1 : Math.max(0, Math.min(1, (d - x) / (d - c)));
}

export interface RuleActivationTrace {
  ruleCode: string;
  academicSet: FuzzyLabel;
  competencySet: FuzzyLabel;
  outputSet: FuzzyLabel;
  academicDegree: number;
  competencyDegree: number;
  alpha: number;
  description: string;
}

export interface FuzzyCalculationTrace {
  academicInput: number;
  competencyInput: number;
  suitabilityScore: number;
  memberships: {
    academic: Record<FuzzyLabel, number>;
    competency: Record<FuzzyLabel, number>;
  };
  ruleActivations: RuleActivationTrace[];
  centroidNumerator: number;
  centroidDenominator: number;
  samplingStep: number;
  aggregatedCurve: {
    z: number[];
    mu: number[];
  };
}

/**
 * Mesin Inferensi Fuzzy Mamdani (MIN -> MAX -> Centroid)
 * Menghitung di grid z ∈ [0, 100] step 0.1 dan mengembalikan kurva teragregasi
 * (di-sample setiap 1.0 untuk visualisasi UI agar ringan).
 */
export function evaluateMamdani(
  academic: number,
  competency: number,
  samplingStep = 0.1
): FuzzyCalculationTrace {
  if (
    !Number.isFinite(academic) ||
    !Number.isFinite(competency) ||
    academic < 0 ||
    academic > 100 ||
    competency < 0 ||
    competency > 100
  ) {
    throw new Error("Skor masukan fuzzy harus berada dalam rentang 0 hingga 100.");
  }

  const acadDegrees: Record<FuzzyLabel, number> = {
    LOW: roundTo(membershipDegree(academic, PROPOSAL_FUZZY_SETS.LOW), 4),
    MEDIUM: roundTo(membershipDegree(academic, PROPOSAL_FUZZY_SETS.MEDIUM), 4),
    HIGH: roundTo(membershipDegree(academic, PROPOSAL_FUZZY_SETS.HIGH), 4),
  };

  const compDegrees: Record<FuzzyLabel, number> = {
    LOW: roundTo(membershipDegree(competency, PROPOSAL_FUZZY_SETS.LOW), 4),
    MEDIUM: roundTo(membershipDegree(competency, PROPOSAL_FUZZY_SETS.MEDIUM), 4),
    HIGH: roundTo(membershipDegree(competency, PROPOSAL_FUZZY_SETS.HIGH), 4),
  };

  const ruleActivations: RuleActivationTrace[] = PROPOSAL_FUZZY_RULES.map((rule) => {
    const da = membershipDegree(academic, PROPOSAL_FUZZY_SETS[rule.academic]);
    const dc = membershipDegree(competency, PROPOSAL_FUZZY_SETS[rule.competency]);
    const alpha = Math.min(da, dc);
    return {
      ruleCode: rule.code,
      academicSet: rule.academic,
      competencySet: rule.competency,
      outputSet: rule.output,
      academicDegree: roundTo(da, 4),
      competencyDegree: roundTo(dc, 4),
      alpha: roundTo(alpha, 4),
      description: rule.description,
    };
  });

  const maxAlphaByOutput: Record<FuzzyLabel, number> = { LOW: 0, MEDIUM: 0, HIGH: 0 };
  for (const act of ruleActivations) {
    maxAlphaByOutput[act.outputSet] = Math.max(maxAlphaByOutput[act.outputSet], act.alpha);
  }

  const stepsCount = Math.round(100 / samplingStep);
  const zGrid: number[] = [];
  const muGrid: number[] = [];

  for (let i = 0; i <= stepsCount; i++) {
    const z = roundTo(Math.min(100, i * samplingStep), 4);
    const muLow = Math.min(maxAlphaByOutput.LOW, membershipDegree(z, PROPOSAL_FUZZY_SETS.LOW));
    const muMed = Math.min(maxAlphaByOutput.MEDIUM, membershipDegree(z, PROPOSAL_FUZZY_SETS.MEDIUM));
    const muHigh = Math.min(maxAlphaByOutput.HIGH, membershipDegree(z, PROPOSAL_FUZZY_SETS.HIGH));
    zGrid.push(z);
    muGrid.push(Math.max(muLow, muMed, muHigh));
  }

  let area = 0;
  let moment = 0;
  for (let i = 0; i < zGrid.length - 1; i++) {
    const dx = zGrid[i + 1] - zGrid[i];
    const y0 = muGrid[i];
    const y1 = muGrid[i + 1];
    area += dx * ((y0 + y1) / 2);
    moment += dx * ((zGrid[i] * y0 + zGrid[i + 1] * y1) / 2);
  }

  if (area <= 0) {
    throw new Error("Centroid tidak terdefinisi karena seluruh aturan memiliki aktivasi nol.");
  }

  const zStar = roundTo(moment / area, 2);

  // Downsample curve setiap 1.0 poin (101 titik) untuk grafik UI yang ringan
  const chartZ: number[] = [];
  const chartMu: number[] = [];
  const stride = Math.max(1, Math.round(1 / samplingStep));
  for (let i = 0; i < zGrid.length; i += stride) {
    chartZ.push(roundTo(zGrid[i], 1));
    chartMu.push(roundTo(muGrid[i], 4));
  }
  if (chartZ[chartZ.length - 1] !== 100) {
    chartZ.push(100);
    chartMu.push(roundTo(muGrid[muGrid.length - 1], 4));
  }

  return {
    academicInput: roundTo(academic, 2),
    competencyInput: roundTo(competency, 2),
    suitabilityScore: zStar,
    memberships: {
      academic: acadDegrees,
      competency: compDegrees,
    },
    ruleActivations,
    centroidNumerator: roundTo(moment, 4),
    centroidDenominator: roundTo(area, 4),
    samplingStep,
    aggregatedCurve: {
      z: chartZ,
      mu: chartMu,
    },
  };
}

export function computeAcademicScoresByTrack(
  gradesByCourseCode: Record<string, number>
): Record<SpecializationCode, number> {
  const result = {} as Record<SpecializationCode, number>;

  for (const spec of SPECIALIZATIONS) {
    let weightedSum = 0;
    let weightTotal = 0;

    for (const course of COURSES) {
      const normalized = gradesByCourseCode[course.code];
      if (normalized === undefined) continue;
      const w = course.weights[spec.code];
      if (w > 0) {
        weightedSum += normalized * course.credits * w;
        weightTotal += course.credits * w;
      }
    }

    result[spec.code] = weightTotal > 0 ? roundTo(weightedSum / weightTotal, 2) : 0;
  }

  return result;
}

export interface SpecializationRecommendation {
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

export function computeFullRecommendations(
  gradesByCourseCode: Record<string, number>,
  competencyScores: Record<SpecializationCode, number>,
  preferredCode: SpecializationCode | null
): {
  recommendations: SpecializationRecommendation[];
  topCodes: SpecializationCode[];
  hasTie: boolean;
  preferenceStatus: "SANGAT_SESUAI" | "EVALUASI_MINAT" | "TANPA_PREFERENSI";
  gapToTop: number | null;
} {
  const academicScores = computeAcademicScoresByTrack(gradesByCourseCode);

  const raw: Omit<SpecializationRecommendation, "rankPosition">[] = SPECIALIZATIONS.map((spec) => {
    const academic = academicScores[spec.code];
    const competency = roundTo(competencyScores[spec.code] ?? 0, 2);
    const trace = evaluateMamdani(academic, competency);
    const activeRules = trace.ruleActivations.filter((r) => r.alpha > 0);
    const activeSummary = activeRules
      .map((r) => `${r.ruleCode} (${r.alpha.toFixed(2)})`)
      .join(", ");

    let advice = `Konsistensi nilai dan kompetensi Anda pada jalur ${spec.name} sudah baik.`;
    if (academic < 60 && competency >= 70) {
      advice = `Hasil tes ${spec.name} sudah kuat, namun nilai mata kuliah terkait masih perlu ditingkatkan (akademik ${academic.toFixed(2)}).`;
    } else if (academic >= 70 && competency < 60) {
      advice = `Nilai mata kuliah ${spec.name} sudah tinggi (${academic.toFixed(2)}), namun hasil tes kompetensinya masih rendah (${competency.toFixed(2)}).`;
    } else if (academic < 60 && competency < 60) {
      advice = `Nilai mata kuliah dan skor tes ${spec.name} masih rendah. Sebaiknya konsultasikan dengan Dosen PA sebelum memilih jalur ini.`;
    }

    return {
      specializationCode: spec.code,
      specializationName: spec.name,
      academicScore: academic,
      competencyScore: competency,
      suitabilityScore: trace.suitabilityScore,
      reason: `Skor akademik ${academic.toFixed(2)} dan skor tes ${competency.toFixed(2)} mengaktifkan aturan ${activeSummary} dengan nilai kesesuaian ${trace.suitabilityScore.toFixed(2)}%.`,
      advice,
      trace,
    };
  });

  raw.sort((a, b) => {
    if (Math.abs(b.suitabilityScore - a.suitabilityScore) > 0.005) {
      return b.suitabilityScore - a.suitabilityScore;
    }
    if (Math.abs(b.competencyScore - a.competencyScore) > 0.005) {
      return b.competencyScore - a.competencyScore;
    }
    if (Math.abs(b.academicScore - a.academicScore) > 0.005) {
      return b.academicScore - a.academicScore;
    }
    return a.specializationCode.localeCompare(b.specializationCode);
  });

  let currentRank = 1;
  const recommendations: SpecializationRecommendation[] = raw.map((item, idx) => {
    const prev = raw[idx - 1];
    const differsFromPrev =
      idx > 0 &&
      (Math.abs(prev.suitabilityScore - item.suitabilityScore) > 0.005 ||
        Math.abs(prev.competencyScore - item.competencyScore) > 0.005 ||
        Math.abs(prev.academicScore - item.academicScore) > 0.005);
    if (differsFromPrev) {
      currentRank = idx + 1;
    }
    return { ...item, rankPosition: currentRank };
  });

  const topCodes = recommendations
    .filter((r) => r.rankPosition === 1)
    .map((r) => r.specializationCode);

  const hasTie = topCodes.length > 1;

  let preferenceStatus: "SANGAT_SESUAI" | "EVALUASI_MINAT" | "TANPA_PREFERENSI" = "TANPA_PREFERENSI";
  let gapToTop: number | null = null;

  if (preferredCode && SPECIALIZATION_MAP[preferredCode]) {
    const preferredItem = recommendations.find((r) => r.specializationCode === preferredCode);
    if (preferredItem) {
      gapToTop = roundTo(recommendations[0].suitabilityScore - preferredItem.suitabilityScore, 2);
      preferenceStatus = preferredItem.rankPosition === 1 ? "SANGAT_SESUAI" : "EVALUASI_MINAT";
    }
  }

  return {
    recommendations,
    topCodes,
    hasTie,
    preferenceStatus,
    gapToTop,
  };
}
