import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import SiteHeader from '@/components/feature/SiteHeader';
import SubjectCard from '@/pages/home/components/SubjectCard';
import { buttonStyles } from '@/components/base/Button';
import { buildSubjectGroups, subjectsOfLevel, useCatalog } from '@/lib/catalog';
import useServerAttempts from '@/hooks/useServerAttempts';
import { getSession } from '@/lib/quizStore';
import { levelLabel, useCourses, type CourseLevel } from '@/lib/courses';

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default function SubjectGroupPage() {
  const { groupKey = '' } = useParams();
  const groupName = safeDecode(groupKey);
  const [searchParams, setSearchParams] = useSearchParams();
  const { subjects, loading, error, reload } = useCatalog();
  const { courses } = useCourses();
  const session = getSession();
  // 응시 기록은 로그인한 쿠코드의 서버 기록만 사용한다. (기기 저장 기록과 섞지 않음)
  const {
    attempts,
    loading: attemptsLoading,
    error: attemptsError,
    reload: reloadAttempts,
  } = useServerAttempts(session?.code ?? '', subjects);
  const busy = loading || attemptsLoading;
  const loadError = error || attemptsError;
  const retryAll = () => {
    reload();
    reloadAttempts();
  };

  const group = useMemo(
    () => buildSubjectGroups(subjects, courses).find((item) => item.name === groupName) ?? null,
    [subjects, courses, groupName],
  );

  const requestedLevel: CourseLevel =
    searchParams.get('level') === 'advanced' ? 'advanced' : 'basic';
  const level: CourseLevel = group?.hasAdvanced ? requestedLevel : 'basic';
  const list = group ? subjectsOfLevel(group, level) : [];

  const completed = list.filter((subject) =>
    attempts.some((attempt) => attempt.subjectId === subject.id),
  ).length;
  const percent = list.length === 0 ? 0 : Math.round((completed / list.length) * 100);
  const levelQuestions = list.reduce((sum, subject) => sum + subject.questions.length, 0);

  const switchLevel = (next: CourseLevel) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('level', next);
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <div className="min-h-screen bg-background-100 flex flex-col">
      <SiteHeader />

      <main className="flex-1 w-full max-w-[1520px] mx-auto px-4 md:px-6 lg:px-10 py-4 md:py-7 pb-16 md:pb-20">
        <div className="flex items-center gap-1.5 md:gap-2 text-[13px] md:text-[18px] text-foreground-500 flex-wrap">
          <Link to="/" className="hover:text-primary-600">
            홈
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <span className="text-foreground-700 font-label font-bold">{groupName || '과정'}</span>
        </div>

        {busy ? (
          <div className="mt-4 bg-background-50 border border-background-200 rounded-lg py-16 flex flex-col items-center gap-3 text-foreground-500">
            <i className="ri-loader-4-line text-[28px] md:text-[36px] animate-spin"></i>
            <p className="text-[15px] md:text-[21px]">세부 업무를 불러오는 중입니다…</p>
          </div>
        ) : null}

        {!busy && loadError ? (
          <div className="mt-4 bg-primary-50 border border-primary-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2">
            <p className="flex-1 text-[13.5px] md:text-[18.5px] text-primary-700">{loadError}</p>
            <button
              type="button"
              onClick={retryAll}
              className="self-start sm:self-auto inline-flex items-center gap-1 h-9 md:h-10 px-3 md:px-3.5 rounded-md border border-primary-300 bg-background-50 text-[13px] md:text-[18px] font-label font-bold text-primary-700 hover:bg-primary-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              <i className="ri-refresh-line"></i> 다시 시도
            </button>
          </div>
        ) : null}

        {!busy && !group ? (
          <div className="mt-4 bg-background-50 border border-background-200 rounded-lg py-16 px-4 text-center">
            <i className="ri-folder-unknow-line text-[28px] md:text-[36px] text-foreground-400"></i>
            <p className="mt-2 text-[15px] md:text-[21px] font-bold text-foreground-800">과정을 찾을 수 없어요</p>
            <p className="mt-1 text-[13px] md:text-[18px] text-foreground-500">
              홈에서 과정을 다시 선택해 주세요.
            </p>
            <Link to="/" className={buttonStyles('primary', 'md', 'mt-5')}>
              <i className="ri-arrow-left-line text-[18px] md:text-[24px]"></i>
              과정 목록으로
            </Link>
          </div>
        ) : null}

        {group ? (
          <>
            <section className="mt-3 bg-background-50 border border-background-200 rounded-lg p-4 md:p-6">
              <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
                <div className="flex items-center gap-2.5 md:gap-3 flex-1 min-w-0">
                  <span className="w-9 h-9 md:w-12 md:h-12 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center shrink-0">
                    <i className={`${group.icon} text-[22px] md:text-[30px]`}></i>
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] md:text-[16.5px] font-label font-bold text-primary-600">과정</p>
                    <h1 className="font-heading text-[21px] md:text-[34px] font-black text-foreground-950 leading-tight">
                      {group.name}
                    </h1>
                    <p className="mt-1 text-[13px] md:text-[18px] text-foreground-500 break-keep">
                      {group.description || '과정에 속한 세부 업무를 확인합니다.'}
                    </p>
                  </div>
                </div>

                <div className="md:w-[280px] shrink-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-background-100 border border-background-200 text-foreground-700 text-[12px] md:text-[16px] font-label font-bold whitespace-nowrap">
                      기본 {group.basic.length}개
                    </span>
                    {group.hasAdvanced ? (
                      <span className="px-2 py-0.5 rounded bg-accent-100 border border-accent-200 text-accent-800 text-[12px] md:text-[16px] font-label font-bold whitespace-nowrap">
                        심화 {group.advanced.length}개
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[12.5px] md:text-[16.5px] text-foreground-500">
                    <span>{levelLabel(level)} 응시 완료</span>
                    <span className="font-label font-bold text-foreground-800">
                      {completed} / {list.length}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-background-200 overflow-hidden">
                    <div
                      className={[
                        'h-full rounded-full transition-all duration-500',
                        level === 'advanced' ? 'bg-accent-500' : 'bg-primary-500',
                      ].join(' ')}
                      style={{ width: `${percent}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </section>

            <section className="mt-6">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                <div>
                  <h2 className="font-heading text-[17px] md:text-[27px] font-black text-foreground-950">
                    세부 업무
                  </h2>
                  <p className="mt-1 text-[13px] md:text-[17.5px] text-foreground-500">
                    {levelLabel(level)} 세부 업무 {list.length}개 · 총 {levelQuestions}문항
                  </p>
                </div>

                {group.hasAdvanced ? (
                  <div className="flex items-center gap-1 px-1 py-1 rounded-full bg-background-100 border border-background-200 self-start sm:self-auto">
                    {(['basic', 'advanced'] as CourseLevel[]).map((item) => {
                      const count =
                        item === 'advanced' ? group.advanced.length : group.basic.length;
                      const active = level === item;
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => switchLevel(item)}
                          className={[
                            'px-3 md:px-3.5 h-7 md:h-8 rounded-full text-[13px] md:text-[18.5px] font-label font-bold whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-1',
                            active
                              ? item === 'advanced'
                                ? 'bg-accent-500 text-foreground-950'
                                : 'bg-primary-500 text-white'
                              : 'text-foreground-600 hover:text-foreground-950',
                          ].join(' ')}
                        >
                          {levelLabel(item)}
                          <span
                            className={
                              active
                                ? item === 'advanced'
                                  ? 'text-foreground-900/70'
                                  : 'text-white/70'
                                : 'text-foreground-400'
                            }
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <span className="self-start sm:self-auto px-2.5 py-1 rounded-md bg-background-100 border border-background-200 text-[12.5px] md:text-[16.5px] font-label font-bold text-foreground-600 whitespace-nowrap">
                    이 과정은 기본 단계만 운영합니다
                  </span>
                )}
              </div>

              {list.length > 0 ? (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {list.map((subject, index) => (
                    <SubjectCard
                      key={subject.id}
                      subject={subject}
                      attempt={
                        attempts.find((attempt) => attempt.subjectId === subject.id) ?? null
                      }
                      index={index}
                    />
                  ))}
                </div>
              ) : (
                <div className="mt-4 bg-background-50 border border-background-200 rounded-lg py-14 px-4 text-center">
                  <i className="ri-folder-open-line text-[28px] md:text-[36px] text-foreground-400"></i>
                  <p className="mt-2 text-[15px] md:text-[21px] font-bold text-foreground-800">
                    아직 {levelLabel(level)} 세부 업무가 없어요
                  </p>
                  <p className="mt-1 text-[13px] md:text-[18px] text-foreground-500 break-keep">
                    매니저가 이 과정에 {levelLabel(level)} 세부 업무를 등록하면 여기에 표시됩니다.
                  </p>
                  <Link to="/admin/questions" className={buttonStyles('outline', 'md', 'mt-5')}>
                    <i className="ri-settings-3-line text-[18px] md:text-[24px]"></i>
                    세부 업무 등록하기
                  </Link>
                </div>
              )}
            </section>

            <div className="mt-7">
              <Link to="/" className={buttonStyles('outline', 'md')}>
                <i className="ri-arrow-left-line text-[18px] md:text-[24px]"></i>
                다른 과정 보기
              </Link>
            </div>
          </>
        ) : null}
      </main>
    </div>
  );
}