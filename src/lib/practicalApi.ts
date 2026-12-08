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