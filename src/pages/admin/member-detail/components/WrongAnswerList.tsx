import { useMemo, useState } from 'react';
import QuestionImage from '@/components/feature/QuestionImage';
import type { MemberWrongAnswer } from '@/lib/adminApi';

const optionLabels = ['①', '②', '③', '④', '⑤', '⑥'];

function formatDate(value: string): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}.${month}.${day}`;
}

type WrongAnswerListProps = {
  items: MemberWrongAnswer[];
};

export default function WrongAnswerList({ items }: WrongAnswerListProps) {
  const [subjectFilter, setSubjectFilter] = useState('');
  const [openId, setOpenId] = useState('');

  const subjectTabs = useMemo(() => {
    const map = new Map<string, number>();
    items.forEach((item) => {
      const title = item.subjectTitle || '이름 없음';
      map.set(title, (map.get(title) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([title, count]) => ({ title, count }));
  }, [items]);

  const visible = subjectFilter
    ? items.filter((item) => (item.subjectTitle || '이름 없음') === subjectFilter)
    : items;

  return (
    <section className="mt-3">
      <div className="flex items-end justify-between gap-2 flex-wrap">
        <h2 className="font-heading text-[21.5px] font-black text-foreground-950">
          틀린 문제
          <span className="ml-1.5 text-[18px] font-label font-bold text-primary-600">
            {items.length}문항
          </span>
        </h2>
        <p className="text-[15.5px] text-foreground-500 whitespace-nowrap">
          가장 최근 응시 결과 기준
        </p>
      </div>

      {items.length === 0 ? (
        <div className="mt-2 bg-background-50 border border-background-200 rounded-lg py-10 text-center">
          <i className="ri-checkbox-circle-line text-[32px] text-secondary-300"></i>
          <p className="mt-1.5 text-[19px] text-foreground-600">
            틀린 문제가 없어요. 모든 문항을 맞혔습니다.
          </p>
        </div>
      ) : (
        <>
          {subjectTabs.length > 1 ? (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSubjectFilter('')}
                className={[
                  'px-2.5 py-1 rounded-full border text-[15.5px] font-label font-bold transition-colors cursor-pointer whitespace-nowrap',
                  subjectFilter === ''
                    ? 'bg-primary-500 border-primary-500 text-background-50'
                    : 'bg-background-50 border-background-200 text-foreground-700 hover:border-primary-300',
                ].join(' ')}
              >
                전체 {items.length}
              </button>
              {subjectTabs.map((tab) => (
                <button
                  key={tab.title}
                  type="button"
                  onClick={() => setSubjectFilter(tab.title)}
                  className={[
                    'px-2.5 py-1 rounded-full border text-[15.5px] font-label font-bold transition-colors cursor-pointer whitespace-nowrap',
                    subjectFilter === tab.title
                      ? 'bg-primary-500 border-primary-500 text-background-50'
                      : 'bg-background-50 border-background-200 text-foreground-700 hover:border-primary-300',
                  ].join(' ')}
                >
                  {tab.title} {tab.count}
                </button>
              ))}
            </div>
          ) : null}

          <ul className="mt-2.5 space-y-2">
            {visible.map((item, index) => {
              const expanded = openId === item.questionId;
              const picked = item.selectedIndex;
              const pickedText =
                picked >= 0 && item.choices[picked] !== undefined
                  ? `${optionLabels[picked] ?? ''} ${item.choices[picked]}`
                  : '응답하지 않음';
              const answerText =
                item.answerIndex >= 0 && item.choices[item.answerIndex] !== undefined
                  ? `${optionLabels[item.answerIndex] ?? ''} ${item.choices[item.answerIndex]}`
                  : '-';

              return (
                <li
                  key={item.questionId}
                  className="bg-background-50 border border-background-200 rounded-lg overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(expanded ? '' : item.questionId)}
                    aria-expanded={expanded}
                    className="w-full text-left px-4 py-3 flex items-start gap-2.5 hover:bg-background-100/70 transition-colors cursor-pointer"
                  >
                    <span className="w-7 h-7 mt-0.5 shrink-0 rounded bg-primary-500 text-background-50 text-[15.5px] font-label font-bold flex items-center justify-center">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 flex-wrap">
                        {item.subjectTitle ? (
                          <span className="px-1.5 py-0.5 rounded bg-secondary-100 text-secondary-900 text-[15px] font-label font-bold whitespace-nowrap">
                            {item.subjectTitle}
                          </span>
                        ) : null}
                        <span className="text-[15px] text-foreground-500 whitespace-nowrap">
                          {formatDate(item.answeredAt)} 응시
                        </span>
                      </span>
                      <span
                        className={[
                          'mt-1 block text-[18.5px] font-bold text-foreground-950 leading-relaxed whitespace-pre-line break-words',
                          expanded ? '' : 'line-clamp-2',
                        ].join(' ')}
                      >
                        {item.question}
                      </span>
                    </span>
                    <i
                      className={[
                        'shrink-0 mt-1 text-[24px] text-foreground-500 transition-transform',
                        expanded ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line',
                      ].join(' ')}
                    ></i>
                  </button>

                  {expanded ? (
                    <div className="px-4 pb-4 border-t border-background-200 pt-3">
                      {item.imageUrl ? (
                        <div className="mb-3">
                          <QuestionImage
                            src={item.imageUrl}
                            alt="문제 참고 이미지"
                            title={`${item.subjectTitle} 문제 이미지`}
                            thumbClassName="w-full max-w-[480px] h-[160px] md:h-[220px] rounded-md overflow-hidden border border-background-200 bg-background-100"
                          />
                        </div>
                      ) : null}

                      <ul className="space-y-1.5">
                        {item.choices.map((choice, choiceIndex) => {
                          const isAnswer = choiceIndex === item.answerIndex;
                          const isPicked = choiceIndex === picked;
                          return (
                            <li
                              key={`${item.questionId}-${choiceIndex}`}
                              className={[
                                'flex items-start gap-2 rounded-md border px-3 py-2 text-[18px] leading-relaxed',
                                isAnswer
                                  ? 'bg-secondary-50 border-secondary-200 text-foreground-950'
                                  : isPicked
                                    ? 'bg-primary-50 border-primary-200 text-primary-700'
                                    : 'bg-background-100 border-background-200 text-foreground-700',
                              ].join(' ')}
                            >
                              <span className="shrink-0 font-label font-bold">
                                {optionLabels[choiceIndex] ?? `${choiceIndex + 1}.`}
                              </span>
                              <span className="min-w-0 flex-1 break-words">{choice}</span>
                              {isAnswer ? (
                                <span className="shrink-0 text-[15px] font-label font-bold text-secondary-900 whitespace-nowrap">
                                  정답
                                </span>
                              ) : null}
                              {isPicked && !isAnswer ? (
                                <span className="shrink-0 text-[15px] font-label font-bold text-primary-600 whitespace-nowrap">
                                  선택
                                </span>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>

                      <div className="mt-2.5 grid sm:grid-cols-2 gap-2">
                        <div className="rounded-md px-3 py-2 border bg-primary-50 border-primary-100">
                          <p className="text-[16px] font-label font-bold text-primary-700">
                            고른 답
                          </p>
                          <p className="mt-0.5 text-[18px] text-foreground-900 leading-relaxed break-words">
                            {pickedText}
                          </p>
                        </div>
                        <div className="rounded-md px-3 py-2 border bg-background-100 border-background-200">
                          <p className="text-[16px] font-label font-bold text-foreground-500">
                            정답
                          </p>
                          <p className="mt-0.5 text-[18px] text-foreground-900 leading-relaxed break-words">
                            {answerText}
                          </p>
                        </div>
                      </div>

                      {item.explanation ? (
                        <div className="mt-2.5 rounded-md bg-accent-50 border border-accent-200 px-3 py-2.5">
                          <p className="flex items-center gap-1.5 text-[16px] font-label font-bold text-accent-900">
                            <i className="ri-lightbulb-line text-[20px]"></i> 해설
                          </p>
                          <p className="mt-1 text-[18px] text-accent-950/80 leading-relaxed whitespace-pre-line break-words">
                            {item.explanation}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}