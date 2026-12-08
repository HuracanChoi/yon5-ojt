import { levelLabel } from '@/lib/courses';
import type { PracticalAttempt } from '@/lib/practical';

const optionLabels = ['①', '②', '③', '④'];

type PracticalReviewProps = {
  attempt: PracticalAttempt;
};

export default function PracticalReview({ attempt }: PracticalReviewProps) {
  return (
    <ul className="mt-3 space-y-3">
      {attempt.questions.map((item, index) => {
        const record = attempt.answers.find((answer) => answer.key === item.key);
        const picked = record?.selectedIndex ?? -1;
        const correct = record?.isCorrect ?? false;

        return (
          <li
            key={item.key}
            className="bg-background-50 border border-background-200 rounded-lg overflow-hidden animate-fade-up"
            style={{ animationDelay: `${Math.min(index, 5) * 45}ms` }}
          >
            <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-background-200 bg-background-100/60">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={[
                    'w-6 h-6 rounded text-[13px] md:text-[16.5px] font-label font-bold flex items-center justify-center text-white shrink-0',
                    correct ? 'bg-secondary-500 text-foreground-950' : 'bg-primary-500',
                  ].join(' ')}
                >
                  {index + 1}
                </span>
                <span className="text-[13.5px] md:text-[17px] text-foreground-600 truncate">
                  {item.course} · {item.subjectTitle}
                </span>
                <span
                  className={[
                    'px-1.5 py-0.5 rounded text-[12.5px] md:text-[15.5px] font-label font-bold border shrink-0',
                    item.level === 'advanced'
                      ? 'bg-accent-50 text-accent-900 border-accent-200'
                      : 'bg-secondary-50 text-secondary-900 border-secondary-200',
                  ].join(' ')}
                >
                  {levelLabel(item.level)}
                </span>
              </div>
              <span
                className={[
                  'shrink-0 inline-flex items-center gap-1 text-[13px] md:text-[16.5px] font-label font-bold',
                  correct ? 'text-secondary-900' : 'text-primary-600',
                ].join(' ')}
              >
                <i className={correct ? 'ri-checkbox-circle-fill' : 'ri-close-circle-fill'}></i>
                {correct ? '정답' : '오답'}
              </span>
            </div>

            <div className="p-4">
              <p className="text-[16px] md:text-[21px] font-bold text-foreground-950 leading-relaxed whitespace-pre-line break-words">
                {item.question.question}
              </p>

              <div className="mt-3 grid sm:grid-cols-2 gap-2">
                <div
                  className={[
                    'rounded-md px-3 py-2 border',
                    correct ? 'bg-secondary-50 border-secondary-200' : 'bg-primary-50 border-primary-100',
                  ].join(' ')}
                >
                  <p className="text-[13px] md:text-[16.5px] font-label font-bold text-foreground-500">내가 고른 답</p>
                  <p className="mt-0.5 text-[14.5px] md:text-[18.5px] text-foreground-900 leading-relaxed">
                    {picked >= 0
                      ? `${optionLabels[picked]} ${item.question.options[picked]}`
                      : '응답하지 않음'}
                  </p>
                </div>
                <div className="rounded-md px-3 py-2 border bg-background-100 border-background-200">
                  <p className="text-[13px] md:text-[16.5px] font-label font-bold text-foreground-500">정답</p>
                  <p className="mt-0.5 text-[14.5px] md:text-[18.5px] text-foreground-900 leading-relaxed">
                    {optionLabels[item.question.answerIndex]}{' '}
                    {item.question.options[item.question.answerIndex]}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 rounded-md bg-accent-50 border border-accent-200 px-3 py-2.5">
                <p className="flex items-center gap-1.5 text-[13px] md:text-[16.5px] font-label font-bold text-accent-800">
                  <i className="ri-lightbulb-line text-[16px] md:text-[21px]"></i> 해설
                </p>
                <p className="mt-1 text-[14.5px] md:text-[18.5px] text-accent-950/80 leading-relaxed whitespace-pre-line break-words">
                  {item.question.explanation || '등록된 해설이 없습니다.'}
                </p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}