import { isBackendReady, supabase } from '@/lib/supabase';
import type { Session } from '@/lib/quizStore';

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

/**
 * 응시자가 보낸 문제 신고를 서버에 저장한다.
 * 서버가 연결되어 있지 않으면 저장할 수 없으므로 오류를 던진다.
 */
export async function reportQuestion(session: Session | null, input: ReportInput): Promise<void> {
  if (!isBackendReady) {
    throw new Error('서버가 연결되어 있지 않아 신고를 보낼 수 없어요.');
  }

  const { data, error } = await supabase.functions.invoke('admin-api', {
    body: {
      action: 'report-question',
      report: {
        questionId: input.questionId,
        subjectId: input.subjectId,
        reason: input.reason,
        detail: input.detail,
        nickname: session?.nickname ?? '',
        code: session?.code ?? '',
      },
    },
  });

  if (error) {
    const context = (error as { context?: Response }).context;
    let serverMessage = '';
    if (context) {
      try {
        const raw = await context.clone().text();
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as { error?: unknown };
            if (typeof parsed.error === 'string') serverMessage = parsed.error;
          } catch {
            serverMessage = raw.slice(0, 200);
          }
        }
      } catch {
        // 본문을 읽지 못하면 기본 문구로 안내한다.
      }
    }
    throw new Error(serverMessage || '신고를 보내지 못했어요. 잠시 후 다시 시도해 주세요.');
  }

  const parsed = (data ?? {}) as { error?: string };
  if (parsed.error) throw new Error(parsed.error);
}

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

/** 매니저가 전체 신고 목록을 최신순으로 가져온다. */
export async function fetchReports(code: string): Promise<QuestionReport[]> {
  const { data, error } = await supabase.functions.invoke('admin-api', {
    body: { action: 'list-reports', code: code.trim() },
  });
  if (error) throw new Error('신고 목록을 불러오지 못했어요.');
  const parsed = (data ?? {}) as { error?: string; reports?: QuestionReport[] };
  if (parsed.error) throw new Error(parsed.error);
  return parsed.reports ?? [];
}

/** 신고를 처리 완료(또는 다시 열기) 상태로 바꾼다. */
export async function updateReportStatus(
  code: string,
  id: string,
  status: 'open' | 'resolved',
): Promise<void> {
  const { data, error } = await supabase.functions.invoke('admin-api', {
    body: { action: 'resolve-report', code: code.trim(), id, status },
  });
  if (error) throw new Error('신고 상태를 바꾸지 못했어요.');
  const parsed = (data ?? {}) as { error?: string };
  if (parsed.error) throw new Error(parsed.error);
}

/** 처리한 신고를 목록에서 지운다. */
export async function deleteReport(code: string, id: string): Promise<void> {
  const { data, error } = await supabase.functions.invoke('admin-api', {
    body: { action: 'delete-report', code: code.trim(), id },
  });
  if (error) throw new Error('신고를 삭제하지 못했어요.');
  const parsed = (data ?? {}) as { error?: string };
  if (parsed.error) throw new Error(parsed.error);
}

export function reasonLabel(reason: string): string {
  return REPORT_REASONS.find((item) => item.value === reason)?.label ?? '기타';
}