import { useCallback, useEffect, useMemo, useState } from 'react';
import type { QuizQuestion, Subject } from '@/mocks/subjects';
import { fetchPracticalAnswerHistory, type PracticalAnswerRecord } from '@/lib/practicalApi';

export type PracticalWrongNote = {
  key: string;
  subject: Subject;
  question: QuizQuestion;
  selectedIndex: number;
  completedAt: string;
};

type Result = {
  notes: PracticalWrongNote[];
  attemptCount: number;
  loading: boolean;
  error: string;
  reload: () => void;
};

/**
 * 로그인한 쿠코드의 실전 테스트 오답만 모은다.
 * 기기에 남은 기록은 쓰지 않으므로 다른 회원의 오답이 섞이지 않는다.
 */
export default function usePracticalWrongNotes(
  code: string,
  subjects: Subject[],
): Result {
  const [records, setRecords] = useState<PracticalAnswerRecord[]>([]);
  const [attemptCount, setAttemptCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const trimmed = code.trim();
    if (!trimmed) {
      setRecords([]);
      setAttemptCount(0);
      setError('');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const history = await fetchPracticalAnswerHistory(trimmed);
      setRecords(history.records);
      setAttemptCount(history.attemptCount);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : '실전 테스트 기록을 불러오지 못했어요.',
      );
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void load();
  }, [load]);

  // 정답이 수정된 문항은 현재 정답표 기준으로 다시 판정한다.
  const notes = useMemo<PracticalWrongNote[]>(() => {
    const list: PracticalWrongNote[] = [];
    records.forEach((record) => {
      const [subjectId, questionId] = record.key.split('::');
      if (!subjectId || !questionId) return;
      const subject = subjects.find((item) => item.id === subjectId);
      if (!subject) return;
      const question = subject.questions.find((item) => item.id === questionId);
      if (!question) return;
      if (record.selectedIndex === question.answerIndex) return;
      list.push({
        key: record.key,
        subject,
        question,
        selectedIndex: record.selectedIndex,
        completedAt: record.completedAt,
      });
    });
    return list;
  }, [records, subjects]);

  return { notes, attemptCount, loading, error, reload: () => void load() };
}