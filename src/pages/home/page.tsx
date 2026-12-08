import { useMemo } from 'react';
import SiteHeader from '@/components/feature/SiteHeader';
import HeroBanner from '@/pages/home/components/HeroBanner';
import GroupCard from '@/pages/home/components/GroupCard';
import ProgressPanel from '@/pages/home/components/ProgressPanel';
import CourseScorePanel from '@/pages/home/components/CourseScorePanel';
import PracticalSummaryCard from '@/pages/home/components/PracticalSummaryCard';
import usePracticalRecords from '@/hooks/usePracticalRecords';
import useServerAttempts from '@/hooks/useServerAttempts';
import { getSession } from '@/lib/quizStore';
import { buildSubjectGroups, useCatalog } from '@/lib/catalog';
import { useCourses } from '@/lib/courses';
import { buildCourseStats } from '@/lib/courseStats';

export default function Home() {
  const { subjects, loading, error, reload } = useCatalog();
  const { courses } = useCourses();
  const session = getSession();
  // 응시 기록은 로그인한 쿠코드의 서버 기록만 사용한다. (기기 저장 기록과 섞지 않음)
  const {
    attempts,
    error: attemptsError,
    reload: reloadAttempts,
  } = useServerAttempts(session?.code ?? '', subjects);
  const { records: practicalRecords, loading: practicalLoading, error: practicalError, reload: reloadPractical } =
    usePracticalRecords(session?.code ?? '', 20);

  const groups = useMemo(() => buildSubjectGroups(subjects, courses), [subjects, courses]);
  const courseStats = useMemo(
    () => buildCourseStats(subjects, attempts, courses),
    [subjects, attempts, courses],
  );
  const totalQuestions = subjects.reduce((sum, subject) => sum + subject.questions.length, 0);
  const completedCount = attempts.filter((attempt) => attempt.total > 0).length;
  const averageScore =
    completedCount === 0
      ? 0
      : Math.round(
          attempts.reduce((sum, attempt) => sum + (attempt.score / attempt.total) * 100, 0) /
            completedCount,
        );
  const wrongCount = attempts.reduce(
    (sum, attempt) => sum + attempt.answers.filter((answer) => !answer.isCorrect).length,
    0,
  );
  const nextSubject = subjects.find(
    (subject) => !attempts.some((attempt) => attempt.subjectId === subject.id),
  );

  return (
    <div className="min-h-screen bg-background-100 flex flex-col">
      <SiteHeader />

      <main className="flex-1 w-full max-w-[1520px] mx-auto px-4 md:px-6 lg:px-10 py-4 md:py-7 pb-16 md:pb-20">
        <div>
          {error || attemptsError ? (
            <div className="mb-3 bg-primary-50 border border-primary-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2">
              <p className="flex-1 text-[18.5px] text-primary-700">{error || attemptsError}</p>
              <button
                type="button"
                onClick={() => {
                  reload();
                  reloadAttempts();
                }}
                className="self-start sm:self-auto inline-flex items-center gap-1 h-10 px-3.5 rounded-md border border-primary-300 bg-background-50 text-[18px] font-label font-bold text-primary-700 hover:bg-primary-100 transition-colors whitespace-nowrap cursor-pointer"
              >
                <i className="ri-refresh-line"></i> 다시 시도
              </button>
            </div>
          ) : null}
          <HeroBanner
            completedCount={completedCount}
            totalCount={subjects.length}
            averageScore={averageScore}
            nextSubject={nextSubject}
          />
        </div>

        <section className="mt-7 md:mt-10">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
            <div>
              <h2 className="font-heading text-[20px] md:text-[30px] font-black text-foreground-950">
                과정을 선택하세요
              </h2>
              <p className="mt-1 text-[13px] md:text-[18px] text-foreground-500 leading-[1.7] md:leading-normal">
                과정을 누르면 기본·심화 세부 업무 목록이 열리고, 세부 업무를 누르면 바로 응시할 수 있어요.
              </p>
            </div>
            <p className="text-[12.5px] md:text-[17.5px] text-foreground-500 whitespace-nowrap">
              총 {groups.length}개 과정 · {subjects.length}개 세부 업무
            </p>
          </div>

          {!loading && subjects.length === 0 ? (
            <div className="mt-4 bg-accent-50 border border-accent-200 rounded-lg px-4 py-3.5 flex flex-col sm:flex-row sm:items-center gap-2">
              <p className="flex-1 flex items-start gap-2 text-[13px] md:text-[18px] text-accent-900/85 leading-[1.7] md:leading-relaxed">
                <i className="ri-information-line text-[21px] mt-0.5"></i>
                <span>
                  지금은 예시 데이터가 모두 정리된 상태예요. 매니저가 세부 업무와 문제를
                  등록하면 각 과정의 기본·심화 목록에 바로 표시됩니다.
                </span>
              </p>
            </div>
          ) : null}

          {groups.length > 0 ? (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4">
              {groups.map((group, index) => (
                <GroupCard
                  key={group.name}
                  group={group}
                  attempts={attempts}
                  stat={courseStats.find((stat) => stat.name === group.name)}
                  index={index}
                />
              ))}
            </div>
          ) : (
            <div className="mt-4 bg-background-50 border border-background-200 rounded-lg py-10 md:py-14 px-4 text-center">
              <i className="ri-folder-open-line text-[30px] md:text-[36px] text-foreground-400"></i>
              <p className="mt-2 text-[16px] md:text-[21px] font-bold text-foreground-800">등록된 세부 업무가 없어요</p>
              <p className="mt-1 text-[13px] md:text-[18px] text-foreground-500">
                매니저가 과정과 세부 업무, 문제를 등록하면 이곳에 표시됩니다.
              </p>
            </div>
          )}
        </section>

        <CourseScorePanel stats={courseStats} />

        <PracticalSummaryCard
          records={practicalRecords}
          loading={practicalLoading}
          error={practicalError}
          onRetry={reloadPractical}
        />

        <ProgressPanel
          stats={courseStats}
          wrongCount={wrongCount}
          totalSubjects={subjects.length}
          totalQuestions={totalQuestions}
        />
      </main>
    </div>
  );
}