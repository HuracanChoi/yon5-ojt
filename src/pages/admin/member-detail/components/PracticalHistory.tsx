import { useState } from 'react';
import QuestionImage from '@/components/feature/QuestionImage';
import {
  fetchPracticalAttemptDetail,
  type MemberPracticalRecord,
  type MemberPracticalSummary,
  type PracticalAttemptDetail,
} from '@/lib/adminApi';

const optionLabels = ['①', '②', '③', '④', '⑤', '⑥'];
const PASS_PERCENT = 60;

function formatDateTime(value: string): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  const hours = `${date.getHours()}`.padStart(2, '0');
  const minutes = `${date.getMinutes()}`.padStart(2, '0');
  return `${date.getFullYear()}.${month}.${day} ${hours}:${minutes}`;
}

function formatDate(value: string): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}.${month}.${day}`;
}

function rate(score: number, total: number): number {
  return total ? Math.round((score / total) * 100) : 0;
}

type PracticalHistoryProps = {
  code: string;
  memberCode: string;
  records: MemberPracticalRecord[];
  summary: MemberPracticalSummary;
};

export default function PracticalHistory({
  code,
  memberCode,
  records,
  summary,
}: PracticalHistoryProps) {
  const [openId, setOpenId] = useState('');
  const [details, setDetails] = useState<Record<string, PracticalAttemptDetail>>({});
  const [loadingId, setLoadingId] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const loadDetail = async (id: string) => {
    setLoadingId(id);
    setErrors((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    try {
      const detail = await fetchPracticalAttemptDetail(code, id, memberCode);
      setDetails((prev) => ({ ...prev, [id]: detail }));
    } catch (loadError) {
      setErrors((prev) => ({
        ...prev,
        [id]:
          loadError instanceof Error
            ? loadError.message
            : '오답 문항을 불러오지 못했어요.',
      }));
    } finally {
      setLoadingId('');
    }
  };

  const toggle = (id: string) => {
    if (openId === id) {
      setOpenId('');
      return;
    }
    setOpenId(id);
    if (!details[id] && !errors[id]) {
      void loadDetail(id);
    }
  };

  // 그래프는 오래된 응시부터 왼쪽에 오도록 뒤집어 그린다.
  const chartRecords = [...records].reverse();
  const firstScore = summary.firstScore;
  const lastScore = summary.lastScore;
  const growth = summary.growth;
  const growthTone =
    growth > 0
      ? 'bg-secondary-100 border-secondary-200 text-secondary-900'
      : growth < 0
        ? 'bg-accent-100 border-accent-200 text-accent-900'
        : 'bg-background-200/70 border-background-300/60 text-foreground-700';
  const growthLabel =
    summary.attemptCount === 0
      ? ''
      : summary.attemptCount === 1
        ? '첫 응시 기록'
        : growth > 0
          ? `+${growth}점 상승`
          : growth < 0
            ? `${growth}점 하락`
            : '변화 없음';

  return (
    <section className="mt-3 bg-background-50 border border-background-200 rounded-lg p-4 md:p-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-heading text-[21.5px] font-black text-foreground-950">
            실전 테스트 기록
          </h2>
          <p className="mt-0.5 text-[16.5px] text-foreground-500 break-keep">
            무작위 25문항으로 치른 결과입니다. 기록을 누르면 그때 틀린 문항을 확인할 수 있어요.
          </p>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="px-2 py-1 rounded bg-background-100 border border-background-200 text-[15.5px] font-label font-bold text-foreground-600 whitespace-nowrap">
            응시 {summary.attemptCount}회
          </span>
          <span className="px-2 py-1 rounded bg-secondary-100 border border-secondary-200 text-[15.5px] font-label font-bold text-secondary-900 whitespace-nowrap">
            합격 {summary.passedCount}회
          </span>
          <span className="px-2 py-1 rounded bg-accent-100 border border-accent-200 text-[15.5px] font-label font-bold text-accent-900 whitespace-nowrap">
            최고 {summary.bestScore}점
          </span>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="mt-3 rounded-md border border-dashed border-background-300 px-4 py-7 text-center">
          <i className="ri-timer-flash-line text-[28px] text-foreground-400"></i>
          <p className="mt-1.5 text-[17.5px] font-bold text-foreground-800">
            아직 실전 테스트 응시 기록이 없어요
          </p>
          <p className="mt-0.5 text-[16px] text-foreground-500">
            응시자가 실전 테스트를 제출하면 이곳에 기록이 남습니다.
          </p>
        </div>
      ) : (
        <>
          {firstScore !== null && lastScore !== null ? (
            <div className="mt-3 rounded-lg border border-background-200 bg-background-100 p-4">
              <div className="flex flex-col lg:flex-row lg:items-end gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-[16px] font-label font-bold text-foreground-600">
                    첫 응시 대비 점수 변화
                  </p>
                  <div className="mt-1.5 flex items-end gap-2 flex-wrap">
                    <span className="font-heading text-[26px] font-black text-foreground-950 leading-none">
                      {firstScore}
                      <span className="text-[16px] font-bold text-foreground-500">점</span>
                    </span>
                    <i className="ri-arrow-right-line text-[22px] text-foreground-400 mb-0.5"></i>
                    <span className="font-heading text-[26px] font-black text-primary-600 leading-none">
                      {lastScore}
                      <span className="text-[16px] font-bold text-foreground-500">점</span>
                    </span>
                    <span
                      className={[
                        'px-2 py-0.5 rounded border text-[15.5px] font-label font-bold whitespace-nowrap',
                        growthTone,
                      ].join(' ')}
                    >
                      {growthLabel}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[16px] text-foreground-500">
                    첫 응시 {formatDate(summary.firstAt)}
                    {summary.lastAt && summary.lastAt !== summary.firstAt
                      ? ` · 최근 응시 ${formatDate(summary.lastAt)}`
                      : ''}
                    {` · 합격 기준 ${PASS_PERCENT}점`}
                  </p>
                </div>

                {chartRecords.length > 1 ? (
                  <div className="shrink-0">
                    <div className="flex items-end gap-1 h-[58px]">
                      {chartRecords.map((record) => {
                        const percent = rate(record.score, record.total);
                        const height = Math.max(6, Math.round((percent / 100) * 52));
                        const isLast = record.id === records[0]?.id;
                        return (
                          <div
                            key={record.id}
                            title={`${formatDate(record.createdAt)} · ${percent}점`}
                            className={[
                              'w-[9px] rounded-t transition-all',
                              isLast
                                ? 'bg-primary-500'
                                : percent >= PASS_PERCENT
                                  ? 'bg-secondary-500'
                                  : 'bg-accent-400',
                            ].join(' ')}
                            style={{ height: `${height}px` }}
                          ></div>
                        );
                      })}
                    </div>
                    <p className="mt-1 text-[14.5px] text-foreground-500 text-right whitespace-nowrap">
                      오래된 순 → 최근
                    </p>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          <ul className="mt-2 divide-y divide-background-200">
            {records.map((record) => {
              const percent = rate(record.score, record.total);
              const passed = percent >= PASS_PERCENT;
              const expanded = openId === record.id;
              const detail = details[record.id];
              const loading = loadingId === record.id;
              const errorMessage = errors[record.id];

              return (
                <li key={record.id}>
                  <button
                    type="button"
                    onClick={() => toggle(record.id)}
                    aria-expanded={expanded}
                    className="w-full text-left py-2.5 flex items-center gap-2.5 flex-wrap hover:bg-background-100/70 transition-colors cursor-pointer rounded-md px-1"
                  >
                    <span className="text-[16.5px] text-foreground-500 whitespace-nowrap">
                      {formatDateTime(record.createdAt)}
                    </span>
                    <span
                      className={[
                        'px-1.5 py-0.5 rounded text-[15px] font-label font-bold border whitespace-nowrap',
                        passed
                          ? 'bg-secondary-100 border-secondary-200 text-secondary-900'
                          : 'bg-accent-100 border-accent-200 text-accent-900',
                      ].join(' ')}
                    >
                      {passed ? '합격' : '재응시 권장'}
                    </span>
                    <span className="flex-1 min-w-0 text-[16px] text-foreground-500 truncate">
                      기본 {record.basicScore}/{record.basicTotal} · 심화 {record.advancedScore}/
                      {record.advancedTotal}
                    </span>
                    <span className="text-[17.5px] font-label font-bold text-foreground-900 whitespace-nowrap">
                      {record.score}/{record.total} · {percent}점
                    </span>
                    <i
                      className={[
                        'text-[24px] text-foreground-500 transition-transform',
                        expanded ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line',
                      ].join(' ')}
                    ></i>
                  </button>

                  {expanded ? (
                    <div className="pb-3.5">
                      {loading ? (
                        <div className="rounded-md border border-background-200 bg-background-100 px-3 py-5 flex items-center justify-center gap-2 text-foreground-500">
                          <i className="ri-loader-4-line text-[22px] animate-spin"></i>
                          <span className="text-[16.5px]">오답 문항을 불러오는 중입니다…</span>
                        </div>
                      ) : errorMessage ? (
                        <div className="rounded-md border border-primary-200 bg-primary-50 px-3 py-4 text-center">
                          <p className="text-[16.5px] text-primary-700">{errorMessage}</p>
                          <button
                            type="button"
                            onClick={() => void loadDetail(record.id)}
                            className="mt-2 px-3 py-1.5 rounded-md border border-primary-300 text-primary-700 text-[16px] font-label font-bold hover:bg-primary-100 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            다시 시도
                          </button>
                        </div>
                      ) : detail ? (
                        detail.wrongAnswers.length === 0 ? (
                          <div className="rounded-md border border-secondary-200 bg-secondary-50 px-3 py-4 text-center">
                            <i className="ri-checkbox-circle-line text-[24px] text-secondary-900"></i>
                            <p className="mt-1 text-[16.5px] text-foreground-700">
                              이 회차는 틀린 문항이 없습니다.
                            </p>
                          </div>
                        ) : (
                          <div>
                            <p className="mb-2 text-[16.5px] font-label font-bold text-foreground-700">
                              틀린 문항
                              <span className="ml-1.5 text-[16px] text-primary-600">
                                {detail.wrongAnswers.length}문항
                              </span>
                            </p>
                            <ul className="space-y-2">
                              {detail.wrongAnswers.map((item, index) => {
                                const pickedText =
                                  item.selectedIndex >= 0 &&
                                  item.choices[item.selectedIndex] !== undefined
                                    ? `${optionLabels[item.selectedIndex] ?? ''} ${
                                        item.choices[item.selectedIndex]
                                      }`
                                    : '응답하지 않음';
                                const answerText =
                                  item.answerIndex >= 0 &&
                                  item.choices[item.answerIndex] !== undefined
                                    ? `${optionLabels[item.answerIndex] ?? ''} ${
                                        item.choices[item.answerIndex]
                                      }`
                                    : '-';
                                return (
                                  <li
                                    key={item.questionId}
                                    className="rounded-md border border-background-200 bg-background-50 p-3"
                                  >
                                    <div className="flex items-start gap-2">
                                      <span className="w-6 h-6 shrink-0 rounded bg-primary-500 text-background-50 text-[15px] font-label font-bold flex items-center justify-center">
                                        {index + 1}
                                      </span>
                                      <div className="min-w-0 flex-1">
                                        {item.subjectTitle ? (
                                          <span className="inline-block px-1.5 py-0.5 rounded bg-secondary-100 text-secondary-900 text-[14.5px] font-label font-bold whitespace-nowrap">
                                            {item.subjectTitle}
                                          </span>
                                        ) : null}
                                        <p className="mt-1 text-[18px] font-bold text-foreground-950 leading-relaxed whitespace-pre-line break-words">
                                          {item.question}
                                        </p>
                                      </div>
                                    </div>

                                    {item.imageUrl ? (
                                      <div className="mt-2">
                                        <QuestionImage
                                          src={item.imageUrl}
                                          alt="문제 참고 이미지"
                                          title={`${item.subjectTitle} 문제 이미지`}
                                          thumbClassName="w-full max-w-[420px] h-[140px] md:h-[190px] rounded-md overflow-hidden border border-background-200 bg-background-100"
                                        />
                                      </div>
                                    ) : null}

                                    <ul className="mt-2 space-y-1">
                                      {item.choices.map((choice, choiceIndex) => {
                                        const isAnswer = choiceIndex === item.answerIndex;
                                        const isPicked = choiceIndex === item.selectedIndex;
                                        return (
                                          <li
                                            key={`${item.questionId}-${choiceIndex}`}
                                            className={[
                                              'flex items-start gap-2 rounded-md border px-2.5 py-1.5 text-[17px] leading-relaxed',
                                              isAnswer
                                                ? 'bg-secondary-50 border-secondary-200 text-foreground-950'
                                                : isPicked
                                                  ? 'bg-primary-50 border-primary-200 text-primary-700'
                                                  : 'bg-background-100 border-background-200 text-foreground-700',
                                            ].join(' ')}
                                          >
                                            <span className="shrink-0 font-label font-bold">
                                              {optionLabels[choiceIndex] ??
                                                `${choiceIndex + 1}.`}
                                            </span>
                                            <span className="min-w-0 flex-1 break-words">
                                              {choice}
                                            </span>
                                            {isAnswer ? (
                                              <span className="shrink-0 text-[14.5px] font-label font-bold text-secondary-900 whitespace-nowrap">
                                                정답
                                              </span>
                                            ) : null}
                                            {isPicked && !isAnswer ? (
                                              <span className="shrink-0 text-[14.5px] font-label font-bold text-primary-600 whitespace-nowrap">
                                                선택
                                              </span>
                                            ) : null}
                                          </li>
                                        );
                                      })}
                                    </ul>

                                    <div className="mt-2 grid sm:grid-cols-2 gap-2">
                                      <div className="rounded-md px-2.5 py-1.5 border bg-primary-50 border-primary-100">
                                        <p className="text-[15px] font-label font-bold text-primary-700">
                                          고른 답
                                        </p>
                                        <p className="mt-0.5 text-[17px] text-foreground-900 leading-relaxed break-words">
                                          {pickedText}
                                        </p>
                                      </div>
                                      <div className="rounded-md px-2.5 py-1.5 border bg-background-100 border-background-200">
                                        <p className="text-[15px] font-label font-bold text-foreground-500">
                                          정답
                                        </p>
                                        <p className="mt-0.5 text-[17px] text-foreground-900 leading-relaxed break-words">
                                          {answerText}
                                        </p>
                                      </div>
                                    </div>

                                    {item.explanation ? (
                                      <div className="mt-2 rounded-md bg-accent-50 border border-accent-200 px-2.5 py-2">
                                        <p className="flex items-center gap-1.5 text-[15px] font-label font-bold text-accent-900">
                                          <i className="ri-lightbulb-line text-[18px]"></i> 해설
                                        </p>
                                        <p className="mt-0.5 text-[17px] text-accent-950/80 leading-relaxed whitespace-pre-line break-words">
                                          {item.explanation}
                                        </p>
                                      </div>
                                    ) : null}
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        )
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