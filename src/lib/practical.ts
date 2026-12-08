import type { QuizQuestion, Subject } from '@/mocks/subjects';
import type { CourseLevel } from '@/lib/courses';

/** 실전 테스트 문항 수 */
export const PRACTICAL_TOTAL = 25;
/** 기본 세부 업무 비중 60% */
export const PRACTICAL_BASIC_COUNT = 15;
/** 심화 세부 업무 비중 40% */
export const PRACTICAL_ADVANCED_COUNT = 10;
/** 합격 기준 점수 */
export const PRACTICAL_PASS_SCORE = 60;

export type PracticalQuestion = {
  key: string;
  subjectId: string;
  subjectTitle: string;
  course: string;
  level: CourseLevel;
  question: QuizQuestion;
};

export type PracticalSet = {
  id: string;
  createdAt: string;
  questions: PracticalQuestion[];
};

export type PracticalAnswer = {
  key: string;
  selectedIndex: number;
  isCorrect: boolean;
};

export type PracticalAttempt = {
  id: string;
  score: number;
  total: number;
  basicTotal: number;
  basicScore: number;
  advancedTotal: number;
  advancedScore: number;
  answers: PracticalAnswer[];
  questions: PracticalQuestion[];
  completedAt: string;
};

const SET_KEY = 'ojt-practical-set-v1';
const ATTEMPT_KEY = 'ojt-practical-attempts-v1';

function shuffle<T>(list: T[]): T[] {
  const copy = [...list];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[target]] = [copy[target], copy[index]];
  }
  return copy;
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** 등록된 모든 문제를 세부 업무·과정 정보와 함께 펼친다. */
export function collectPracticalQuestions(subjects: Subject[]): PracticalQuestion[] {
  const list: PracticalQuestion[] = [];
  subjects.forEach((subject) => {
    subject.questions.forEach((question) => {
      list.push({
        key: `${subject.id}::${question.id}`,
        subjectId: subject.id,
        subjectTitle: subject.shortTitle || subject.title,
        course: subject.category,
        level: subject.level,
        question,
      });
    });
  });
  return list;
}

export function countRegisteredQuestions(subjects: Subject[]): number {
  return subjects.reduce((sum, subject) => sum + subject.questions.length, 0);
}

/**
 * 기본 15문항 · 심화 10문항을 무작위로 뽑는다.
 * 한쪽 문제가 부족하면 다른 쪽 문제로 채워 항상 최대 25문항을 구성한다.
 */
export function buildPracticalSet(subjects: Subject[]): PracticalSet {
  const all = collectPracticalQuestions(subjects);
  const basic = all.filter((item) => item.level === 'basic');
  const advanced = all.filter((item) => item.level === 'advanced');

  const basicPick = shuffle(basic).slice(0, PRACTICAL_BASIC_COUNT);
  const advancedPick = shuffle(advanced).slice(
    0,
    Math.min(PRACTICAL_ADVANCED_COUNT, Math.max(0, PRACTICAL_TOTAL - basicPick.length)),
  );

  const picked = [...basicPick, ...advancedPick];

  if (picked.length < PRACTICAL_TOTAL) {
    const usedKeys = new Set(picked.map((item) => item.key));
    const rest = shuffle(all.filter((item) => !usedKeys.has(item.key)));
    picked.push(...rest.slice(0, PRACTICAL_TOTAL - picked.length));
  }

  return {
    id: createId('practical-set'),
    createdAt: new Date().toISOString(),
    questions: shuffle(picked),
  };
}

/** 새로고침해도 같은 문제로 이어서 풀 수 있도록 진행 중인 세트를 보관한다. */
export function savePracticalSet(set: PracticalSet): void {
  try {
    sessionStorage.setItem(SET_KEY, JSON.stringify(set));
  } catch {
    // 저장할 수 없는 환경에서는 화면 상태만 유지한다.
  }
}

export function loadPracticalSet(): PracticalSet | null {
  try {
    const raw = sessionStorage.getItem(SET_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PracticalSet;
    if (!parsed?.questions?.length) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearPracticalSet(): void {
  try {
    sessionStorage.removeItem(SET_KEY);
  } catch {
    // noop
  }
}

export function getPracticalAttempts(): PracticalAttempt[] {
  try {
    const raw = localStorage.getItem(ATTEMPT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PracticalAttempt[];
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function savePracticalAttempt(attempt: PracticalAttempt): PracticalAttempt[] {
  const others = getPracticalAttempts().filter((item) => item.id !== attempt.id);
  const next = [attempt, ...others].slice(0, 20);
  try {
    localStorage.setItem(ATTEMPT_KEY, JSON.stringify(next));
  } catch {
    // noop
  }
  return next;
}

export function setPracticalAttempts(list: PracticalAttempt[]): void {
  try {
    localStorage.setItem(ATTEMPT_KEY, JSON.stringify(list));
  } catch {
    // noop
  }
}

export function toPracticalAttempt(
  set: PracticalSet,
  answers: Record<string, number>,
): PracticalAttempt {
  const records: PracticalAnswer[] = set.questions.map((item) => {
    const picked = answers[item.key];
    return {
      key: item.key,
      selectedIndex: picked === undefined ? -1 : picked,
      isCorrect: picked === item.question.answerIndex,
    };
  });

  const score = records.filter((record) => record.isCorrect).length;
  const basicQuestions = set.questions.filter((item) => item.level === 'basic');
  const advancedQuestions = set.questions.filter((item) => item.level === 'advanced');
  const correctKeys = new Set(records.filter((record) => record.isCorrect).map((r) => r.key));

  return {
    id: createId('practical-attempt'),
    score,
    total: set.questions.length,
    basicTotal: basicQuestions.length,
    basicScore: basicQuestions.filter((item) => correctKeys.has(item.key)).length,
    advancedTotal: advancedQuestions.length,
    advancedScore: advancedQuestions.filter((item) => correctKeys.has(item.key)).length,
    answers: records,
    questions: set.questions,
    completedAt: new Date().toISOString(),
  };
}