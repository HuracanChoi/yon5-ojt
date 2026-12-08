import { Link } from 'react-router-dom';
import { buttonStyles } from '@/components/base/Button';
import { accuracyTextClass, type CourseStat } from '@/lib/courseStats';

type ProgressPanelProps = {
  stats: CourseStat[];
  wrongCount: number;
  totalSubjects: number;
  totalQuestions: number;
};

type CourseState = 'done' | 'progress' | 'empty';

function courseState(stat: CourseStat): CourseState {
  if (stat.totalSubjects === 0 || stat.attemptedSubjects === 0) return 'empty';
  if (stat.attemptedSubjects >= stat.totalSubjects && stat.accuracy >= 60) return 'done';
  return 'progress';
}

const STATE_META: Record<CourseState, { label: string; className: string }> = {
  done: {
    label: '수료',
    className: 'bg-secondary-100 border-secondary-200 text-secondary-900',
  },
  progress: {
    label: '진행 중',
    className: 'bg-accent-100 border-accent-200 text-accent-900',
  },
  empty: {
    label: '미시작',
    className: 'bg-background-100 border-background-200 text-foreground-500',
  },
};

export default function ProgressPanel({
  stats,
  wrongCount,
  totalSubjects,
  totalQuestions,
}: ProgressPanelProps) {
  const visible = stats.filter((stat) => stat.totalSubjects > 0);
  const doneCount = visible.filter((stat) => courseState(stat) === 'done').length;
  const overallPercent =
    visible.length === 0
      ? 0
      : Math.round(visible.reduce((sum, stat) => sum + stat.completedPercent, 0) / visible.length);

  return (
    <section className="mt-7 md:mt-10 grid lg:grid-cols-[1.7fr_1fr] gap-4">
      <div className="bg-background-50 border border-background-200 rounded-lg p-4 md:p-5">
        <div className="flex flex-wrap items-end justify-between gap-2 md:gap-3">
          <div>
            <h2 className="font-heading text-[18px] md:text-[27px] font-black text-foreground-950">
              과정별 수료 현황
            </h2>
            <p className="mt-0.5 text-[12.5px] md:text-[18px] text-foreground-500">
              총 {visible.length}개 과정 · {totalSubjects}개 세부 업무 · {totalQuestions}문항
            </p>
          </div>
          <div className="flex items-center gap-1.5 md:gap-2">
            <span className="px-1.5 md:px-2 py-1 rounded bg-background-100 text-foreground-600 text-[11.5px] md:text-[16.5px] font-label font-bold border border-background-200 whitespace-nowrap">
              전체 수료율 {overallPercent}%
            </span>
            <span className="px-1.5 md:px-2 py-1 rounded bg-secondary-100 text-secondary-900 text-[11.5px] md:text-[16.5px] font-label font-bold border border-secondary-200 whitespace-nowrap">
              {doneCount}개 수료
            </span>
          </div>
        </div>

        <ul className="mt-4 divide-y divide-background-200">
          {visible.map((stat) => {
            const state = courseState(stat);
            const meta = STATE_META[state];
            const hasAttempt = stat.answeredCount > 0;
            const barClass =
              state === 'done'
                ? 'bg-secondary-500'
                : state === 'progress'
                  ? 'bg-primary-500'
                  : 'bg-background-300';

            return (
              <li key={stat.name} className="py-2.5 md:py-3 flex items-center gap-2.5 md:gap-3">
                <span className="w-8 h-8 md:w-9 md:h-9 shrink-0 rounded-md bg-background-100 border border-background-200 flex items-center justify-center text-foreground-700">
                  <i className={`${stat.icon} text-[19px] md:text-[24px]`}></i>
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 md:gap-2">
                    <p className="text-[14.5px] md:text-[19.5px] font-bold text-foreground-900 truncate">
                      {stat.name}
                    </p>
                    <span
                      className={`shrink-0 px-1.5 py-0.5 rounded border text-[10.5px] md:text-[15px] font-label font-bold whitespace-nowrap ${meta.className}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11.5px] md:text-[15.5px] text-foreground-500 truncate">
                    세부 업무 {stat.attemptedSubjects} / {stat.totalSubjects} 응시
                    {hasAttempt ? (
                      <>
                        {' · 정답률 '}
                        <span className={`font-label font-bold ${accuracyTextClass(stat.accuracy)}`}>
                          {stat.accuracy}%
                        </span>
                      </>
                    ) : (
                      ' · 아직 응시 전'
                    )}
                  </p>
                  <div className="mt-1.5 h-1.5 rounded-full bg-background-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barClass}`}
                      style={{ width: `${stat.completedPercent}%` }}
                    ></div>
                  </div>
                </div>

                <div className="shrink-0 text-right w-[58px] md:w-[76px]">
                  <p
                    className={[
                      'font-label text-[16px] md:text-[21px] font-black leading-none',
                      state === 'empty' ? 'text-foreground-400' : 'text-foreground-950',
                    ].join(' ')}
                  >
                    {stat.completedPercent}
                    <span className="text-[11px] md:text-[15px] font-bold text-foreground-500">%</span>
                  </p>
                  <p className="mt-1 text-[10.5px] md:text-[14.5px] text-foreground-500 whitespace-nowrap">수료율</p>
                </div>

                <Link
                  to={`/subjects/${encodeURIComponent(stat.name)}`}
                  className="shrink-0 text-[12.5px] md:text-[18px] font-label font-bold text-foreground-600 hover:text-primary-600 px-1 py-1 whitespace-nowrap"
                >
                  응시
                </Link>
              </li>
            );
          })}
        </ul>

        {visible.length === 0 ? (
          <div className="mt-4 border border-dashed border-background-300 rounded-lg py-8 md:py-10 px-4 text-center">
            <i className="ri-list-check-2 text-[26px] md:text-[30px] text-foreground-400"></i>
            <p className="mt-2 text-[15px] md:text-[19px] font-bold text-foreground-800">
              아직 등록된 세부 업무가 없어요
            </p>
            <p className="mt-1 text-[12.5px] md:text-[17.5px] text-foreground-500">
              매니저가 과정과 세부 업무를 등록하면 과정 수료율이 표시됩니다.
            </p>
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-4">
        <div className="bg-background-50 border border-background-200 rounded-lg p-4 md:p-5">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-md bg-primary-50 border border-primary-100 flex items-center justify-center text-primary-600">
              <i className="ri-file-edit-line text-[24px]"></i>
            </span>
            <div>
              <p className="text-[12.5px] md:text-[18px] text-foreground-500">다시 볼 문제</p>
              <p className="font-heading text-[20px] md:text-[27px] font-black text-foreground-950">
                {wrongCount}
                <span className="text-[12.5px] md:text-[18px] font-bold text-foreground-500"> 문항</span>
              </p>
            </div>
          </div>
          <p className="mt-3 text-[13px] md:text-[18px] text-foreground-600 leading-[1.7] md:leading-relaxed">
            틀린 문제의 정답과 해설을 한 번에 모아 볼 수 있어요. 시험 전 복습용으로 활용해
            보세요.
          </p>
          <Link to="/wrong-notes" className={buttonStyles('secondary', 'sm', 'w-full mt-3')}>
            <i className="ri-arrow-right-up-line text-[24px]"></i>
            오답노트 열기
          </Link>
        </div>

        <div className="bg-accent-50 border border-accent-200 rounded-lg p-4 md:p-5">
          <p className="flex items-center gap-1.5 text-[12.5px] md:text-[16.5px] font-label font-bold text-accent-800">
            <i className="ri-lightbulb-flash-line text-[19px] md:text-[21px]"></i> 수료 기준
          </p>
          <ul className="mt-2 space-y-1.5 text-[13px] md:text-[18px] text-accent-900/80 leading-[1.7] md:leading-relaxed">
            <li>· 수료율은 과정 안의 세부 업무를 모두 응시했는지로 계산됩니다.</li>
            <li>· 세부 업무를 모두 풀고 과정 정답률 60% 이상이면 수료로 표시됩니다.</li>
            <li>· 다시 풀면 최근 점수로 갱신됩니다.</li>
          </ul>
        </div>
      </div>
    </section>
  );
}