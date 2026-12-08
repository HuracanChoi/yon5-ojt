import type { Session } from '@/lib/quizStore';
import { getLocalReports, getLocalSubjects, saveLocalReports } from '@/lib/localStore';

export type ReportReason = 'typo' | 'answer' | 'image' | 'etc';

export const REPORT_REASONS: Array<{ value: ReportReason; label: string }> = [
  { value: 'typo', label: '오타 · 문장이 이상해요' },
  { value: 'answer', label: '정답이 잘못된 것 같아요' },
  { value: 'image', label: '이미지가 잘못되었거나 안 보여요' },
  { value: 'etc', label: '기타 (직접 입력)' },
];

type ReportInput = {
  questionId: string;
  subjectId: string;
  reason: ReportReason;
  detail: string;
};

export type QuestionReport = {
  id: string;
  questionId: string;
  subjectId: string;
  subjectTitle: string;
  subjectCategory: string;
  reason: string;
  detail: string;
  reporterNickname: string;
  reporterCode: string;
  status: 'open' | 'resolved';
  createdAt: string;
  resolvedAt: string;
  questionText: string;
  choices: string[];
  answerIndex: number;
  explanation: string;
  questionExists: boolean;
};

export async function reportQuestion(session: Session | null, input: ReportInput): Promise<void> {
  const subjects = getLocalSubjects();
  const subject = subjects.find((s) => s.id === input.subjectId);
  const question = subject?.questions.find((q) => q.id === input.questionId);
  const reports = getLocalReports();
  const next: QuestionReport = {
    id: `report-${Date.now()}`,
    questionId: input.questionId,
    subjectId: input.subjectId,
    subjectTitle: subject?.title ?? '알 수 없는 세부 업무',
    subjectCategory: subject?.category ?? '공통',
    reason: input.reason,
    detail: input.detail,
    reporterNickname: session?.nickname ?? '응시자',
    reporterCode: session?.code ?? '',
    status: 'open',
    createdAt: new Date().toISOString(),
    resolvedAt: '',
    questionText: question?.question ?? '',
    choices: question?.options ?? [],
    answerIndex: question?.answerIndex ?? 0,
    explanation: question?.explanation ?? '',
    questionExists: Boolean(question),
  };
  saveLocalReports([next, ...reports]);
}

export async function fetchReports(_code: string): Promise<QuestionReport[]> {
  return getLocalReports();
}

export async function updateReportStatus(
  _code: string,
  id: string,
  status: 'open' | 'resolved',
): Promise<void> {
  const list = getLocalReports().map((item) =>
    item.id === id
      ? { ...item, status, resolvedAt: status === 'resolved' ? new Date().toISOString() : '' }
      : item,
  );
  saveLocalReports(list);
}

export async function deleteReport(_code: string, id: string): Promise<void> {
  saveLocalReports(getLocalReports().filter((item) => item.id !== id));
}

export function reasonLabel(reason: string): string {
  return REPORT_REASONS.find((item) => item.value === reason)?.label ?? '기타';
}
