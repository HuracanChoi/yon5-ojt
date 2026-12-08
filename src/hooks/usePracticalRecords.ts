import { useCallback, useEffect, useState } from 'react';
import { fetchPracticalRecords, type PracticalRecord } from '@/lib/practicalApi';

type ActionResult = {
  records: PracticalRecord[];
  loading: boolean;
  error: string;
  reload: () => void;
};

/** 로그인한 쿠코드의 실전 테스트 기록을 서버에서 가져온다. */
export default function usePracticalRecords(code: string, limit = 20): ActionResult {
  const [records, setRecords] = useState<PracticalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchPracticalRecords(code, limit);
      setRecords(list);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : '실전 테스트 기록을 불러오지 못했어요.',
      );
    } finally {
      setLoading(false);
    }
  }, [code, limit]);

  useEffect(() => {
    void load();
  }, [load]);

  return { records, loading, error, reload: () => void load() };
}