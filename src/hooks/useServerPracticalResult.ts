import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Subject } from '@/mocks/subjects';
import {
  collectPracticalQuestions,
  type PracticalAnswer,
  type PracticalAttempt,
} from '@/lib/practical';
import { fetchPracticalAttempt, type PracticalAttemptPayload } from '@/lib/practicalApi';

type Result = {
  attempt: PracticalAttempt | null;
  loading: boolean;
  error: string;
  reload: () => void;
};

/**
 * 로그인한 쿠코드의 실전 테스트 응시 1건을 서버에서 가져와 결과 화면으로 재구성한다.
 * 기기에 남은 기록은 쓰지 않으므로, 같은 기기를 쓰는 다른 회원의 결과가 보이지 않는다.
 * 채점은 제출 당시 값이 아니라 현재 문제 데이터의 정답 기준으로 다시 계산한다.
 */
export default function useServerPracticalResult(
  code: string,
  subjects: Subject[],
  attemptId?: string,
): Result {
  const [payload, setPayload] = useState<PracticalAttemptPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const trimmed = code.trim();
    if (!trimmed) {
      setPayload(null);
      setError('');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const next = await fetchPracticalAttempt(trimmed, attemptId);
      setPayload(next);
    } catch (loadError) {
      setPayload(null);
      setError(
        loadError instanceof Error
          ? loadError.message
          : '실전 테스트 결과를 불러오지 못했어요.',
      );
    } finally {
      setLoading(false);
    }
  }, [code, attemptId]);

  useEffect(() => {
    void load();
  }, [load]);

  const attempt = useMemo<PracticalAttempt | null>(() => {
    if (!payload) return null;

    const byKey = new Map(
      collectPracticalQuestions(subjects).map((item) => [item.key, item] as const),
    );

    const questions: PracticalAttempt['questions'] = [];
    const answers: PracticalAnswer[] = [];

    payload.answers.forEach((record) => {
      const item = byKey.get(record.key);
      // 삭제된 문제는 정답을 확인할 수 없으므로 결과에서 제외한다.
      if (!item) return;
      questions.push(item);
      answers.push({
        key: record.key,
        selectedIndex: record.selectedIndex,
        isCorrect: record.selectedIndex === item.question.answerIndex,
      });
    });

    if (questions.length === 0) return null;

    const correctKeys = new Set(
      answers.filter((answer) => answer.isCorrect).map((answer) => answer.key),
    );
    const basicQuestions = questions.filter((item) => item.level === 'basic');
    const advancedQuestions = questions.filter((item) => item.level === 'advanced');

    return {
      id: payload.id,
      score: correctKeys.size,
      total: questions.length,
      basicTotal: basicQuestions.length,
      basicScore: basicQuestions.filter((item) => correctKeys.has(item.key)).length,
      advancedTotal: advancedQuestions.length,
      advancedScore: advancedQuestions.filter((item) => correctKeys.has(item.key)).length,
      answers,
      questions,
      completedAt: payload.createdAt,
    };
  }, [payload, subjects]);

  return { attempt, loading, error, reload: () => void load() };
}