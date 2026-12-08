import type { PracticalAttempt } from '@/lib/practical';
import type { Session } from '@/lib/quizStore';
import { getLocalPracticalRecords } from '@/lib/localStore';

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

export async function savePracticalAttemptToServer(
  _session: Session | null,
  _attempt: PracticalAttempt,
): Promise<boolean> {
  // 사내 정적 배포 모드: 브라우저 로컬 저장소(savePracticalAttempt)에 자동 보관됨
  return false;
}

export async function fetchPracticalRecords(
  _code: string,
  limit = 20,
): Promise<PracticalRecord[]> {
  return getLocalPracticalRecords().slice(0, limit);
}
