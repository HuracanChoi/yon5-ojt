import { Link } from 'react-router-dom';
import { buttonStyles } from '@/components/base/Button';
import type { QuizQuestion } from '@/mocks/subjects';
import { formatCompletedAt } from '@/lib/quizStore';

const optionLabels = ['①', '②', '③', '④'];

type WrongNoteCardProps = {
  source: 'subject' | 'practical';
  subjectId: string;
  subjectLabel: string;
  question: QuizQuestion;
  selectedIndex: number;
  completedAt: string;
  index: number;
};

export default function WrongNoteCard({
  source,
  subjectId,
  subjectLabel,
  question,
  selectedIndex,
  completedAt,
  index,
}: WrongNoteCardProps) {
  const isPractical = source === 'practical';

  return (
    <li
      className="bg-background-50 border border-background-200 rounded-lg overflow-hidden animate-fade-up"
      style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}
    >
      <div className="flex items-center justify-between gap-2 px-3.5 md:px-4 py-2 md:py-2.5 border-b border-background-200 bg-background-100/60">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={[
              'px-2 py-0.5 rounded text-[12px] md:text-[16.5px] font-label font-bold border whitespace-nowrap',
              isPractical
                ? 'bg-accent-100 text-accent-900 border-accent-200'
                : 'bg-background-50 text-foreground-700 border-background-200',
            ].join(' ')}
          >
            {isPractical ? '실전 테스트' : subjectLabel}
          </span>
          <span className="text-[12px] md:text-[16.5px] text-foreground-500 truncate">
            {formatCompletedAt(completedAt)} 응시
          </span>
        </div>
        <span className="shrink-0 inline-flex items-center gap-1 text-[12px] md:text-[16.5px] font-label font-bold text-primary-600">
          <i className="ri-close-circle-fill"></i> 오답
        </span>
      </div>

      <div className="p-3.5 md:p-4">
        {isPractical ? (
          <p className="mb-1.5 text-[12px] md:text-[16.5px] text-foreground-500">
            출제 세부 업무 · <span className="text-foreground-800 font-label font-bold">{subjectLabel}</span>
          </p>
        ) : null}

        <p className="text-[15px] md:text-[21px] font-bold text-foreground-950 leading-relaxed whitespace-pre-line break-words">
          {question.question}
        </p>

        <div className="mt-3 space-y-2">
          <div className="rounded-md bg-primary-50 border border-primary-100 px-3 py-2">
            <p className="text-[12px] md:text-[16.5px] font-label font-bold text-primary-700">내가 고른 답</p>
            <p className="mt-0.5 text-[13px] md:text-[18.5px] text-foreground-900 leading-relaxed">
              {selectedIndex >= 0
                ? `${optionLabels[selectedIndex]} ${question.options[selectedIndex] ?? ''}`
                : '응답하지 않음'}
            </p>
          </div>
          <div className="rounded-md bg-secondary-50 border border-secondary-200 px-3 py-2">
            <p className="text-[12px] md:text-[16.5px] font-label font-bold text-secondary-900">정답</p>
            <p className="mt-0.5 text-[13px] md:text-[18.5px] text-foreground-900 leading-relaxed">
              {optionLabels[question.answerIndex]} {question.options[question.answerIndex] ?? ''}
            </p>
          </div>
        </div>

        <div className="mt-2.5 rounded-md bg-accent-50 border border-accent-200 px-3 py-2 md:py-2.5">
          <p className="flex items-center gap-1.5 text-[12px] md:text-[16.5px] font-label font-bold text-accent-800">
            <i className="ri-lightbulb-line text-[15px] md:text-[21px]"></i> 해설
          </p>
          <p className="mt-1 text-[13px] md:text-[18.5px] text-accent-950/80 leading-relaxed whitespace-pre-line break-words">
            {question.explanation || '등록된 해설이 없습니다.'}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <Link
            to={isPractical ? '/practical/result' : `/result/${subjectId}`}
            className="text-[12.5px] md:text-[18px] font-label font-bold text-foreground-600 hover:text-primary-600 inline-flex items-center gap-1"
          >
            <i className="ri-file-chart-line"></i>
            {isPractical ? '실전 테스트 결과 보기' : '이 세부 업무 결과 보기'}
          </Link>
          <Link
            to={isPractical ? '/practical' : `/quiz/${subjectId}`}
            className={buttonStyles('outline', 'sm')}
          >
            {isPractical ? '실전 테스트' : '다시 풀기'}
            <i className="ri-arrow-right-s-line text-[18px] md:text-[24px]"></i>
          </Link>
        </div>
      </div>
    </li>
  );
}