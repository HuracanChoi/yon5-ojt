import { useMemo, useState } from 'react';
import type { MemberSubjectStat } from '@/lib/adminApi';

export type CourseRow = {
  name: string;
  subjects: MemberSubjectStat[];
  subjectCount: number;
  answeredCount: number;
  correctCount: number;
  accuracy: number;
};

function rate(correct: number, answered: number): number {
  return answered === 0 ? 0 : Math.round((correct / answered) * 100);
}

/**
 * 세부 업무 목록을 과정 이름으로 묶어 과정 단위 정답률을 만든다.
 * 세부 업무는 문항 수가 적어 편차가 크기 때문에 과정 단위로 합산해 비교한다.
 * 과정 순서는 '과정 관리'에 등록된 순서(courseOrder)를 그대로 따른다.
 */
export function buildCourseRows(
  subjects: MemberSubjectStat[],
  courseOrder: string[] = [],
): CourseRow[] {
  const rows = new Map<string, MemberSubjectStat[]>();

  subjects.forEach((subject) => {
    const name = (subject.category ?? '').trim() || '공통';
    const list = rows.get(name) ?? [];
    list.push(subject);
    rows.set(name, list);
  });

  const orderIndex = new Map<string, number>();
  courseOrder.forEach((name, index) => {
    orderIndex.set(name.trim(), index);
  });

  return Array.from(rows.entries())
    .map(([name, list]) => {
      const answeredCount = list.reduce((sum, item) => sum + item.answeredCount, 0);
      const correctCount = list.reduce((sum, item) => sum + item.correctCount, 0);
      const sorted = [...list].sort((a, b) => {
        const aDone = a.answeredCount > 0 ? 0 : 1;
        const bDone = b.answeredCount > 0 ? 0 : 1;
        if (aDone !== bDone) return aDone - bDone;
        if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
        return a.title.localeCompare(b.title, 'ko');
      });
      return {
        name,
        subjects: sorted,
        subjectCount: list.length,
        answeredCount,
        correctCount,
        accuracy: rate(correctCount, answeredCount),
      };
    })
    .sort((a, b) => {
      const aIndex = orderIndex.get(a.name) ?? Number.MAX_SAFE_INTEGER;
      const bIndex = orderIndex.get(b.name) ?? Number.MAX_SAFE_INTEGER;
      if (aIndex !== bIndex) return aIndex - bIndex;
      return a.name.localeCompare(b.name, 'ko');
    });
}

function barClass(accuracy: number, answered: number): string {
  if (answered === 0) return 'bg-background-300';
  if (accuracy < 60) return 'bg-primary-500';
  if (accuracy < 80) return 'bg-accent-500';
  return 'bg-secondary-500';
}

function valueClass(accuracy: number, answered: number): string {
  if (answered === 0) return 'text-foreground-400';
  if (accuracy < 60) return 'text-primary-600';
  if (accuracy < 80) return 'text-accent-700';
  return 'text-secondary-700';
}

type CourseAccuracyPanelProps = {
  rows: CourseRow[];
};

export default function CourseAccuracyPanel({ rows }: CourseAccuracyPanelProps) {
  // 한 번에 한 과정만 펼쳐서 목록이 길어지지 않도록 한다.
  const [openName, setOpenName] = useState('');
  const allOpen = useMemo(
    () => rows.length > 0 && rows.every((row) => row.name === openName),
    [rows, openName],
  );

  const toggle = (name: string) => {
    setOpenName((prev) => (prev === name ? '' : name));
  };

  return (
    <section className="mt-3 bg-background-50 border border-background-200 rounded-lg p-4 md:p-5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="font-heading text-[21.5px] font-black text-foreground-950">과정별 정답률</h2>
        <div className="flex items-center gap-2">
          <span className="text-[15.5px] text-foreground-500 whitespace-nowrap">과정 순서</span>
          <button
            type="button"
            onClick={() => setOpenName(allOpen ? '' : (rows[0]?.name ?? ''))}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-background-200 bg-background-50 text-[15px] font-label font-bold text-foreground-700 hover:border-primary-300 hover:text-primary-600 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <i className="ri-list-unordered text-[17px]"></i>
            과정 펼치기
          </button>
        </div>
      </div>

      <p className="mt-1 flex items-center gap-1.5 text-[15.5px] text-foreground-500">
        <i className="ri-arrow-down-s-line text-[18px] text-foreground-400"></i>
        과정을 누르면 그 과정의 세부 업무 정답률을 볼 수 있어요.
      </p>

      <ul className="mt-2.5 space-y-2">
        {rows.map((row) => {
          const expanded = openName === row.name;
          const panelId = `course-panel-${encodeURIComponent(row.name)}`;
          return (
            <li
              key={row.name}
              className={[
                'rounded-lg border transition-colors overflow-hidden',
                expanded ? 'border-primary-200 bg-background-100/60' : 'border-background-200',
              ].join(' ')}
            >
              <button
                type="button"
                onClick={() => toggle(row.name)}
                aria-expanded={expanded}
                aria-controls={panelId}
                className="w-full text-left px-3 md:px-3.5 py-2.5 flex items-center gap-3 hover:bg-background-100/70 transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[16.5px] md:text-[18px] font-bold text-foreground-900 truncate">
                      {row.name}
                    </p>
                    <p
                      className={[
                        'text-[16.5px] md:text-[17px] font-label font-bold whitespace-nowrap',
                        valueClass(row.accuracy, row.answeredCount),
                      ].join(' ')}
                    >
                      {row.answeredCount === 0 ? '미응시' : `${row.accuracy}%`}
                    </p>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-background-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barClass(
                        row.accuracy,
                        row.answeredCount,
                      )}`}
                      style={{ width: `${row.answeredCount === 0 ? 0 : row.accuracy}%` }}
                    ></div>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[14.5px] md:text-[15.5px] text-foreground-500">
                    <span>세부 업무 {row.subjectCount}개</span>
                    <span className="text-foreground-300">·</span>
                    <span>
                      {row.answeredCount === 0
                        ? '아직 응시 기록이 없어요'
                        : `${row.answeredCount}문항 중 ${row.correctCount}문항 정답`}
                    </span>
                  </p>
                </div>
                <span className="shrink-0 w-7 h-7 rounded-md bg-background-50 border border-background-200 text-foreground-600 flex items-center justify-center">
                  <i
                    className={[
                      'text-[19px] transition-transform',
                      expanded ? 'ri-subtract-line' : 'ri-add-line',
                    ].join(' ')}
                  ></i>
                </span>
              </button>

              {expanded ? (
                <ul
                  id={panelId}
                  className="border-t border-background-200 bg-background-50 divide-y divide-background-200"
                >
                  {row.subjects.map((subject) => {
                    const subjectRatio = rate(subject.correctCount, subject.answeredCount);
                    return (
                      <li key={subject.id} className="px-3 md:px-3.5 py-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-[16px] md:text-[17px] font-bold text-foreground-900 truncate">
                              {subject.title}
                            </p>
                            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[14.5px] md:text-[15.5px] text-foreground-500">
                              <span>문제 {subject.questionCount}문항</span>
                              <span className="text-foreground-300">·</span>
                              <span>
                                푼 문제 {subject.answeredCount} / 맞힌 문제{' '}
                                {subject.correctCount}
                              </span>
                              <span className="text-foreground-300">·</span>
                              <span>응시 {subject.attemptCount}회</span>
                            </p>
                          </div>
                          <span className="shrink-0 text-right">
                            <span
                              className={[
                                'block font-heading text-[19px] font-black leading-none',
                                subject.answeredCount === 0
                                  ? 'text-foreground-400'
                                  : 'text-foreground-950',
                              ].join(' ')}
                            >
                              {subject.answeredCount === 0 ? '미응시' : subjectRatio}
                              {subject.answeredCount === 0 ? null : (
                                <span className="text-[14px] font-bold text-foreground-500">%</span>
                              )}
                            </span>
                            <span className="mt-0.5 block text-[14.5px] text-foreground-500 whitespace-nowrap">
                              {subject.lastScore !== null && subject.lastTotal !== null
                                ? `최근 ${subject.lastScore}/${subject.lastTotal}`
                                : '응시 전'}
                            </span>
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full rounded-full bg-background-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${barClass(
                              subjectRatio,
                              subject.answeredCount,
                            )}`}
                            style={{
                              width: `${subject.answeredCount === 0 ? 0 : subjectRatio}%`,
                            }}
                          ></div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>

      {rows.length === 0 ? (
        <div className="mt-2 bg-background-50 border border-background-200 rounded-lg py-8 text-center text-foreground-500">
          <p className="text-[17px]">등록된 세부 업무가 없어요.</p>
        </div>
      ) : null}
    </section>
  );
}