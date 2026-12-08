import { Link, useSearchParams } from 'react-router-dom';
import SiteHeader from '@/components/feature/SiteHeader';
import { buttonStyles } from '@/components/base/Button';
import PracticalReview from '@/pages/practical/components/PracticalReview';
import { PRACTICAL_PASS_SCORE } from '@/lib/practical';
import { formatCompletedAt, getSession } from '@/lib/quizStore';
import { useCatalog } from '@/lib/catalog';
import useServerPracticalResult from '@/hooks/useServerPracticalResult';

export default function PracticalResultPage() {
  const [searchParams] = useSearchParams();
  const attemptId = searchParams.get('attempt')?.trim() || undefined;
  const {
    subjects,
    loading: catalogLoading,
    error: catalogError,
    reload: reloadCatalog,
  } = useCatalog();
  const session = getSession();
  // 기기에 남은 기록은 쓰지 않고, 로그인한 쿠코드의 서버 응시 기록만 가져온다.
  // 제출 이후 정답이 수정되었더라도 현재 정답 기준으로 다시 채점해 보여 준다.
  const { attempt, loading, error, reload } = useServerPracticalResult(
    session?.code ?? '',
    subjects,
    attemptId,
  );

  const busy = loading || catalogLoading;
  const loadError = error || catalogError;
  const retry = () => {
    if (catalogError) reloadCatalog();
    reload();
  };

  if (busy) {
    return (
      <div className="min-h-screen bg-background-100 flex flex-col">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="bg-background-50 border border-background-200 rounded-lg p-8 text-center max-w-md">
            <i className="ri-loader-4-line animate-spin text-[36px] text-primary-500"></i>
            <p className="mt-3 text-[15px] md:text-[19.5px] text-foreground-600 leading-relaxed">
              내 실전 테스트 결과를 불러오는 중입니다…
            </p>
          </div>
        </main>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-background-100 flex flex-col">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="bg-background-50 border border-background-200 rounded-lg p-8 text-center max-w-md">
            <i className="ri-error-warning-line text-[45px] text-primary-500"></i>
            <h1 className="mt-3 font-heading text-[20px] md:text-[27px] font-black text-foreground-950">
              결과를 불러오지 못했어요
            </h1>
            <p className="mt-1.5 text-[15px] md:text-[19.5px] text-foreground-600 leading-relaxed break-keep">
              {loadError}
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              <button type="button" onClick={retry} className={buttonStyles('primary', 'md')}>
                <i className="ri-refresh-line text-[18px] md:text-[24px]"></i>
                다시 시도
              </button>
              <Link to="/practical" className={buttonStyles('outline', 'md')}>
                실전 테스트로
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!attempt) {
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
              이 쿠코드로 제출한 실전 테스트 기록이 없어요. 먼저 응시하면 점수와 문항별 해설을
              확인할 수 있어요.
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              <Link to="/" className={buttonStyles('outline', 'md')}>
                홈으로
              </Link>
              <Link to="/practical" className={buttonStyles('primary', 'md')}>
                실전 테스트 시작
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const percent = Math.round((attempt.score / attempt.total) * 100);
  const passed = percent >= PRACTICAL_PASS_SCORE;
  const wrongCount = attempt.answers.filter((answer) => !answer.isCorrect).length;
  const basicPercent =
    attempt.basicTotal === 0 ? 0 : Math.round((attempt.basicScore / attempt.basicTotal) * 100);
  const advancedPercent =
    attempt.advancedTotal === 0 ? 0 : Math.round((attempt.advancedScore / attempt.advancedTotal) * 100);

  return (
    <div className="min-h-screen bg-background-100 flex flex-col">
      <SiteHeader />

      <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 md:px-6 lg:px-10 py-5 md:py-8 pb-16 md:pb-20">
        <div className="flex items-center gap-2 text-[14px] md:text-[18px] text-foreground-500 flex-wrap">
          <Link to="/" className="hover:text-primary-600">
            홈
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <Link to="/practical" className="hover:text-primary-600">
            실전 테스트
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
                  합격 기준 {PRACTICAL_PASS_SCORE}점
                </span>
                <span className="px-2 py-1 rounded bg-accent-50 text-accent-900 text-[13px] md:text-[16.5px] font-label font-bold border border-accent-200">
                  실전 테스트
                </span>
              </div>
              <h1 className="mt-2 font-heading text-[22px] md:text-[36px] font-black text-foreground-950">
                실전 테스트 결과
              </h1>
              <p className="mt-1.5 text-[15px] md:text-[19.5px] text-foreground-600 leading-relaxed">
                {passed
                  ? '기준 점수를 넘었어요. 틀린 문항의 해설만 확인하면 마무리됩니다.'
                  : '기준 점수에 조금 못 미쳤어요. 아래 해설을 읽고 다시 도전해 보세요.'}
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
                <Link to="/practical" className={buttonStyles('primary', 'md')}>
                  <i className="ri-refresh-line text-[18px] md:text-[24px]"></i>
                  다시 응시하기
                </Link>
                <Link to="/" className={buttonStyles('outline', 'md')}>
                  <i className="ri-home-5-line text-[18px] md:text-[24px]"></i>
                  홈으로
                </Link>
              </div>
            </div>
          </div>

          <div className="px-5 md:px-8 py-4 border-t border-background-200 bg-background-100/50 grid sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between text-[13.5px] md:text-[17.5px]">
                <span className="font-label font-bold text-foreground-800">기본 세부 업무</span>
                <span className="text-foreground-600">
                  {attempt.basicScore} / {attempt.basicTotal} · {basicPercent}%
                </span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-background-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-secondary-900 transition-all duration-500"
                  style={{ width: `${basicPercent}%` }}
                ></div>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-[13.5px] md:text-[17.5px]">
                <span className="font-label font-bold text-foreground-800">심화 세부 업무</span>
                <span className="text-foreground-600">
                  {attempt.advancedScore} / {attempt.advancedTotal} · {advancedPercent}%
                </span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-background-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-accent-500 transition-all duration-500"
                  style={{ width: `${advancedPercent}%` }}
                ></div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-8">
          <div className="flex items-end justify-between">
            <h2 className="font-heading text-[20px] md:text-[27px] font-black text-foreground-950">문항별 리뷰</h2>
            <p className="text-[14px] md:text-[18px] text-foreground-500">총 {attempt.total}문항</p>
          </div>
          <PracticalReview attempt={attempt} />
        </section>
      </main>
    </div>
  );
}