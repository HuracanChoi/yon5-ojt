import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SiteHeader from '@/components/feature/SiteHeader';
import Button from '@/components/base/Button';
import QuestionImage from '@/components/feature/QuestionImage';
import QuestionText from '@/components/feature/QuestionText';
import SubmitModal from '@/pages/quiz/components/SubmitModal';
import ReportDialog from '@/pages/quiz/components/ReportDialog';
import {
  clearPracticalSet,
  loadPracticalSet,
  toPracticalAttempt,
} from '@/lib/practical';
import { levelLabel } from '@/lib/courses';
import { getSession } from '@/lib/quizStore';
import { savePracticalAttemptToServer } from '@/lib/practicalApi';

const optionLabels = ['①', '②', '③', '④'];

export default function PracticalQuizPage() {
  const navigate = useNavigate();
  const set = useMemo(() => loadPracticalSet(), []);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const questions = set?.questions ?? [];

  if (!set || questions.length === 0) {
    return (
      <div className="min-h-screen bg-background-100 flex flex-col">
        <SiteHeader />
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="bg-background-50 border border-background-200 rounded-lg p-8 text-center max-w-md">
            <i className="ri-timer-flash-line text-[45px] text-foreground-400"></i>
            <h1 className="mt-3 font-heading text-[20px] md:text-[27px] font-black text-foreground-950">
              진행 중인 테스트가 없어요
            </h1>
            <p className="mt-1.5 text-[15px] md:text-[19.5px] text-foreground-600 leading-relaxed">
              실전 테스트를 시작하면 25문항이 새로 추첨됩니다. 안내 화면에서 다시 시작해 주세요.
            </p>
            <Link
              to="/practical"
              className="inline-flex items-center gap-1 mt-4 h-11 px-4 rounded-md bg-primary-500 text-white text-[15px] md:text-[19.5px] font-label font-bold hover:bg-primary-600 transition-colors"
            >
              실전 테스트로 이동 <i className="ri-arrow-right-line"></i>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const question = questions[currentIndex];
  const selectedIndex = answers[question.key];
  const answeredCount = questions.filter((item) => answers[item.key] !== undefined).length;
  const progress = Math.round((answeredCount / questions.length) * 100);
  const isLast = currentIndex === questions.length - 1;

  const selectOption = (optionIndex: number) => {
    setAnswers((prev) => ({ ...prev, [question.key]: optionIndex }));
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError('');
    const attempt = toPracticalAttempt(set, answers);
    try {
      await savePracticalAttemptToServer(getSession(), attempt);
    } catch {
      setSubmitting(false);
      setSubmitError('응시 결과를 서버에 저장하지 못했어요. 잠시 후 다시 제출해 주세요.');
      return;
    }
    clearPracticalSet();
    navigate('/practical/result', { replace: true });
  };

  const requestSubmit = () => {
    if (submitting) return;
    if (answeredCount < questions.length) {
      setShowModal(true);
      return;
    }
    handleSubmit();
  };

  return (
    <div className="min-h-screen bg-background-100 flex flex-col">
      <SiteHeader />

      <main className="flex-1 w-full max-w-[1520px] mx-auto px-4 md:px-6 lg:px-10 py-4 md:py-7 pb-16">
        <div className="flex items-center gap-2 text-[14px] md:text-[18px] text-foreground-500 flex-wrap">
          <Link to="/practical" className="hover:text-primary-600">
            실전 테스트
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <span className="text-foreground-700 font-label font-bold">응시 중</span>
        </div>

        {submitError ? (
          <div className="mt-3 bg-primary-50 border border-primary-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2">
            <p className="flex-1 text-[13.5px] md:text-[18.5px] text-primary-700 break-keep">{submitError}</p>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="self-start sm:self-auto inline-flex items-center gap-1 h-8 px-3 rounded-md border border-primary-300 bg-background-50 text-[13px] md:text-[18px] font-label font-bold text-primary-700 hover:bg-primary-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              <i className="ri-refresh-line"></i> 다시 제출
            </button>
          </div>
        ) : null}

        <div className="mt-2 flex items-end justify-between gap-3">
          <div>
            <p className="text-[13px] md:text-[16.5px] font-label font-bold text-primary-600">무작위 25문항</p>
            <h1 className="font-heading text-[24px] md:text-[40px] font-black text-foreground-950">
              실전 테스트
            </h1>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[13px] md:text-[16.5px] text-foreground-500">진행률</p>
            <p className="font-heading text-[18px] md:text-[24px] font-black text-foreground-950">
              {answeredCount}
              <span className="text-[14px] md:text-[18px] font-bold text-foreground-500"> / {questions.length}</span>
            </p>
          </div>
        </div>

        <div className="mt-3 h-2 rounded-full bg-background-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-primary-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          ></div>
        </div>

        <div className="mt-5 grid lg:grid-cols-[1fr_300px] gap-4 lg:gap-5 items-start">
          <section className="bg-background-50 border border-background-200 rounded-lg overflow-hidden animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 md:px-10 py-4 border-b border-background-200 bg-background-100/60">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded bg-primary-500 text-white text-[14px] md:text-[18px] font-label font-bold flex items-center justify-center">
                  {currentIndex + 1}
                </span>
                <span className="text-[14px] md:text-[18px] font-label font-bold text-foreground-700">
                  문제 {currentIndex + 1} / {questions.length}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-flex items-center gap-1 text-[13px] md:text-[16.5px] text-foreground-500">
                  <i className="ri-checkbox-multiple-line"></i> 1개만 선택
                </span>
                <button
                  type="button"
                  onClick={() => setShowReport(true)}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-background-200 bg-background-50 text-[13px] md:text-[16px] font-label font-bold text-foreground-600 hover:text-accent-800 hover:border-accent-300 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <i className="ri-flag-2-line text-[16px] md:text-[19px]"></i>
                  문제 신고
                </button>
              </div>
            </div>

            <div className="p-6 md:p-10">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded bg-background-100 text-foreground-700 text-[13px] md:text-[16.5px] font-label font-bold border border-background-200">
                  {question.course}
                </span>
                <span className="px-2 py-0.5 rounded bg-background-100 text-foreground-700 text-[13px] md:text-[16.5px] font-label font-bold border border-background-200">
                  {question.subjectTitle}
                </span>
                <span
                  className={[
                    'px-2 py-0.5 rounded text-[13px] md:text-[16.5px] font-label font-bold border',
                    question.level === 'advanced'
                      ? 'bg-accent-50 text-accent-900 border-accent-200'
                      : 'bg-secondary-50 text-secondary-900 border-secondary-200',
                  ].join(' ')}
                >
                  {levelLabel(question.level)}
                </span>
              </div>

              <h2 className="mt-3 font-heading text-[19.5px] md:text-[34px] font-bold text-foreground-950 leading-[1.55] md:leading-[1.5] whitespace-pre-line break-words">
                <QuestionText text={question.question.question} />
              </h2>

              {question.question.image ? (
                <div className="mt-5">
                  <QuestionImage
                    src={question.question.image}
                    alt={question.question.imageAlt ?? '문제 참고 이미지'}
                    title={`${question.subjectTitle} 문제 참고 이미지 · 눌러서 크게 보기`}
                  />
                  <p className="mt-1.5 flex items-center gap-1.5 text-[13px] md:text-[16.5px] text-foreground-500">
                    <i className="ri-zoom-in-line text-[20px]"></i>
                    이미지를 누르면 크게 볼 수 있어요.
                  </p>
                </div>
              ) : null}

              <div className="mt-6 space-y-3.5">
                {question.question.options.map((option, optionIndex) => {
                  const active = selectedIndex === optionIndex;
                  return (
                    <button
                      key={`${question.key}-${optionIndex}`}
                      type="button"
                      onClick={() => selectOption(optionIndex)}
                      className={[
                        'w-full text-left flex items-start gap-4 p-4 md:p-5 rounded-md border transition-colors cursor-pointer',
                        active
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-background-200 bg-background-50 hover:border-primary-300 hover:bg-primary-50/40',
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'shrink-0 w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center text-[15px] md:text-[19.5px] font-label font-bold border',
                          active
                            ? 'bg-primary-500 text-white border-primary-500'
                            : 'bg-background-100 text-foreground-600 border-background-300',
                        ].join(' ')}
                      >
                        {optionLabels[optionIndex]}
                      </span>
                      <span
                        className={[
                          'text-[16px] md:text-[22px] leading-[1.6] md:leading-[1.55] pt-1',
                          active ? 'text-foreground-950 font-bold' : 'text-foreground-800',
                        ].join(' ')}
                      >
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="mt-3 flex items-center gap-1.5 text-[13.5px] md:text-[17.5px] text-foreground-500">
                <i className="ri-information-line text-[15.5px] md:text-[21px]"></i>
                보기를 하나 선택하고 다음 문제로 넘어가세요.
              </p>
            </div>

            <div className="px-6 md:px-10 py-5 border-t border-background-200 flex items-center justify-between gap-2">
              <Button
                variant="outline"
                size="md"
                onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))}
                disabled={currentIndex === 0}
              >
                <i className="ri-arrow-left-s-line text-[20px] md:text-[27px]"></i>
                이전
              </Button>

              {isLast ? (
                <Button size="md" onClick={requestSubmit} disabled={submitting}>
                  <i className="ri-check-double-line text-[20px] md:text-[27px]"></i>
                  {submitting ? '채점 중…' : '제출하고 채점'}
                </Button>
              ) : (
                <Button
                  size="md"
                  onClick={() =>
                    setCurrentIndex((index) => Math.min(questions.length - 1, index + 1))
                  }
                >
                  다음
                  <i className="ri-arrow-right-s-line text-[20px] md:text-[27px]"></i>
                </Button>
              )}
            </div>
          </section>

          <aside className="bg-background-50 border border-background-200 rounded-lg p-5 lg:sticky lg:top-24">
            <p className="text-[14px] md:text-[18px] font-label font-bold text-foreground-900">문항 바로가기</p>
            <div className="mt-2.5 grid grid-cols-5 lg:grid-cols-4 gap-1.5">
              {questions.map((item, index) => {
                const answered = answers[item.key] !== undefined;
                const current = index === currentIndex;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setCurrentIndex(index)}
                    className={[
                      'h-9 rounded-md text-[13.5px] md:text-[17px] font-label font-bold border transition-colors cursor-pointer',
                      current
                        ? 'bg-primary-500 text-white border-primary-500'
                        : answered
                          ? 'bg-primary-50 text-primary-700 border-primary-200'
                          : 'bg-background-50 text-foreground-500 border-background-200 hover:border-primary-300',
                    ].join(' ')}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-background-200">
              <p className="flex items-center justify-between text-[13.5px] md:text-[17.5px] text-foreground-600">
                <span>응답 완료</span>
                <span className="font-label font-bold text-foreground-900">
                  {answeredCount} / {questions.length}
                </span>
              </p>
              <p className="flex items-center justify-between mt-1.5 text-[13.5px] md:text-[17.5px] text-foreground-600">
                <span>문항 구성</span>
                <span className="font-label font-bold text-foreground-900">
                  기본 {questions.filter((item) => item.level === 'basic').length} · 심화{' '}
                  {questions.filter((item) => item.level === 'advanced').length}
                </span>
              </p>
            </div>

            <Button
              variant="secondary"
              size="sm"
              className="w-full mt-3"
              onClick={requestSubmit}
              disabled={submitting}
            >
              <i className="ri-send-plane-line text-[18px] md:text-[24px]"></i>
              {submitting ? '채점 중…' : '지금 제출하기'}
            </Button>

            <p className="mt-3 flex items-start gap-1.5 text-[13px] md:text-[16.5px] text-foreground-500 leading-relaxed">
              <i className="ri-lock-2-line text-[15.5px] md:text-[21px] mt-0.5"></i>
              중간에 나가도 이 기기에서는 이어서 풀 수 있어요. 제출하면 결과가 바로 채점됩니다.
            </p>
          </aside>
        </div>
      </main>

      {showModal ? (
        <SubmitModal
          unanswered={questions.length - answeredCount}
          onCancel={() => setShowModal(false)}
          onConfirm={() => {
            setShowModal(false);
            handleSubmit();
          }}
        />
      ) : null}

      {showReport ? (
        <ReportDialog
          questionId={question.question.id}
          subjectId={question.subjectId}
          onClose={() => setShowReport(false)}
        />
      ) : null}
    </div>
  );
}