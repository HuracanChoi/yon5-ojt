import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SiteHeader from '@/components/feature/SiteHeader';
import Button, { buttonStyles } from '@/components/base/Button';
import { useCatalog } from '@/lib/catalog';
import {
  PRACTICAL_ADVANCED_COUNT,
  PRACTICAL_BASIC_COUNT,
  PRACTICAL_PASS_SCORE,
  PRACTICAL_TOTAL,
  buildPracticalSet,
  countRegisteredQuestions,
  getPracticalAttempts,
  savePracticalSet,
} from '@/lib/practical';
import { formatCompletedAt, getSession } from '@/lib/quizStore';
import usePracticalRecords from '@/hooks/usePracticalRecords';
import PracticalHistory from '@/pages/practical/components/PracticalHistory';

const guideItems = [
  {
    icon: 'ri-list-check-2',
    title: '25문항 무작위 출제',
    description: '등록된 전체 문제 중 기본 15문항, 심화 10문항을 무작위로 뽑아 출제합니다.',
  },
  {
    icon: 'ri-shuffle-line',
    title: '매번 다른 문제',
    description: '시작할 때마다 문제와 순서가 새로 섞입니다. 과정을 가리지 않고 골고루 출제됩니다.',
  },
  {
    icon: 'ri-time-line',
    title: '충분한 시간 확보',
    description: '한 문항당 1분 정도를 생각하며, 약 25분을 기준으로 여유 있게 풀어 주세요.',
  },
  {
    icon: 'ri-award-line',
    title: '60점 이상 합격',
    description: '제출하면 바로 채점되고, 틀린 문항은 해설과 함께 결과 화면에서 확인할 수 있습니다.',
  },
];

export default function PracticalTestPage() {
  const navigate = useNavigate();
  const { subjects, loading, error, reload } = useCatalog();
  const session = getSession();
  const { records, loading: recordsLoading, error: recordsError, reload: reloadRecords } =
    usePracticalRecords(session?.code ?? '', 12);
  const questionCount = useMemo(() => countRegisteredQuestions(subjects), [subjects]);
  const attempts = useMemo(() => getPracticalAttempts(), []);
  const latest = attempts[0];
  const ready = questionCount >= PRACTICAL_TOTAL;

  const startTest = () => {
    if (!ready) return;
    const set = buildPracticalSet(subjects);
    if (set.questions.length === 0) return;
    savePracticalSet(set);
    navigate('/practical/quiz');
  };

  return (
    <div className="min-h-screen bg-background-100 flex flex-col">
      <SiteHeader />

      <main className="flex-1 w-full max-w-[1520px] mx-auto px-4 md:px-6 lg:px-10 py-5 md:py-8 pb-16 md:pb-20">
        {error ? (
          <div className="mb-3 bg-primary-50 border border-primary-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2">
            <p className="flex-1 text-[13.5px] md:text-[18.5px] text-primary-700">{error}</p>
            <button
              type="button"
              onClick={reload}
              className="self-start sm:self-auto inline-flex items-center gap-1 h-8 px-3 rounded-md border border-primary-300 bg-background-50 text-[13px] md:text-[18px] font-label font-bold text-primary-700 hover:bg-primary-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              <i className="ri-refresh-line"></i> 다시 시도
            </button>
          </div>
        ) : null}

        <section className="bg-background-200 border border-background-300 rounded-lg p-4 md:p-10 animate-fade-up">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-background-50 text-primary-600 text-[12.5px] md:text-[16.5px] font-label font-bold border border-primary-200">
            <i className="ri-timer-flash-line"></i> 실전 테스트
          </span>
          <h1 className="mt-2.5 md:mt-3 font-heading text-[22px] md:text-[45px] font-black leading-[1.3] text-foreground-950">
            배운 업무를 무작위 25문항으로
            <br className="hidden sm:block" /> 한 번에 점검해 보세요
          </h1>
          <p className="mt-2 md:mt-2.5 text-[13px] md:text-[18.5px] text-foreground-700 leading-[1.8] max-w-3xl break-keep">
            모든 OJT 과정이 끝난 뒤 실력을 확인하는 최종 점검입니다.
            기본과 심화 세부 업무에서 고르게 출제되며, 제출 즉시 점수와 문항별 해설을 확인할 수
            있어요.
          </p>

          <div className="mt-4 md:mt-6 bg-background-50 border border-background-300 rounded-lg px-4 md:px-7 py-4 md:py-6">
            <div className="flex items-start gap-2.5 md:gap-3.5">
              <span className="shrink-0 w-7 h-7 md:w-9 md:h-9 rounded-full bg-primary-500 text-background-50 flex items-center justify-center">
                <i className="ri-notification-3-line text-[15px] md:text-[20px]"></i>
              </span>
              <div className="min-w-0 text-[13px] md:text-[18.5px] leading-[1.8] text-foreground-800 break-keep">
                <p>지금부터 실전 테스트를 시작합니다.</p>
                <p className="mt-1">
                  해당 테스트는{' '}
                  <strong className="font-bold text-foreground-950">
                    모든 OJT 과정이 종료된 뒤
                  </strong>{' '}
                  진행해 주세요.
                </p>
                <p className="mt-1">
                  OJT 프로세스를 통해 배운 업무들 중{' '}
                  <strong className="font-bold text-foreground-950">무작위 25문항</strong>이 출제되니
                  신중하게 풀어 주세요.
                </p>

                <div className="mt-3 md:mt-3.5 border-t border-background-300/70 pt-3 md:pt-3.5">
                  <p className="rounded-md bg-accent-50 border-l-2 border-accent-500 px-3 md:px-3.5 py-2 md:py-2.5 text-[12.5px] md:text-[17px] leading-[1.8] font-label text-accent-900 break-keep">
                    <span className="text-accent-600">“</span>
                    해당 테스트는 입사 시험 테스트가 아닌, OJT 과정 중 부족한 부분을
                    체크하기 위해 진행됩니다.
                    <span className="text-accent-600">”</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 md:mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5 md:gap-3">
            <div className="rounded-lg bg-background-50 border border-background-200 px-3.5 py-3 md:px-4 md:py-3.5 flex flex-col gap-1.5">
              <p className="flex items-center gap-1.5 text-[12px] md:text-[16px] text-foreground-500 font-label">
                <i className="ri-file-list-3-line text-[15px] md:text-[19px]"></i> 출제 문항
              </p>
              <p className="flex items-baseline gap-1 font-heading text-[21px] md:text-[28px] font-black leading-none text-foreground-950">
                {PRACTICAL_TOTAL}
                <span className="text-[12.5px] md:text-[16.5px] font-bold text-foreground-500">문항</span>
              </p>
            </div>
            <div className="rounded-lg bg-background-50 border border-background-200 px-3.5 py-3 md:px-4 md:py-3.5 flex flex-col gap-1.5">
              <p className="flex items-center gap-1.5 text-[12px] md:text-[16px] text-foreground-500 font-label">
                <i className="ri-stack-line text-[15px] md:text-[19px]"></i> 출제 비율
              </p>
              <p className="flex items-baseline gap-1.5 font-heading text-[16px] md:text-[21px] font-black leading-none text-foreground-950">
                <span>
                  기본 {PRACTICAL_BASIC_COUNT}
                  <span className="text-[12px] md:text-[15.5px] font-bold text-foreground-500">문항</span>
                </span>
                <span className="text-[14px] md:text-[18px] text-foreground-300">/</span>
                <span>
                  심화 {PRACTICAL_ADVANCED_COUNT}
                  <span className="text-[12px] md:text-[15.5px] font-bold text-foreground-500">문항</span>
                </span>
              </p>
            </div>
            <div className="rounded-lg bg-background-50 border border-background-200 px-3.5 py-3 md:px-4 md:py-3.5 flex flex-col gap-1.5">
              <p className="flex items-center gap-1.5 text-[12px] md:text-[16px] text-foreground-500 font-label">
                <i className="ri-flag-2-line text-[15px] md:text-[19px]"></i> 합격 기준
              </p>
              <p className="flex items-baseline gap-1 font-heading text-[21px] md:text-[28px] font-black leading-none text-primary-600">
                {PRACTICAL_PASS_SCORE}
                <span className="text-[12.5px] md:text-[16.5px] font-bold text-foreground-500">점 이상</span>
              </p>
            </div>
          </div>
        </section>

        <div className="mt-6 grid lg:grid-cols-[1.35fr_1fr] gap-4 lg:gap-5 items-start">
          <section>
            <h2 className="font-heading text-[18px] md:text-[27px] font-black text-foreground-950">진행 안내</h2>
            <ul className="mt-2.5 md:mt-3 grid sm:grid-cols-2 gap-2.5 md:gap-3">
              {guideItems.map((item) => (
                <li
                  key={item.title}
                  className="bg-background-50 border border-background-200 rounded-lg p-3.5 md:p-4"
                >
                  <span className="w-8 h-8 md:w-9 md:h-9 rounded-md bg-secondary-50 border border-secondary-200 text-secondary-900 flex items-center justify-center">
                    <i className={`${item.icon} text-[18px] md:text-[24px]`}></i>
                  </span>
                  <p className="mt-2 md:mt-2.5 text-[14px] md:text-[20px] font-bold text-foreground-950">{item.title}</p>
                  <p className="mt-1 md:mt-1.5 text-[12.5px] md:text-[17px] text-foreground-600 leading-[1.75] break-keep">
                    {item.description}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <aside className="bg-background-50 border border-background-200 rounded-lg p-4 md:p-5">
            <h2 className="font-heading text-[17px] md:text-[24px] font-black text-foreground-950">출제 구성</h2>
            <p className="mt-1.5 text-[12.5px] md:text-[17px] text-foreground-600 leading-[1.75] break-keep">
              기본 업무는 OJT의 핵심 기준이라 비중을 높게 배정했습니다.
              심화 업무는 응용력을 확인할 수 있도록 40%를 담았습니다.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <div className="flex items-center justify-between text-[12.5px] md:text-[17.5px]">
                  <span className="font-label font-bold text-foreground-800">기본 세부 업무</span>
                  <span className="text-foreground-500">60% · {PRACTICAL_BASIC_COUNT}문항</span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-background-200 overflow-hidden">
                  <div className="h-full rounded-full bg-secondary-900" style={{ width: '60%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[12.5px] md:text-[17.5px]">
                  <span className="font-label font-bold text-foreground-800">심화 세부 업무</span>
                  <span className="text-foreground-500">40% · {PRACTICAL_ADVANCED_COUNT}문항</span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-background-200 overflow-hidden">
                  <div className="h-full rounded-full bg-accent-500" style={{ width: '40%' }}></div>
                </div>
              </div>
            </div>

            <div className="mt-4 md:mt-5 rounded-md bg-accent-50 border border-accent-200 px-3 md:px-3.5 py-2.5 md:py-3">
              <p className="flex items-center gap-1.5 text-[12.5px] md:text-[16.5px] font-label font-bold text-accent-900">
                <i className="ri-information-line text-[15px] md:text-[21px]"></i> 한쪽 문제가 부족하면
              </p>
              <p className="mt-1 text-[12.5px] md:text-[17px] text-accent-950/80 leading-[1.75] break-keep">
                등록된 문제 수에 따라 부족한 비중은 다른 단계 문제로 자동으로 채워집니다.
                그래서 항상 25문항으로 출제됩니다.
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-background-200">
              {loading ? (
                <p className="flex items-center gap-2 text-[13px] md:text-[18px] text-foreground-500">
                  <i className="ri-loader-4-line animate-spin"></i> 등록된 문제를 확인하는 중입니다…
                </p>
              ) : (
                <>
                  <p className="flex items-center justify-between text-[13px] md:text-[18px]">
                    <span className="text-foreground-600">현재 등록된 문제</span>
                    <span className="font-label font-bold text-foreground-950">
                      {questionCount}문항
                    </span>
                  </p>
                  {ready ? (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[12.5px] md:text-[17.5px] text-secondary-900">
                      <i className="ri-checkbox-circle-line text-[15px] md:text-[21px]"></i>
                      25문항 구성이 가능해요. 바로 시작할 수 있습니다.
                    </p>
                  ) : (
                    <p className="mt-1.5 flex items-start gap-1.5 text-[12.5px] md:text-[17px] text-primary-700 leading-[1.75] break-keep">
                      <i className="ri-error-warning-line text-[15px] md:text-[20px] mt-0.5"></i>
                      <span>
                        아직 문제가 {PRACTICAL_TOTAL}문항보다 적어 시작할 수 없어요.
                        매니저가 문제를 더 등록하면 자동으로 시작할 수 있습니다.
                      </span>
                    </p>
                  )}
                </>
              )}

              <Button
                size="lg"
                className="w-full mt-4"
                onClick={startTest}
                disabled={!ready || loading}
              >
                <i className="ri-play-fill text-[20px] md:text-[27px]"></i>
                테스트 시작하기
              </Button>
              <p className="mt-2 text-center text-[12px] md:text-[16.5px] text-foreground-500">
                시작하면 25문항이 새로 추첨됩니다.
              </p>
            </div>
          </aside>
        </div>

        <PracticalHistory
          records={records}
          loading={recordsLoading}
          error={recordsError}
          onRetry={reloadRecords}
        />

        {latest && records.length === 0 ? (
          <section className="mt-5 md:mt-6 bg-background-50 border border-background-200 rounded-lg p-4 md:p-5 flex flex-col sm:flex-row sm:items-center gap-3 md:gap-4">
            <span className="w-9 h-9 md:w-11 md:h-11 rounded-md bg-primary-50 border border-primary-100 text-primary-600 flex items-center justify-center shrink-0">
              <i className="ri-history-line text-[20px] md:text-[27px]"></i>
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[12.5px] md:text-[16.5px] font-label font-bold text-primary-600">최근 응시 결과</p>
              <p className="mt-0.5 text-[13.5px] md:text-[19.5px] text-foreground-800 break-keep">
                {formatCompletedAt(latest.completedAt)} ·{' '}
                <strong className="text-foreground-950">
                  {latest.score} / {latest.total} 정답
                </strong>{' '}
                ({Math.round((latest.score / latest.total) * 100)}점)
              </p>
            </div>
            <Link to="/practical/result" className={buttonStyles('outline', 'md')}>
              <i className="ri-file-chart-line text-[18px] md:text-[24px]"></i>
              결과 보기
            </Link>
          </section>
        ) : null}
      </main>
    </div>
  );
}