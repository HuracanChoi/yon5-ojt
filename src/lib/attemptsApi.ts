import { isBackendReady, supabase } from '@/lib/supabase';
import type { Attempt, Session } from '@/lib/quizStore';

export type SavedAnswer = {
  questionId: string;
  selectedIndex: number;
  isCorrect: boolean;
};

/**
 * 관리자가 등록한 회원만 응시 기록과 연결한다.
 * 회원 명단은 관리자만 늘릴 수 있으므로 응시 과정에서 새로 만들지 않는다.
 */
async function findTraineeId(session: Session): Promise<string | null> {
  const code = session.code.trim();
  if (!code) return null;

  const { data, error } = await supabase
    .from('trainees')
    .select('id')
    .eq('code', code)
    .maybeSingle();

  if (error) throw error;
  return (data?.id as string | undefined) ?? null;
}

/**
 * 한 번의 응시 결과를 서버에 기록한다.
 * 서버가 연결되어 있지 않으면 아무 것도 하지 않고 false를 돌려준다.
 */
export async function saveAttemptToServer(
  session: Session,
  attempt: Attempt,
): Promise<boolean> {
  if (!isBackendReady) return false;

  const traineeId = await findTraineeId(session);

  const answers: SavedAnswer[] = attempt.answers.map((answer) => ({
    questionId: answer.questionId,
    selectedIndex: answer.selectedIndex,
    isCorrect: answer.isCorrect,
  }));

  const { error } = await supabase.from('quiz_attempts').insert({
    trainee_id: traineeId,
    nickname: session.nickname.trim(),
    code: session.code.trim(),
    subject_id: attempt.subjectId,
    score: attempt.score,
    total: attempt.total,
    answers,
  });

  if (error) throw error;
  return true;
}

export type ServerAttempt = {
  id: string;
  nickname: string;
  code: string;
  subjectId: string;
  score: number;
  total: number;
  createdAt: string;
};

type ServerAttemptRow = {
  id: string;
  nickname: string | null;
  code: string | null;
  subject_id: string;
  score: number;
  total: number;
  created_at: string;
};

/** 특정 쿠코드의 응시 기록을 최신순으로 가져온다. */
export async function fetchServerAttempts(code: string): Promise<ServerAttempt[]> {
  if (!isBackendReady) return [];

  const { data, error } = await supabase
    .from('quiz_attempts')
    .select('id, nickname, code, subject_id, score, total, created_at')
    .eq('code', code.trim())
    .order('created_at', { ascending: false });

  if (error) throw error;

  return ((data ?? []) as ServerAttemptRow[]).map((row) => ({
    id: row.id,
    nickname: row.nickname ?? '',
    code: row.code ?? '',
    subjectId: row.subject_id,
    score: row.score,
    total: row.total,
    createdAt: row.created_at,
  }));
}

type AttemptRow = {
  id: string;
  subject_id: string;
  score: number | null;
  total: number | null;
  answers: unknown;
  created_at: string;
};

function toAnswerRecords(value: unknown): SavedAnswer[] {
  if (!Array.isArray(value)) return [];
  const list: SavedAnswer[] = [];
  value.forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const record = entry as {
      questionId?: unknown;
      selectedIndex?: unknown;
      isCorrect?: unknown;
    };
    if (typeof record.questionId !== 'string') return;
    list.push({
      questionId: record.questionId,
      selectedIndex: typeof record.selectedIndex === 'number' ? record.selectedIndex : -1,
      isCorrect: Boolean(record.isCorrect),
    });
  });
  return list;
}

/**
 * 한 쿠코드의 세부 업무 응시 기록을 서버에서 가져온다.
 * 같은 세부 업무는 가장 최근 응시 1건만 남겨, "다시 풀면 최근 점수로 갱신" 규칙을 유지한다.
 */
export async function fetchAttemptsByCode(code: string): Promise<Attempt[]> {
  if (!isBackendReady) return [];
  const trimmed = code.trim();
  if (!trimmed) return [];

  const { data, error } = await supabase
    .from('quiz_attempts')
    .select('id, subject_id, score, total, answers, created_at')
    .eq('code', trimmed)
    .order('created_at', { ascending: false })
    .limit(500);

  if (error) throw error;

  const latest = new Map<string, Attempt>();
  (data ?? []).forEach((entry) => {
    const row = entry as AttemptRow;
    if (!row.subject_id || latest.has(row.subject_id)) return;
    latest.set(row.subject_id, {
      subjectId: row.subject_id,
      score: Number(row.score ?? 0),
      total: Number(row.total ?? 0),
      answers: toAnswerRecords(row.answers),
      completedAt: row.created_at,
    });
  });

  return Array.from(latest.values());
}