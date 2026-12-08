import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Subject } from '@/mocks/subjects';
import { fetchAttemptsByCode } from '@/lib/attemptsApi';
import type { Attempt } from '@/lib/quizStore';
import { reconcileAttempts } from '@/lib/scoreSync';

type AttemptResult = {
  attempts: Attempt[];
  loading: boolean;
  error: string;
  reload: () => void;
};

/**
 * 로그인한 쿠코드의 세부 업무 응시 기록을 서버에서만 가져온다.
 * 기기에 남은 기록은 섞지 않으므로, 다른 회원이 같은 기기를 써도 오답이 보이지 않는다.
 */
export default function useServerAttempts(code: string, subjects: Subject[]): AttemptResult {
  const [records, setRecords] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const trimmed = code.trim();
    if (!trimmed) {
      setRecords([]);
      setError('');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const list = await fetchAttemptsByCode(trimmed);
      setRecords(list);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : '응시 기록을 불러오지 못했어요.',
      );
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void load();
  }, [load]);

  // 출제 오류로 정답이 수정되었으면 현재 정답표 기준으로 다시 채점한다.
  const attempts = useMemo(() => reconcileAttempts(records, subjects), [records, subjects]);

  return { attempts, loading, error, reload: () => void load() };
}