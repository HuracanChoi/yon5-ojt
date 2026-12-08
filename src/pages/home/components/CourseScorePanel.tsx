import { Link } from 'react-router-dom';
import { buttonStyles } from '@/components/base/Button';
import {
  accuracyBarClass,
  accuracyTextClass,
  weakestCourses,
  type CourseStat,
} from '@/lib/courseStats';

type CourseScorePanelProps = {
  stats: CourseStat[];
};

/** 정답률에 따라 강조 카드의 어투와 색을 다르게 준다. 높은 정답률은 '부족'으로 부르지 않는다. */
function highlightStyle(accuracy: number) {
  if (accuracy >= 100) {
    return {
      box: 'bg-secondary-50 border-secondary-200',
      chip: 'bg-secondary-100 text-secondary-900',
      label: '전 과정 만점',
      labelText: 'text-secondary-900',
      icon: 'ri-award-line',
      cta: '이 과정 복습하기',
      action: 'outline' as const,
    };
  }
  if (accuracy >= 80) {
    return {
      box: 'bg-secondary-50 border-secondary-200',
      chip: 'bg-secondary-100 text-secondary-900',
      label: '가장 낮은 정답률',
      labelText: 'text-secondary-900',
      icon: 'ri-thumb-up-line',
      cta: '이 과정 복습하기',
      action: 'outline' as const,
    };
  }
  if (accuracy >= 60) {
    return {
      box: 'bg-accent-50 border-accent-200',
      chip: 'bg-accent-100 text-accent-900',
      label: '조금 더 보완할 과정',
      labelText: 'text-accent-900',
      icon: 'ri-focus-3-line',
      cta: '이 과정 복습하기',
      action: 'secondary' as const,
    };
  }
  return {
    box: 'bg-primary-50 border-primary-200',
    chip: 'bg-primary-100 text-primary-700',
    label: '가장 부족한 과정',
    labelText: 'text-primary-700',
    icon: 'ri-alert-line',
    cta: '이 과정 보완하기',
    action: 'primary' as const,
  };
}

export default function CourseScorePanel({ stats }: CourseScorePanelProps) {
  const ranked = weakestCourses(stats);
  const weakest = ranked[0] ?? null;
  const attemptedCount = ranked.length;
  const totalAccuracy =
    ranked.length === 0
      ? 0
      : Math.round(
          ranked.reduce((sum, stat) => sum + stat.correctCount, 0) /
            Math.max(1, ranked.reduce((sum, stat) => sum + stat.answeredCount, 0)) *
            100,
        );

  const highlight = weakest ? highlightStyle(weakest.accuracy) : null;

  const ordered = [...stats].sort((a, b) => {
    const aDone = a.answeredCount > 0 ? 0 : 1;
    const bDone = b.answeredCount > 0 ? 0 : 1;
    if (aDone !== bDone) return aDone - bDone;
    if (aDone === 0) return a.accuracy - b.accuracy;
    return 0;
  });

  return (
    <section className="mt-7 md:mt-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h2 className="font-heading text-[18px] md:text-[27px] font-black text-foreground-950">
            과정별 정답률
          </h2>
          <p className="mt-0.5 text-[12.5px] md:text-[18px] text-foreground-500 leading-[1.7] md:leading-normal">
            세부 업무 점수를 과정 단위로 합산했어요. 과정별 정답률을 비교해 보완할 곳을 확인하세요.
          </p>
        </div>
        <p className="text-[12px] md:text-[17.5px] text-foreground-500 whitespace-nowrap">
          응시한 과정 {attemptedCount}개 · 전체 정답률 {totalAccuracy}%
        </p>
      </div>

      {weakest ? (
        <div className="mt-4 grid lg:grid-cols-[1fr_1.6fr] gap-4">
          <div className={`border rounded-lg p-4 md:p-5 animate-fade-up ${highlight?.box ?? ''}`}>
            <div className="flex items-center gap-2">
              <span className={`w-8 h-8 md:w-9 md:h-9 rounded-md flex items-center justify-center shrink-0 ${highlight?.chip ?? ''}`}>
                <i className={`${highlight?.icon ?? 'ri-alert-line'} text-[19px] md:text-[24px]`}></i>
              </span>
              <p className={`text-[11.5px] md:text-[16.5px] font-label font-bold ${highlight?.labelText ?? ''}`}>
                {highlight?.label}
              </p>
            </div>

            <p className="mt-2.5 md:mt-3 font-heading text-[20px] md:text-[30px] font-black text-foreground-950 leading-tight">
              {weakest.name}
            </p>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className={`font-heading text-[26px] md:text-[36px] font-black leading-none ${accuracyTextClass(weakest.accuracy)}`}>
                {weakest.accuracy}
              </span>
              <span className="text-[13px] md:text-[19px] font-bold text-foreground-500">% 정답률</span>
            </p>

            <div className="mt-3 h-2 rounded-full bg-background-50 border border-background-200 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${accuracyBarClass(weakest.accuracy)}`}
                style={{ width: `${weakest.accuracy}%` }}
              ></div>
            </div>

            <p className="mt-2.5 text-[12.5px] md:text-[17px] text-foreground-600 leading-[1.7] md:leading-relaxed">
              {weakest.accuracy >= 100
                ? `응시한 ${attemptedCount}개 과정 모두 만점이에요. 지금 흐름을 그대로 유지해 주세요.`
                : `세부 업무 ${weakest.attemptedSubjects} / ${weakest.totalSubjects}개를 응시했고, 합산 ${weakest.answeredCount}문항 중 ${weakest.correctCount}문항을 맞혔어요.`}
              {weakest.accuracy >= 80 && weakest.accuracy < 100
                ? ' 충분히 높은 정답률이라 꼭 보완해야 하는 과정은 아니에요.'
                : ''}
            </p>

            <Link
              to={`/subjects/${encodeURIComponent(weakest.name)}?level=basic`}
              className={buttonStyles(highlight?.action ?? 'primary', 'sm', 'mt-4 w-full')}
            >
              <i className="ri-play-line text-[21px]"></i>
              {highlight?.cta}
            </Link>
          </div>

          <div className="bg-background-50 border border-background-200 rounded-lg p-4 md:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading text-[15px] md:text-[19.5px] font-black text-foreground-950">
                과정별 정답률 비교
              </h3>
              <span className="text-[11.5px] md:text-[15.5px] text-foreground-500 whitespace-nowrap">낮은 순</span>
            </div>

            <ul className="mt-3 space-y-2.5">
              {ordered.map((stat) => (
                <li key={stat.name} className="flex items-center gap-2 md:gap-2.5">
                  <span className="w-7 h-7 md:w-8 md:h-8 shrink-0 rounded-md bg-background-100 border border-background-200 text-foreground-700 flex items-center justify-center">
                    <i className={`${stat.icon} text-[17px] md:text-[21px]`}></i>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] md:text-[18px] font-bold text-foreground-900 whitespace-nowrap">
                        {stat.name}
                      </p>
                      <p
                        className={[
                          'text-[12px] md:text-[17px] font-label font-bold whitespace-nowrap',
                          stat.answeredCount > 0
                            ? accuracyTextClass(stat.accuracy)
                            : 'text-foreground-400',
                        ].join(' ')}
                      >
                        {stat.answeredCount > 0 ? `${stat.accuracy}%` : '미응시'}
                      </p>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-background-200 overflow-hidden">
                      <div
                        className={[
                          'h-full rounded-full transition-all duration-500',
                          stat.answeredCount > 0 ? accuracyBarClass(stat.accuracy) : 'bg-background-300',
                        ].join(' ')}
                        style={{ width: `${stat.answeredCount > 0 ? stat.accuracy : 0}%` }}
                      ></div>
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] md:text-[15.5px] text-foreground-500 whitespace-nowrap">
                    {stat.attemptedSubjects}/{stat.totalSubjects} 업무
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="mt-4 bg-background-50 border border-background-200 rounded-lg py-8 md:py-10 px-4 text-center">
          <i className="ri-bar-chart-2-line text-[26px] md:text-[30px] text-foreground-400"></i>
          <p className="mt-2 text-[15px] md:text-[19px] font-bold text-foreground-800">
            아직 과정 점수가 없어요
          </p>
          <p className="mt-1 text-[12.5px] md:text-[17.5px] text-foreground-500">
            세부 업무를 하나라도 응시하면 과정별 정답률이 이곳에 표시됩니다.
          </p>
        </div>
      )}
    </section>
  );
}