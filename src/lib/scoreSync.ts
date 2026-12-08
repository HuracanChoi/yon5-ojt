import { useEffect, useState } from 'react';
import type { Subject } from '@/mocks/subjects';
import { getAttempts, setAttempts as persistAttempts, type Attempt } from '@/lib/quizStore';
import {
  getPracticalAttempts,
  setPracticalAttempts as persistPracticalAttempts,
  type PracticalAttempt,
} from '@/lib/practical';

/**
 * 출제 오류로 문제의 정답이 바뀌면, 이미 저장된 응시 기록은
 * 제출 당시의 정답을 기준으로 남아 있어 점수가 어긋납니다.
 * 화면에 보여 주기 전에 현재 정답표로 다시 채점해 바로잡습니다.
 */
function collectAnswerIndex(subjects: Subject[]): Map<string, number> {
  const map = new Map<string, number>();
  subjects.forEach((subject) => {
    subject.questions.forEach((question) => {
      map.set(question.id, question.answerIndex);
    });
  });
  return map;
}

/** 세부 업무 응시 기록을 현재 정답 기준으로 다시 채점한다. */
export function reconcileAttempts(attempts: Attempt[], subjects: Subject[]): Attempt[] {
  const answerIndex = collectAnswerIndex(subjects);
  if (answerIndex.size === 0) return attempts;

  return attempts.map((attempt) => {
    let changed = false;
    const answers = attempt.answers.map((record) => {
      const correctIndex = answerIndex.get(record.questionId);
      // 삭제된 문제는 정답을 확인할 수 없으므로 제출 당시 판정을 그대로 둔다.
      if (correctIndex === undefined) return record;
      const isCorrect = record.selectedIndex === correctIndex;
      if (isCorrect === record.isCorrect) return record;
      changed = true;
      return { ...record, isCorrect };
    });

    if (!changed) return attempt;

    return {
      ...attempt,
      answers,
      score: answers.filter((record) => record.isCorrect).length,
    };
  });
}

/** 실전 테스트 기록을 현재 정답 기준으로 다시 채점한다. */
export function reconcilePracticalAttempts(
  attempts: PracticalAttempt[],
  subjects: Subject[],
): PracticalAttempt[] {
  const answerIndex = collectAnswerIndex(subjects);
  if (answerIndex.size === 0) return attempts;

  return attempts.map((attempt) => {
    const levelByKey = new Map(attempt.questions.map((item) => [item.key, item.level]));
    let changed = false;

    const answers = attempt.answers.map((record) => {
      const questionId = record.key.split('::')[1] ?? '';
      const correctIndex = answerIndex.get(questionId);
      if (correctIndex === undefined) return record;
      const isCorrect = record.selectedIndex === correctIndex;
      if (isCorrect === record.isCorrect) return record;
      changed = true;
      return { ...record, isCorrect };
    });

    if (!changed) return attempt;

    const correctKeys = new Set(
      answers.filter((record) => record.isCorrect).map((record) => record.key),
    );
    let basicScore = 0;
    let advancedScore = 0;
    attempt.questions.forEach((item) => {
      if (!correctKeys.has(item.key)) return;
      if (levelByKey.get(item.key) === 'advanced') advancedScore += 1;
      else basicScore += 1;
    });

    return {
      ...attempt,
      answers,
      score: correctKeys.size,
      basicScore,
      advancedScore,
    };
  });
}

/**
 * 이 기기에 저장된 세부 업무 응시 기록을 현재 정답 기준으로 맞춰 준다.
 * 바뀐 내용이 있으면 기기 저장소에도 다시 기록해, 이후 화면에서도 유지된다.
 */
export function useSyncedAttempts(subjects: Subject[]): Attempt[] {
  const [attempts, setLocalAttempts] = useState<Attempt[]>(() => getAttempts());

  useEffect(() => {
    const stored = getAttempts();
    const synced = reconcileAttempts(stored, subjects);
    if (synced.some((item, index) => item !== stored[index])) {
      persistAttempts(synced);
    }
    setLocalAttempts(synced);
  }, [subjects]);

  return attempts;
}

/** 이 기기에 저장된 실전 테스트 기록을 현재 정답 기준으로 맞춰 준다. */
export function useSyncedPracticalAttempts(subjects: Subject[]): PracticalAttempt[] {
  const [attempts, setLocalAttempts] = useState<PracticalAttempt[]>(() => getPracticalAttempts());

  useEffect(() => {
    const stored = getPracticalAttempts();
    const synced = reconcilePracticalAttempts(stored, subjects);
    if (synced.some((item, index) => item !== stored[index])) {
      persistPracticalAttempts(synced);
    }
    setLocalAttempts(synced);
  }, [subjects]);

  return attempts;
}