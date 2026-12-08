import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import SiteHeader from '@/components/feature/SiteHeader';
import { buttonStyles } from '@/components/base/Button';
import { useCatalog } from '@/lib/catalog';
import { useCourses } from '@/lib/courses';
import {
  accuracyBarClass,
  accuracyTextClass,
  courseNameOf,
  courseStanding,
  courseStandingLabel,
  courseWeakRank,
  buildCourseStats,
} from '@/lib/courseStats';
import { formatCompletedAt, getSession } from '@/lib/quizStore';
import useServerAttempts from '@/hooks/useServerAttempts';

const optionLabels = ['①', '②', '③', '④'];

export default function ResultPage() {
  const { subjectId = '' } = useParams();
  const { subjects, loading } = useCatalog();
  const { courses } = useCourses();
  const subject = subjects.find((item) => item.id === subjectId);
  // 제출 이후 정답이 수정되었더라도 현재 정답 기준으로 다시 채점해 보여 준다.
  // 응시 기록은 로그인한 쿠코드의 서버 기록만 사용한다. (기기 저장 기록과 섞지 않음)
  const session = getSession();
  const {
    attempts: allAttempts,
    loading: attemptsLoading,
    error: attemptsError,
    reload: reloadAttempts,
  } = useServerAttempts(session?.code ?? '', subjects);
  const attempt = allAttempts.find((item) => item.subjectId === subjectId) ?? null;
  const courseStats = useMemo(
    () => buildCourseStats(subjects, allAttempts, courses),
    [subjects, allAttempts, courses],
  );

  if (loading || attemptsLoading) {
    return (
      <div className="min-h-screen bg-background-100 flex flex-col">
        <SiteHeader />
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="flex flex-col items-center gap-3 text-foreground-500">
            <i className="ri-loader-4-line text-[36px] animate-spin"></i>
            <p className="text-[16px] md:text-[21px]">결과를 불러오는 중입니다…</p>
          </div>
        </div>
      </div>
    );
  }

  if (attemptsError) {
    return (
      <div className="min-h-screen bg-background-100 flex flex-col">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="bg-background-50 border border-background-200 rounded-lg p-8 text-center max-w-md">
            <i className="ri-error-warning-line text-[45px] text-primary-500"></i>
            <h1 className="mt-3 font-heading text-[20px] md:text-[27px] font-black text-foreground-950">
              응시 기록을 불러오지 못했어요
            </h1>
            <p className="mt-1.5 text-[15px] md:text-[19.5px] text-foreground-600 leading-relaxed">
              {attemptsError}
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={reloadAttempts}
                className="inline-flex items-center gap-1 h-9 px-3 rounded-md border border-background-300 text-[15px] md:text-[19.5px] font-label font-bold text-foreground-700 hover:border-primary-400 hover:text-primary-600 transition-colors cursor-pointer"
              >
                <i className="ri-refresh-line"></i> 다시 시도
              </button>
              <Link to="/" className={buttonStyles('primary', 'md')}>
                홈으로
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!subject || !attempt) {
    return (
      <div className="min-h-screen bg-background-100 flex flex-col">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="bg-background-50 border border-background-200 rounded-lg p-8 text-center max-w-md">
            <i className="ri-file-chart-line text-[45px] text-foreground-400"></i>
            <h1 className="mt-3 font-heading text-[20px] md:text-[27px] font-black text-foreground-950">
              아직 결과가 없어요
            </h1>
            <p className="mt-1.5 text-[15px] md:text-[19.5px] text-foreground-600 leading-relaxed">
              이 세부 업무를 먼저 응시하면 점수와 오답 해설을 확인할 수 있어요.
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              <Link to="/" className={buttonStyles('outline', 'md')}>
                세부 업무 목록
              </Link>
              <Link
                to={subject ? `/quiz/${subject.id}` : '/'}
                className={buttonStyles('primary', 'md')}
              >
                지금 응시하기
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const percent = Math.round((attempt.score / attempt.total) * 100);
  const passed = percent >= 60;
  const wrongCount = attempt.answers.filter((answer) => !answer.isCorrect).length;
  const nextSubject = subjects.find((item) => item.id !== subject.id);

  const courseName = courseNameOf(subject);
  const currentCourse = courseStats.find((stat) => stat.name === courseName) ?? null;
  const courseRank = courseWeakRank(courseStats, courseName);
  const courseAccuracy = currentCourse?.accuracy ?? 0;
  const courseStandingValue = courseStanding(courseAccuracy);
  const courseBadgeLabel =
    currentCourse && courseRank > 0 ? courseStandingLabel(courseAccuracy, courseRank) : '';
  const courseBadgeClass =
    courseStandingValue === 'weak'
      ? 'bg-primary-50 text-primary-700 border-primary-200'
      : courseStandingValue === 'watch'
        ? 'bg-accent-100 text-accent-900 border-accent-200'
        : 'bg-secondary-100 text-secondary-900 border-secondary-200';
  const peerSubjects = subjects.filter(
    (item) => courseNameOf(item) === courseName && item.id !== subject.id,
  );

  return (
    <div className="min-h-screen bg-background-100 flex flex-col">
      <SiteHeader />

      <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 md:px-6 lg:px-10 py-5 md:py-8 pb-16 md:pb-20">
        <div className="flex items-center gap-2 text-[14px] md:text-[18px] text-foreground-500">
          <Link to="/" className="hover:text-primary-600">
            홈
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <Link to={`/quiz/${subject.id}`} className="hover:text-primary-600">
            {subject.shortTitle}
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <span className="text-foreground-700 font-label font-bold">결과</span>
        </div>

        <section className="mt-3 bg-background-50 border border-background-200 rounded-lg overflow-hidden animate-fade-up">
          <div className="p-5 md:p-8 grid md:grid-cols-[auto_1fr] gap-6 md:gap-9 items-center">
            <div className="flex justify-center">
              <div
                className="relative w-32 h-32 md:w-36 md:h-36 rounded-full"
                style={{
                  background: `conic-gradient(oklch(var(--primary-500)) ${percent}%, oklch(var(--background-200)) 0)`,
                }}
              >
                <div className="absolute inset-[10px] rounded-full bg-background-50 flex flex-col items-center justify-center border border-background-200">
                  <p className="font-heading text-[34px] md:text-[54px] font-black text-foreground-950 leading-none">
                    {percent}
                    <span className="text-[18px] md:text-[24px] font-bold text-foreground-500">점</span>
                  </p>
                  <p className="mt-1 text-[13px] md:text-[16.5px] text-foreground-500">
                    {attempt.score} / {attempt.total} 정답
                  </p>
                </div>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={[
                    'px-2 py-1 rounded text-[13px] md:text-[16.5px] font-label font-bold text-white',
                    passed ? 'bg-secondary-500 text-foreground-950' : 'bg-primary-500',
                  ].join(' ')}
                >
                  {passed ? '합격' : '재응시 권장'}
                </span>
                <span className="px-2 py-1 rounded bg-background-100 text-foreground-600 text-[13px] md:text-[16.5px] font-label font-bold border border-background-200">
                  합격 기준 60점
                </span>
              </div>
              <h1 className="mt-2 font-heading text-[22px] md:text-[36px] font-black text-foreground-950">
                {subject.title}
              </h1>
              <p className="mt-1.5 text-[15px] md:text-[19.5px] text-foreground-600 leading-relaxed">
                {passed
                  ? '기준 점수를 넘었어요. 틀린 문항만 오답노트로 복습하면 마무리됩니다.'
                  : '기준 점수에 조금 못 미쳤어요. 오답 해설을 읽고 다시 풀어 보세요.'}
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2 max-w-md">
                <div className="rounded-md bg-background-100 border border-background-200 px-3 py-2.5">
                  <p className="text-[13px] md:text-[16.5px] text-foreground-500">정답</p>
                  <p className="font-heading text-[18px] md:text-[24px] font-black text-foreground-950">
                    {attempt.score}문항
                  </p>
                </div>
                <div className="rounded-md bg-primary-50 border border-primary-100 px-3 py-2.5">
                  <p className="text-[13px] md:text-[16.5px] text-primary-700">오답</p>
                  <p className="font-heading text-[18px] md:text-[24px] font-black text-primary-700">
                    {wrongCount}문항
                  </p>
                </div>
                <div className="rounded-md bg-background-100 border border-background-200 px-3 py-2.5">
                  <p className="text-[13px] md:text-[16.5px] text-foreground-500">응시 일시</p>
                  <p className="font-label text-[14px] md:text-[18px] font-bold text-foreground-800 mt-0.5">
                    {formatCompletedAt(attempt.completedAt)}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Link
                  to={`/quiz/${subject.id}`}
                  className={buttonStyles('primary', 'md')}
                >
                  <i className="ri-refresh-line text-[18px] md:text-[24px]"></i>
                  다시 풀기
                </Link>
                <Link to="/wrong-notes" className={buttonStyles('outline', 'md')}>
                  <i className="ri-file-edit-line text-[18px] md:text-[24px]"></i>
                  오답노트 {wrongCount > 0 ? `(${wrongCount})` : ''}
                </Link>
                {nextSubject ? (
                  <Link to={`/quiz/${nextSubject.id}`} className={buttonStyles('ghost', 'md')}>
                    다음 세부 업무
                    <i className="ri-arrow-right-s-line text-[20px] md:text-[27px]"></i>
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        <section className="mt-4 grid lg:grid-cols-[1.1fr_1fr] gap-4">
          <div className="bg-background-50 border border-background-200 rounded-lg p-4 md:p-5 animate-fade-up">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-md bg-background-100 border border-background-200 text-foreground-700 flex items-center justify-center shrink-0">
                  <i className={`${subject.icon} text-[20px] md:text-[26px]`}></i>
                </span>
                <div>
                  <p className="text-[12.5px] md:text-[15.5px] font-label font-bold text-foreground-500">
                    과정 단위 평가
                  </p>
                  <p className="font-heading text-[16px] md:text-[21px] font-black text-foreground-950">
                    {courseName} 과정
                  </p>
                </div>
              </div>
              {courseBadgeLabel ? (
                <span
                  className={[
                    'px-2 py-1 rounded text-[12.5px] md:text-[15.5px] font-label font-bold border whitespace-nowrap',
                    courseBadgeClass,
                  ].join(' ')}
                >
                  {courseBadgeLabel}
                </span>
              ) : null}
            </div>

            {currentCourse ? (
              <>
                <p className="mt-3.5 flex items-baseline gap-1.5">
                  <span
                    className={`font-heading text-[24px] md:text-[33px] font-black leading-none ${accuracyTextClass(
                      currentCourse.accuracy,
                    )}`}
                  >
                    {currentCourse.accuracy}
                  </span>
                  <span className="text-[14px] md:text-[18px] font-bold text-foreground-500">
                    % 과정 정답률
                  </span>
                </p>

                <div className="mt-2.5 h-2 rounded-full bg-background-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${accuracyBarClass(
                      currentCourse.accuracy,
                    )}`}
                    style={{ width: `${currentCourse.accuracy}%` }}
                  ></div>
                </div>

                <p className="mt-2.5 text-[13.5px] md:text-[17px] text-foreground-600 leading-relaxed">
                  이 과정 {currentCourse.totalSubjects}개 세부 업무 중{' '}
                  {currentCourse.attemptedSubjects}개를 응시했고, 합산{' '}
                  {currentCourse.answeredCount}문항 가운데 {currentCourse.correctCount}문항을
                  맞혔어요.{' '}
                  {currentCourse.accuracy >= 80
                    ? '정답률이 충분히 높아요. 필요한 부분만 가볍게 복습하면 됩니다.'
                    : '세부 업무 한두 문항보다 과정 전체 흐름으로 판단해 주세요.'}
                </p>
              </>
            ) : null}

            <Link
              to={`/subjects/${encodeURIComponent(courseName)}?level=${subject.level}`}
              className={buttonStyles('outline', 'sm', 'mt-3.5')}
            >
              <i className="ri-folder-open-line text-[16px] md:text-[21px]"></i>
              {courseName} 과정 전체 보기
            </Link>
          </div>

          <div className="bg-background-50 border border-background-200 rounded-lg p-4 md:p-5">
            <h3 className="font-heading text-[15px] md:text-[19.5px] font-black text-foreground-950">
              이 과정의 다른 세부 업무
            </h3>
            {peerSubjects.length === 0 ? (
              <p className="mt-2 text-[13.5px] md:text-[17px] text-foreground-500 leading-relaxed">
                이 과정에 등록된 다른 세부 업무가 없어요.
              </p>
            ) : (
              <ul className="mt-2.5 divide-y divide-background-200">
                {peerSubjects.slice(0, 6).map((item) => {
                  const peer = allAttempts.find((entry) => entry.subjectId === item.id);
                  const peerPercent =
                    peer && peer.total > 0 ? Math.round((peer.score / peer.total) * 100) : null;
                  return (
                    <li key={item.id} className="py-2.5 flex items-center gap-2.5">
                      <span className="w-8 h-8 shrink-0 rounded-md bg-background-100 border border-background-200 text-foreground-700 flex items-center justify-center">
                        <i className={`${item.icon} text-[16px] md:text-[21px]`}></i>
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] md:text-[17.5px] font-bold text-foreground-900 truncate">
                          {item.shortTitle}
                        </p>
                        <p className="text-[12.5px] md:text-[15.5px] text-foreground-500">
                          {item.questions.length}문항
                        </p>
                      </div>
                      <span
                        className={[
                          'shrink-0 text-[13px] md:text-[16.5px] font-label font-bold whitespace-nowrap',
                          peerPercent === null ? 'text-foreground-400' : 'text-foreground-800',
                        ].join(' ')}
                      >
                        {peerPercent === null ? '미응시' : `${peerPercent}%`}
                      </span>
                      <Link
                        to={peerPercent === null ? `/quiz/${item.id}` : `/result/${item.id}`}
                        className="shrink-0 text-[13px] md:text-[16.5px] font-label font-bold text-foreground-600 hover:text-primary-600 px-1 py-1 whitespace-nowrap"
                      >
                        {peerPercent === null ? '풀기' : '결과'}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section className="mt-8">
          <div className="flex items-end justify-between">
            <h2 className="font-heading text-[20px] md:text-[27px] font-black text-foreground-950">문항별 리뷰</h2>
            <p className="text-[14px] md:text-[18px] text-foreground-500">총 {attempt.total}문항</p>
          </div>

          <ul className="mt-3 space-y-3">
            {subject.questions.map((question, index) => {
              const record = attempt.answers.find((answer) => answer.questionId === question.id);
              const picked = record?.selectedIndex ?? -1;
              const correct = record?.isCorrect ?? false;
              return (
                <li
                  key={question.id}
                  className="bg-background-50 border border-background-200 rounded-lg overflow-hidden animate-fade-up"
                  style={{ animationDelay: `${Math.min(index, 5) * 50}ms` }}
                >
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-background-200 bg-background-100/60">
                    <div className="flex items-center gap-2">
                      <span
                        className={[
                          'w-6 h-6 rounded text-[13px] md:text-[16.5px] font-label font-bold flex items-center justify-center text-white',
                          correct ? 'bg-secondary-500 text-foreground-950' : 'bg-primary-500',
                        ].join(' ')}
                      >
                        {index + 1}
                      </span>
                      <span className="text-[14px] md:text-[18px] font-label font-bold text-foreground-700">
                        {correct ? '정답' : '오답'}
                      </span>
                    </div>
                    <i
                      className={
                        correct
                          ? 'ri-checkbox-circle-fill text-secondary-300'
                          : 'ri-close-circle-fill text-primary-500'
                      }
                    ></i>
                  </div>

                  <div className="p-4">
                    <p className="text-[16px] md:text-[21px] font-bold text-foreground-950 leading-relaxed whitespace-pre-line break-words">
                      {question.question}
                    </p>

                    <div className="mt-3 grid sm:grid-cols-2 gap-2">
                      <div
                        className={[
                          'rounded-md px-3 py-2 border',
                          correct
                            ? 'bg-secondary-50 border-secondary-200'
                            : 'bg-primary-50 border-primary-100',
                        ].join(' ')}
                      >
                        <p className="text-[13px] md:text-[16.5px] font-label font-bold text-foreground-500">
                          내가 고른 답
                        </p>
                        <p className="mt-0.5 text-[14.5px] md:text-[18.5px] text-foreground-900 leading-relaxed">
                          {picked >= 0
                            ? `${optionLabels[picked]} ${question.options[picked]}`
                            : '응답하지 않음'}
                        </p>
                      </div>
                      <div className="rounded-md px-3 py-2 border bg-background-100 border-background-200">
                        <p className="text-[13px] md:text-[16.5px] font-label font-bold text-foreground-500">정답</p>
                        <p className="mt-0.5 text-[14.5px] md:text-[18.5px] text-foreground-900 leading-relaxed">
                          {optionLabels[question.answerIndex]} {question.options[question.answerIndex]}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 rounded-md bg-accent-50 border border-accent-200 px-3 py-2.5">
                      <p className="flex items-center gap-1.5 text-[13px] md:text-[16.5px] font-label font-bold text-accent-800">
                        <i className="ri-lightbulb-line text-[16px] md:text-[21px]"></i> 해설
                      </p>
                      <p className="mt-1 text-[14.5px] md:text-[18.5px] text-accent-950/80 leading-relaxed whitespace-pre-line break-words">
                        {question.explanation}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
    </div>
  );
}