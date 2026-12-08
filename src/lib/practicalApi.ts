import { isBackendReady, supabase } from '@/lib/supabase';
import type { PracticalAttempt } from '@/lib/practical';
import type { Session } from '@/lib/quizStore';

export type PracticalRecord = {
  id: string;
  score: number;
  total: number;
  basicScore: number;
  basicTotal: number;
  advancedScore: number;
  advancedTotal: number;
  passed: boolean;
  createdAt: string;
};

type PracticalRow = {
  id: string;
  score: number | null;
  total: number | null;
  basic_score: number | null;
  basic_total: number | null;
  advanced_score: number | null;
  advanced_total: number | null;
  passed: boolean | null;
  created_at: string;
};

function toRecord(row: PracticalRow): PracticalRecord {
  return {
    id: row.id,
    score: Number(row.score ?? 0),
    total: Number(row.total ?? 0),
    basicScore: Number(row.basic_score ?? 0),
    basicTotal: Number(row.basic_total ?? 0),
    advancedScore: Number(row.advanced_score ?? 0),
    advancedTotal: Number(row.advanced_total ?? 0),
    passed: Boolean(row.passed),
    createdAt: row.created_at,
  };
}

/** 등록된 회원만 기록과 연결한다. 명단에 없는 쿠코드는 이름만 남긴다. */
async function findTraineeId(code: string): Promise<string | null> {
  const trimmed = code.trim();
  if (!trimmed) return null;
  const { data, error } = await supabase
    .from('trainees')
    .select('id')
    .eq('code', trimmed)
    .maybeSingle();
  if (error) throw error;
  return (data?.id as string | undefined) ?? null;
}

/**
 * 실전 테스트 결과를 서버에 남긴다.
 * 서버가 준비되지 않았거나 저장에 실패해도 응시 자체는 막지 않는다.
 */
export async function savePracticalAttemptToServer(
  session: Session | null,
  attempt: PracticalAttempt,
): Promise<boolean> {
  if (!isBackendReady) return false;

  const code = session?.code.trim() ?? '';
  const traineeId = code ? await findTraineeId(code) : null;

  const answers = attempt.answers.map((answer) => ({
    key: answer.key,
    selectedIndex: answer.selectedIndex,
    isCorrect: answer.isCorrect,
  }));

  const { error } = await supabase.from('practical_attempts').insert({
    trainee_id: traineeId,
    nickname: session?.nickname.trim() ?? '',
    code,
    score: attempt.score,
    total: attempt.total,
    basic_score: attempt.basicScore,
    basic_total: attempt.basicTotal,
    advanced_score: attempt.advancedScore,
    advanced_total: attempt.advancedTotal,
    passed: attempt.total > 0 && attempt.score / attempt.total >= 0.6,
    answers,
  });

  if (error) throw error;
  return true;
}

/** 한 쿠코드의 실전 테스트 기록을 최신순으로 가져온다. */
export async function fetchPracticalRecords(
  code: string,
  limit = 20,
): Promise<PracticalRecord[]> {
  if (!isBackendReady) return [];
  const trimmed = code.trim();
  if (!trimmed) return [];

  const { data, error } = await supabase
    .from('practical_attempts')
    .select(
      'id, score, total, basic_score, basic_total, advanced_score, advanced_total, passed, created_at',
    )
    .eq('code', trimmed)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return ((data ?? []) as PracticalRow[]).map(toRecord);
}

export type PracticalAnswerRecord = {
  /** `${subjectId}::${questionId}` 형태의 문항 식별자 */
  key: string;
  selectedIndex: number;
  completedAt: string;
};

export type PracticalAttemptPayload = {
  id: string;
  answers: { key: string; selectedIndex: number }[];
  createdAt: string;
};

type PracticalAttemptDetailRow = {
  id: string;
  answers: unknown;
  created_at: string;
};

function parseAttemptAnswers(value: unknown): { key: string; selectedIndex: number }[] {
  if (!Array.isArray(value)) return [];
  const list: { key: string; selectedIndex: number }[] = [];
  value.forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const item = entry as { key?: unknown; selectedIndex?: unknown };
    if (typeof item.key !== 'string' || !item.key) return;
    list.push({
      key: item.key,
      selectedIndex: typeof item.selectedIndex === 'number' ? item.selectedIndex : -1,
    });
  });
  return list;
}

/**
 * 한 쿠코드의 실전 테스트 응시 1건을 가져온다.
 * attemptId를 주면 그 응시를, 주지 않으면 가장 최근 응시를 가져온다.
 * 다른 회원의 기록이 섞이지 않도록 쿠코드 조건을 항상 함께 건다.
 */
export async function fetchPracticalAttempt(
  code: string,
  attemptId?: string,
): Promise<PracticalAttemptPayload | null> {
  if (!isBackendReady) return null;
  const trimmed = code.trim();
  if (!trimmed) return null;

  let query = supabase
    .from('practical_attempts')
    .select('id, answers, created_at')
    .eq('code', trimmed);

  if (attemptId) {
    query = query.eq('id', attemptId);
  }

  const { data, error } = await query
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const row = data as PracticalAttemptDetailRow;
  return {
    id: row.id,
    answers: parseAttemptAnswers(row.answers),
    createdAt: row.created_at,
  };
}

export type PracticalAnswerHistory = {
  /** 응시 횟수 */
  attemptCount: number;
  /** 문항별로 가장 최근 응시 1건만 남긴 기록 */
  records: PracticalAnswerRecord[];
};

type PracticalAnswerRow = {
  answers: unknown;
  created_at: string;
};

/**
 * 한 쿠코드의 실전 테스트 문항별 답안을 가져온다.
 * 같은 문항을 여러 번 응시했다면 가장 최근 응시의 답안만 남긴다.
 */
export async function fetchPracticalAnswerHistory(
  code: string,
  limit = 100,
): Promise<PracticalAnswerHistory> {
  if (!isBackendReady) return { attemptCount: 0, records: [] };
  const trimmed = code.trim();
  if (!trimmed) return { attemptCount: 0, records: [] };

  const { data, error } = await supabase
    .from('practical_attempts')
    .select('answers, created_at')
    .eq('code', trimmed)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;

  const rows = (data ?? []) as PracticalAnswerRow[];
  const seen = new Set<string>();
  const records: PracticalAnswerRecord[] = [];

  rows.forEach((row) => {
    if (!Array.isArray(row.answers)) return;
    row.answers.forEach((entry) => {
      if (!entry || typeof entry !== 'object') return;
      const item = entry as { key?: unknown; selectedIndex?: unknown };
      if (typeof item.key !== 'string' || !item.key || seen.has(item.key)) return;
      seen.add(item.key);
      records.push({
        key: item.key,
        selectedIndex: typeof item.selectedIndex === 'number' ? item.selectedIndex : -1,
        completedAt: row.created_at,
      });
    });
  });

  return { attemptCount: rows.length, records };
}