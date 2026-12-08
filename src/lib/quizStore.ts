export type Session = {
  nickname: string;
  code: string;
  loggedInAt: string;
};

type StoredSession = {
  nickname?: string;
  code?: string;
  name?: string;
  phone?: string;
  loggedInAt?: string;
};

export type AnswerRecord = {
  questionId: string;
  selectedIndex: number;
  isCorrect: boolean;
};

export type Attempt = {
  subjectId: string;
  score: number;
  total: number;
  answers: AnswerRecord[];
  completedAt: string;
};

const SESSION_KEY = "ojt-session-v1";
const ATTEMPT_KEY = "ojt-attempts-v2";

export function getSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    // 이전 버전(name/phone)으로 저장된 세션도 그대로 이어서 사용합니다.
    const nickname = (parsed?.nickname ?? parsed?.name ?? '').trim();
    const code = (parsed?.code ?? parsed?.phone ?? '').trim();
    if (!nickname || !code) return null;
    return {
      nickname,
      code,
      loggedInAt: parsed?.loggedInAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveSession(nickname: string, code: string): Session {
  const session: Session = {
    nickname: nickname.trim(),
    code: code.trim(),
    loggedInAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // 저장 공간을 쓸 수 없는 환경에서는 세션만 유지합니다.
  }
  return session;
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // noop
  }
}

export function getAttempts(): Attempt[] {
  try {
    const raw = localStorage.getItem(ATTEMPT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Attempt[];
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function getAttemptBySubject(subjectId: string): Attempt | null {
  return getAttempts().find((attempt) => attempt.subjectId === subjectId) ?? null;
}

export function saveAttempt(attempt: Attempt): Attempt[] {
  const others = getAttempts().filter((item) => item.subjectId !== attempt.subjectId);
  const next = [...others, attempt];
  try {
    localStorage.setItem(ATTEMPT_KEY, JSON.stringify(next));
  } catch {
    // noop
  }
  return next;
}

export function setAttempts(list: Attempt[]): void {
  try {
    localStorage.setItem(ATTEMPT_KEY, JSON.stringify(list));
  } catch {
    // noop
  }
}

export function resetAttempts(): void {
  try {
    localStorage.removeItem(ATTEMPT_KEY);
  } catch {
    // noop
  }
}

// 쿠코드는 영문·숫자 구분 없이 입력할 수 있고, 2자 이상이면 유효합니다.
export function isValidCode(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length >= 2 && !/\s{2,}/.test(trimmed);
}

export function formatCompletedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const hours = `${date.getHours()}`.padStart(2, "0");
  const minutes = `${date.getMinutes()}`.padStart(2, "0");
  return `${month}.${day} ${hours}:${minutes}`;
}