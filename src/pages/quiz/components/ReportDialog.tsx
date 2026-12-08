import { useEffect, useState } from 'react';
import Button from '@/components/base/Button';
import { getSession } from '@/lib/quizStore';
import {
  REPORT_REASONS,
  reportQuestion,
  type ReportReason,
} from '@/lib/reportApi';

type ReportDialogProps = {
  questionId: string;
  subjectId: string;
  onClose: () => void;
};

const MAX_DETAIL = 500;

export default function ReportDialog({ questionId, subjectId, onClose }: ReportDialogProps) {
  const [reason, setReason] = useState<ReportReason>('typo');
  const [detail, setDetail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = async () => {
    if (submitting) return;
    if (reason === 'etc' && detail.trim().length === 0) {
      setError('기타 사유는 어떤 점이 이상한지 적어 주세요.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await reportQuestion(getSession(), {
        questionId,
        subjectId,
        reason,
        detail: detail.trim().slice(0, MAX_DETAIL),
      });
      setDone(true);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : '신고를 보내지 못했어요. 잠시 후 다시 시도해 주세요.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 overflow-y-auto animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-dialog-title"
    >
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        className="fixed inset-0 bg-black/70"
      ></button>

      <div className="relative w-full max-w-[560px] bg-background-50 rounded-xl border border-background-200 p-6 md:p-7 animate-pop-in my-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-full bg-accent-100 text-accent-800 flex items-center justify-center shrink-0">
              <i className="ri-flag-2-line text-[24px]"></i>
            </span>
            <div className="min-w-0">
              <h3
                id="report-dialog-title"
                className="font-heading text-[19px] md:text-[23px] font-black text-foreground-950"
              >
                문제 신고
              </h3>
              <p className="mt-0.5 text-[13.5px] md:text-[16px] text-foreground-500">
                이상한 점을 알려 주시면 매니저가 확인하고 고쳐 드려요.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-8 h-8 rounded-md text-foreground-500 hover:bg-background-100 hover:text-foreground-900 transition-colors cursor-pointer flex items-center justify-center shrink-0"
          >
            <i className="ri-close-line text-[22px]"></i>
          </button>
        </div>

        {done ? (
          <div className="mt-6 flex flex-col items-center text-center py-4">
            <span className="w-14 h-14 rounded-full bg-secondary-100 text-secondary-800 flex items-center justify-center">
              <i className="ri-checkbox-circle-line text-[34px]"></i>
            </span>
            <p className="mt-3 font-heading text-[18px] md:text-[21px] font-black text-foreground-950">
              신고가 접수됐어요
            </p>
            <p className="mt-1 text-[14px] md:text-[16.5px] text-foreground-600 leading-relaxed">
              소중한 의견 감사합니다. 매니저가 확인한 뒤 문제를 정리할게요.
            </p>
            <Button size="md" className="mt-5 w-full" onClick={onClose}>
              확인
            </Button>
          </div>
        ) : (
          <>
            <div className="mt-5">
              <p className="text-[14px] md:text-[16.5px] font-label font-bold text-foreground-900">
                어떤 점이 문제인가요?
              </p>
              <div className="mt-2 space-y-1.5">
                {REPORT_REASONS.map((item) => {
                  const active = reason === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setReason(item.value)}
                      className={[
                        'w-full text-left flex items-center gap-2.5 px-3 py-2.5 rounded-md border transition-colors cursor-pointer',
                        active
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-background-200 bg-background-50 hover:border-primary-300',
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'w-4 h-4 rounded-full border flex items-center justify-center shrink-0',
                          active ? 'border-primary-500 bg-primary-500' : 'border-background-300',
                        ].join(' ')}
                      >
                        {active ? <i className="ri-check-line text-[12px] text-white"></i> : null}
                      </span>
                      <span
                        className={[
                          'text-[14px] md:text-[16.5px]',
                          active ? 'text-foreground-950 font-bold' : 'text-foreground-700',
                        ].join(' ')}
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="report-detail"
                  className="text-[14px] md:text-[16.5px] font-label font-bold text-foreground-900"
                >
                  자세한 내용 {reason === 'etc' ? '' : '(선택)'}
                </label>
                <span className="text-[12.5px] md:text-[14.5px] text-foreground-400">
                  {detail.length} / {MAX_DETAIL}
                </span>
              </div>
              <textarea
                id="report-detail"
                name="report_detail"
                value={detail}
                onChange={(event) => setDetail(event.target.value.slice(0, MAX_DETAIL))}
                rows={3}
                maxLength={MAX_DETAIL}
                placeholder="예: 보기 2번의 '설비'가 '설비비'로 잘못 표기되어 있어요."
                className="mt-1.5 w-full box-border rounded-md border border-background-200 bg-background-50 px-3 py-2 text-[14px] md:text-[16.5px] text-foreground-950 placeholder:text-foreground-400 leading-relaxed focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 resize-none"
              ></textarea>
            </div>

            {error ? (
              <p className="mt-3 flex items-start gap-1.5 text-[13.5px] md:text-[16px] leading-relaxed text-primary-700 bg-primary-50 border border-primary-200 rounded-md px-3 py-2">
                <i className="ri-error-warning-line text-[17px] mt-0.5"></i>
                <span>{error}</span>
              </p>
            ) : null}

            <div className="mt-5 flex items-center gap-2.5">
              <Button variant="outline" size="md" className="flex-1" onClick={onClose}>
                취소
              </Button>
              <Button size="md" className="flex-1" onClick={() => void handleSubmit()} disabled={submitting}>
                <i className="ri-send-plane-line text-[18px]"></i>
                {submitting ? '보내는 중…' : '신고 보내기'}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}