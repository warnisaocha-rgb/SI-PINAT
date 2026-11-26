export type SpecializationCode = "ES-01" | "SC-02" | "JDF-03";

export interface SpecializationInfo {
  code: SpecializationCode;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  careerFocus: string[];
  accentColor: string;
}

export const SPECIALIZATIONS: SpecializationInfo[] = [
  {
    code: "ES-01",
    name: "Embedded System",
    shortName: "Embedded",
    tagline: "Perangkat Keras, Mikrokontroler & IoT",
    description:
      "Berfokus pada perancangan sistem tertanam, elektronika digital, mikrokontroler, RTOS, antarmuka sensor-aktuator, serta integrasi Internet of Things.",
    careerFocus: [
      "Embedded Firmware Engineer",
      "IoT Hardware Architect",
      "Robotics & Control Developer",
    ],
    accentColor: "#011E60",
  },
  {
    code: "SC-02",
    name: "Sistem Cerdas",
    shortName: "Sistem Cerdas",
    tagline: "Kecerdasan Buatan, Data & Algoritme",
    description:
      "Berfokus pada pembelajaran mesin, logika fuzzy, pengolahan citra/pola, pemodelan matematis, dan sistem pendukung keputusan berbasis data.",
    careerFocus: [
      "Machine Learning Engineer",
      "AI / Data Scientist",
      "Intelligent Decision Systems Developer",
    ],
    accentColor: "#6A7FC0",
  },
  {
    code: "JDF-03",
    name: "Jaringan & Digital Forensik",
    shortName: "Jaringan & Forensik",
    tagline: "Infrastruktur Jaringan, Keamanan & Forensik",
    description:
      "Berfokus pada arsitektur jaringan komputer, sistem operasi, kriptografi, keamanan informasi/aplikasi, serta investigasi bukti digital.",
    careerFocus: [
      "Network Security Engineer",
      "Digital Forensics Analyst",
      "Cybersecurity & Infrastructure Specialist",
    ],
    accentColor: "#B38000",
  },
];

export const SPECIALIZATION_MAP: Record<SpecializationCode, SpecializationInfo> = {
  "ES-01": SPECIALIZATIONS[0],
  "SC-02": SPECIALIZATIONS[1],
  "JDF-03": SPECIALIZATIONS[2],
};

export interface GradeConversion {
  letter: string;
  points: number;
  normalized: number;
  passing: boolean;
}

/**
 * Konversi resmi nilai huruf UNM 12 tingkat mengacu pada
 * Peraturan Rektor UNM Nomor 2 Tahun 2025 Pasal 37 ayat (6) & (7).
 * Nilai C-, D+, D, D-, dan E dinyatakan tidak lulus.
 */
export const UNM_GRADE_CONVERSIONS: GradeConversion[] = [
  { letter: "A", points: 4.0, normalized: 100.0, passing: true },
  { letter: "A-", points: 3.75, normalized: 93.75, passing: true },
  { letter: "B+", points: 3.25, normalized: 81.25, passing: true },
  { letter: "B", points: 3.0, normalized: 75.0, passing: true },
  { letter: "B-", points: 2.75, normalized: 68.75, passing: true },
  { letter: "C+", points: 2.25, normalized: 56.25, passing: true },
  { letter: "C", points: 2.0, normalized: 50.0, passing: true },
  { letter: "C-", points: 1.75, normalized: 43.75, passing: false },
  { letter: "D+", points: 1.25, normalized: 31.25, passing: false },
  { letter: "D", points: 1.0, normalized: 25.0, passing: false },
  { letter: "D-", points: 0.75, normalized: 18.75, passing: false },
  { letter: "E", points: 0.0, normalized: 0.0, passing: false },
];

export const GRADE_MAP: Record<string, GradeConversion> = Object.fromEntries(
  UNM_GRADE_CONVERSIONS.map((item) => [item.letter, item])
);

export function normalizeLetterGrade(raw: string): GradeConversion | null {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/\u2212|\u2013|\u2014/g, "-")
    .replace(/\s+/g, "");
  return GRADE_MAP[cleaned] ?? null;
}

export interface CourseMaster {
  no: number;
  code: string;
  aliases?: string[];
  name: string;
  semester: 1 | 2 | 3 | 4;
  credits: number;
  weights: Record<SpecializationCode, number>;
}

/**
 * Katalog 32 Mata Kuliah Teknik Komputer UNM Semester 1–4 (90 SKS)
 * Kode & SKS mengikuti Buku Panduan ACO JTIK UNM Vol. 8,
 * Bobot relevansi (0.1 - 1.0) mengikuti Tabel 3 Proposal SI-PINAT.
 */
export const COURSES: CourseMaster[] = [
  // Semester 1 (22 SKS)
  { no: 1, code: "21B01C105", name: "Pendidikan Pancasila", semester: 1, credits: 2, weights: { "ES-01": 0.1, "SC-02": 0.1, "JDF-03": 0.1 } },
  { no: 2, code: "21B01C104", name: "Aljabar Linear I", semester: 1, credits: 3, weights: { "ES-01": 0.6, "SC-02": 0.9, "JDF-03": 0.5 } },
  { no: 3, code: "21B01C103", name: "Bahasa Indonesia", semester: 1, credits: 2, weights: { "ES-01": 0.1, "SC-02": 0.1, "JDF-03": 0.1 } },
  { no: 4, code: "21B01C108", name: "Sistem Digital", semester: 1, credits: 3, weights: { "ES-01": 1.0, "SC-02": 0.5, "JDF-03": 0.6 } },
  { no: 5, code: "21B01C102", name: "Algoritme & Pemrograman Dasar", semester: 1, credits: 3, weights: { "ES-01": 0.8, "SC-02": 0.9, "JDF-03": 0.8 } },
  { no: 6, code: "21B01C107", name: "Bahasa Inggris", semester: 1, credits: 3, weights: { "ES-01": 0.2, "SC-02": 0.2, "JDF-03": 0.2 } },
  { no: 7, code: "21B10C101", aliases: ["21B01C101"], name: "Rangkaian Elektronika", semester: 1, credits: 3, weights: { "ES-01": 1.0, "SC-02": 0.3, "JDF-03": 0.5 } },
  { no: 8, code: "21B01C106", name: "Pengantar Teknik Komputer", semester: 1, credits: 3, weights: { "ES-01": 0.5, "SC-02": 0.5, "JDF-03": 0.5 } },

  // Semester 2 (22 SKS)
  { no: 9, code: "21B01C202", name: "Aljabar Linear II", semester: 2, credits: 3, weights: { "ES-01": 0.5, "SC-02": 0.9, "JDF-03": 0.5 } },
  { no: 10, code: "21B01C207", name: "Sistem Operasi", semester: 2, credits: 3, weights: { "ES-01": 0.7, "SC-02": 0.6, "JDF-03": 0.9 } },
  { no: 11, code: "21B01C201", name: "Arsitektur & Organisasi Komputer", semester: 2, credits: 3, weights: { "ES-01": 1.0, "SC-02": 0.5, "JDF-03": 0.7 } },
  { no: 12, code: "21B01C206", name: "Basis Data + Lab", semester: 2, credits: 3, weights: { "ES-01": 0.4, "SC-02": 0.9, "JDF-03": 0.7 } },
  { no: 13, code: "21B01C205", name: "Pendidikan Agama", semester: 2, credits: 2, weights: { "ES-01": 0.1, "SC-02": 0.1, "JDF-03": 0.1 } },
  { no: 14, code: "21B01C204", name: "Struktur Data + Lab", semester: 2, credits: 3, weights: { "ES-01": 0.7, "SC-02": 1.0, "JDF-03": 0.7 } },
  { no: 15, code: "21B01C203", name: "Pendidikan Kewarganegaraan", semester: 2, credits: 2, weights: { "ES-01": 0.1, "SC-02": 0.1, "JDF-03": 0.1 } },
  { no: 16, code: "21B01C208", name: "Jaringan Komputer + Lab", semester: 2, credits: 3, weights: { "ES-01": 0.6, "SC-02": 0.5, "JDF-03": 1.0 } },

  // Semester 3 (23 SKS)
  { no: 17, code: "21B01C305", name: "Inovasi Teknologi", semester: 3, credits: 2, weights: { "ES-01": 0.5, "SC-02": 0.5, "JDF-03": 0.5 } },
  { no: 18, code: "21B01C304", name: "Matematika Diskrit", semester: 3, credits: 3, weights: { "ES-01": 0.6, "SC-02": 0.9, "JDF-03": 0.8 } },
  { no: 19, code: "21B01C303", name: "Analisis & Desain Algoritme", semester: 3, credits: 3, weights: { "ES-01": 0.7, "SC-02": 1.0, "JDF-03": 0.7 } },
  { no: 20, code: "21B01C308", name: "Desain Antarmuka Pengguna", semester: 3, credits: 3, weights: { "ES-01": 0.4, "SC-02": 0.7, "JDF-03": 0.5 } },
  { no: 21, code: "21B01C302", name: "Sistem Mikroprosesor + Lab", semester: 3, credits: 3, weights: { "ES-01": 1.0, "SC-02": 0.4, "JDF-03": 0.6 } },
  { no: 22, code: "21B01C307", name: "Pemrograman Web", semester: 3, credits: 3, weights: { "ES-01": 0.4, "SC-02": 0.7, "JDF-03": 0.8 } },
  { no: 23, code: "21B01C301", name: "Pemrograman Lanjut", semester: 3, credits: 3, weights: { "ES-01": 0.7, "SC-02": 0.9, "JDF-03": 0.7 } },
  { no: 24, code: "21B01C306", name: "Kecerdasan Buatan", semester: 3, credits: 3, weights: { "ES-01": 0.6, "SC-02": 1.0, "JDF-03": 0.6 } },

  // Semester 4 (23 SKS)
  { no: 25, code: "21B01C402", name: "Statistik & Probabilitas", semester: 4, credits: 3, weights: { "ES-01": 0.5, "SC-02": 1.0, "JDF-03": 0.6 } },
  { no: 26, code: "21B01C407", name: "Pemrograman Mobile", semester: 4, credits: 3, weights: { "ES-01": 0.6, "SC-02": 0.7, "JDF-03": 0.6 } },
  { no: 27, code: "21B01C401", name: "Etika Profesi", semester: 4, credits: 2, weights: { "ES-01": 0.1, "SC-02": 0.1, "JDF-03": 0.1 } },
  { no: 28, code: "21B01C406", name: "Rekayasa Perangkat Lunak", semester: 4, credits: 3, weights: { "ES-01": 0.6, "SC-02": 0.9, "JDF-03": 0.7 } },
  { no: 29, code: "21B01C405", name: "Internet of Things (IoT)", semester: 4, credits: 3, weights: { "ES-01": 1.0, "SC-02": 0.7, "JDF-03": 0.9 } },
  { no: 30, code: "21B01C404", name: "Keamanan Informasi", semester: 4, credits: 3, weights: { "ES-01": 0.5, "SC-02": 0.6, "JDF-03": 1.0 } },
  { no: 31, code: "21B01C403", name: "Pemodelan & Metode Numerik", semester: 4, credits: 3, weights: { "ES-01": 0.7, "SC-02": 0.9, "JDF-03": 0.5 } },
  { no: 32, code: "21B01C408", name: "Logika Fuzzy", semester: 4, credits: 3, weights: { "ES-01": 0.7, "SC-02": 1.0, "JDF-03": 0.5 } },
];

export const COURSE_BY_CODE: Map<string, CourseMaster> = (() => {
  const map = new Map<string, CourseMaster>();
  for (const c of COURSES) {
    map.set(c.code.toUpperCase(), c);
    for (const alias of c.aliases ?? []) {
      map.set(alias.toUpperCase(), c);
    }
  }
  return map;
})();

export function normalizeCourseNameText(name: string): string {
  return name
    .toLowerCase()
    .replace(/\+\s*lab/g, "")
    .replace(/\(iot\)/g, "iot")
    .replace(/&/g, " dan ")
    .replace(/mikroprosessor/g, "mikroprosesor")
    .replace(/algoritma/g, "algoritme")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
