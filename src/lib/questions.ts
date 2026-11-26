import questionsJson from "../data/questions_references.json";
import type { SpecializationCode } from "./curriculum";

export interface QuestionBankItem {
  code: string;
  specialization_code: SpecializationCode;
  topic: string;
  level: string;
  prompt: string;
  options: [string, string, string, string];
  answer: "A" | "B" | "C" | "D";
  explanation: string;
}

const QUESTIONS = questionsJson.questions as unknown as QuestionBankItem[];

export const QUESTION_BANK: QuestionBankItem[] = QUESTIONS;

export const QUESTION_BY_CODE: Map<string, QuestionBankItem> = new Map(
  QUESTIONS.map((q) => [q.code, q])
);

export function answerLetterToIndex(letter: "A" | "B" | "C" | "D"): number {
  return ["A", "B", "C", "D"].indexOf(letter);
}

/**
 * Fisher-Yates shuffle returning a new array.
 */
export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Menghasilkan paket 30 soal yang urutan soal DAN urutan opsi (A/B/C/D)
 * diacak khusus untuk akun tersebut.
 */
export function generateRandomizedTestPacket(): Array<{
  orderNo: number;
  questionCode: string;
  specializationCode: SpecializationCode;
  optionOrder: [number, number, number, number];
}> {
  const shuffledQuestions = shuffleArray(QUESTIONS);
  return shuffledQuestions.map((q, index) => ({
    orderNo: index + 1,
    questionCode: q.code,
    specializationCode: q.specialization_code,
    optionOrder: shuffleArray([0, 1, 2, 3]) as [number, number, number, number],
  }));
}

/**
 * Memilih indeks soal berikutnya yang belum terjawab setelah `fromIdx`.
 * Jika seluruh soal setelah `fromIdx` sudah terisi, melompat ke soal belum terjawab paling atas (indeks 0..fromIdx-1).
 * Mengembalikan -1 jika semua soal sudah terjawab.
 */
export function pickNextUnansweredQuestionIndex(
  items: ReadonlyArray<{ selectedDisplayIndex: number | null }>,
  fromIdx: number
): number {
  for (let i = fromIdx + 1; i < items.length; i++) {
    if (items[i].selectedDisplayIndex === null) return i;
  }
  for (let i = 0; i < fromIdx; i++) {
    if (items[i].selectedDisplayIndex === null) return i;
  }
  return -1;
}
