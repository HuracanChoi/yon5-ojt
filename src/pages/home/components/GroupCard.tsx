import { Link } from 'react-router-dom';
import type { SubjectGroup } from '@/lib/catalog';
import type { Subject } from '@/mocks/subjects';
import type { Attempt } from '@/lib/quizStore';
import { levelLabel, type CourseLevel } from '@/lib/courses';
import { accuracyBarClass, accuracyTextClass, type CourseStat } from '@/lib/courseStats';

type GroupCardProps = {
  group: SubjectGroup;
  attempts: Attempt[];
  stat?: CourseStat;
  index: number;
};

type LevelStat = {
  level: CourseLevel;
  list: Subject[];
  done: number;
  percent: number;
  questions: number;
};

export default function GroupCard({ group, attempts, stat, index }: GroupCardProps) {
  const levels: CourseLevel[] = group.hasAdvanced ? ['basic', 'advanced'] : ['basic'];

  const stats: LevelStat[] = levels.map((level) => {
    const list = level === 'advanced' ? group.advanced : group.basic;
    const done = list.filter((subject) =>
      attempts.some((attempt) => attempt.subjectId === subject.id),
    ).length;
    return {
      level,
      list,
      done,
      percent: list.length === 0 ? 0 : Math.round((done / list.length) * 100),
      questions: list.reduce((sum, subject) => sum + subject.questions.length, 0),
    };
  });

  return (
    <article
      className="flex flex-col bg-background-50 border border-background-200 rounded-lg overflow-hidden hover:border-primary-400 transition-colors animate-fade-up"
      style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
    >
      <div className="p-4 md:p-5">
        <div className="flex items-start gap-2.5 md:gap-3">
          <span className="w-9 h-9 md:w-12 md:h-12 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center shrink-0">
            <i className={`${group.icon} text-[22px] md:text-[30px]`}></i>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11.5px] md:text-[16.5px] font-label font-bold text-foreground-500">과정</p>
            <h3 className="mt-0.5 font-heading text-[18px] md:text-[25px] font-black text-foreground-950 leading-snug">
              {group.name}
            </h3>
          </div>
          {group.hasAdvanced ? (
            <span className="shrink-0 px-1.5 md:px-2 py-0.5 rounded bg-accent-100 border border-accent-200 text-accent-800 text-[11.5px] md:text-[16px] font-label font-bold whitespace-nowrap">
              심화 있음
            </span>
          ) : null}
        </div>

        {group.description ? (
          <p className="mt-2 md:mt-2.5 text-[13px] md:text-[17.5px] text-foreground-600 leading-[1.7] md:leading-relaxed line-clamp-2">
            {group.description}
          </p>
        ) : null}

        <div className="mt-2.5 md:mt-3 flex flex-wrap items-center gap-1.5 text-[11.5px] md:text-[16px]">
          <span className="px-1.5 md:px-2 py-0.5 rounded bg-background-100 border border-background-200 text-foreground-600 font-label font-bold whitespace-nowrap">
            세부 업무 {group.subjects.length}개
          </span>
          <span className="px-1.5 md:px-2 py-0.5 rounded bg-background-100 border border-background-200 text-foreground-600 font-label font-bold whitespace-nowrap">
            총 {group.questionCount}문항
          </span>
        </div>

        {stat ? (
          <div className="mt-2.5 md:mt-3 rounded-md bg-background-100/80 border border-background-200 px-2.5 md:px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11.5px] md:text-[15.5px] font-label font-bold text-foreground-600">
                과정 정답률
              </p>
              <p
                className={[
                  'text-[13px] md:text-[17.5px] font-label font-bold whitespace-nowrap',
                  stat.answeredCount > 0 ? accuracyTextClass(stat.accuracy) : 'text-foreground-400',
                ].join(' ')}
              >
                {stat.answeredCount > 0 ? `${stat.accuracy}%` : '미응시'}
              </p>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-background-200 overflow-hidden">
              <div
                className={[
                  'h-full rounded-full transition-all duration-500',
                  stat.answeredCount > 0 ? accuracyBarClass(stat.accuracy) : 'bg-background-300',
                ].join(' ')}
                style={{ width: `${stat.answeredCount > 0 ? stat.accuracy : 0}%` }}
              ></div>
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-auto border-t border-background-200 divide-y divide-background-200">
        {stats.map((stat) => {
          const advanced = stat.level === 'advanced';
          return (
            <Link
              key={stat.level}
              to={`/subjects/${encodeURIComponent(group.name)}?level=${stat.level}`}
              className="group flex items-center gap-2.5 md:gap-3 px-4 md:px-5 py-2.5 md:py-3 hover:bg-background-100/70 transition-colors"
            >
              <span
                className={[
                  'w-8 h-8 md:w-9 md:h-9 rounded-md flex items-center justify-center shrink-0 border',
                  advanced
                    ? 'bg-accent-100 border-accent-200 text-accent-700'
                    : 'bg-background-100 border-background-200 text-primary-600',
                ].join(' ')}
              >
                <i
                  className={
                    advanced
                      ? 'ri-fire-line text-[19px] md:text-[24px]'
                      : 'ri-checkbox-circle-line text-[19px] md:text-[24px]'
                  }
                ></i>
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[14.5px] md:text-[19px] font-bold text-foreground-950 whitespace-nowrap">
                    {levelLabel(stat.level)} 과정
                  </p>
                  <span className="text-[11.5px] md:text-[16px] font-label font-bold text-foreground-500 whitespace-nowrap">
                    {stat.list.length}개 · {stat.questions}문항
                  </span>
                </div>
                <div className="mt-1 md:mt-1.5 h-1.5 rounded-full bg-background-200 overflow-hidden">
                  <div
                    className={[
                      'h-full rounded-full transition-all duration-500',
                      advanced ? 'bg-accent-500' : 'bg-primary-500',
                    ].join(' ')}
                    style={{ width: `${stat.percent}%` }}
                  ></div>
                </div>
                <p className="mt-1 text-[11.5px] md:text-[15.5px] text-foreground-500">
                  {stat.list.length === 0
                    ? '아직 등록된 세부 업무가 없어요'
                    : `응시 완료 ${stat.done} / ${stat.list.length}`}
                </p>
              </div>

              <i className="ri-arrow-right-s-line text-[19px] md:text-[24px] text-foreground-400 group-hover:text-primary-500 group-hover:translate-x-0.5 transition-transform shrink-0"></i>
            </Link>
          );
        })}
      </div>
    </article>
  );
}