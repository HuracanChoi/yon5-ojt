import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import SiteHeader from '@/components/feature/SiteHeader';
import Button from '@/components/base/Button';
import QuestionImage from '@/components/feature/QuestionImage';
import QuestionText from '@/components/feature/QuestionText';
import SubmitModal from '@/pages/quiz/components/SubmitModal';
import ReportDialog from '@/pages/quiz/components/ReportDialog';
import { getSession, saveAttempt, type AnswerRecord } from '@/lib/quizStore';
import { isBackendReady } from '@/lib/supabase';
import { saveAttemptToServer } from '@/lib/attemptsApi';
import { useCatalog } from '@/lib/catalog';

const optionLabels = ['①', '②', '③', '④'];

export default function QuizPage() {
  const { subjectId = '' } = useParams();
  const navigate = useNavigate();
  const { subjects, loading, error, reload } = useCatalog();
  const subject = useMemo(
    () => subjects.find((item) => item.id === subjectId),
    [subjects, subjectId],
  );

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saveError, setSaveError] = useState('');

  if (loading) {
    return (
      <div className="min-h-screen bg-background-100 flex flex-col">
        <SiteHeader />
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="flex flex-col items-center gap-3 text-foreground-500">
            <i className="ri-loader-4-line text-[36px] animate-spin"></i>
            <p className="text-[15.5px] md:text-[21px]">문제를 불러오는 중입니다…</p>
          </div>
        </div>
      </div>
    );
  }

  if (!subject) {
    return (
      <div className="min-h-screen bg-background-100 flex flex-col">
        <SiteHeader />
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="bg-background-50 border border-background-200 rounded-lg p-8 text-center max-w-md">
            <i className="ri-file-unknow-line text-[45px] text-foreground-400"></i>
            <h1 className="mt-3 font-heading text-[20px] md:text-[27px] font-black text-foreground-950">
              세부 업무를 찾을 수 없어요
            </h1>
            <p className="mt-1.5 text-[15px] md:text-[19.5px] text-foreground-600">
              {error || '목록에서 다시 세부 업무를 선택해 주세요.'}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={reload}
                className="inline-flex items-center gap-1 h-9 px-3 rounded-md border border-background-300 text-[15px] md:text-[19.5px] font-label font-bold text-foreground-700 hover:border-primary-400 hover:text-primary-600 transition-colors cursor-pointer"
              >
                <i className="ri-refresh-line"></i> 다시 시도
              </button>
              <Link
                to="/"
                className="inline-flex items-center gap-1 h-9 px-3 rounded-md bg-primary-500 text-white text-[15px] md:text-[19.5px] font-label font-bold hover:bg-primary-600 transition-colors"
              >
                세부 업무 목록으로 <i className="ri-arrow-right-line"></i>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const questions = subject.questions;

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-background-100 flex flex-col">
        <SiteHeader />
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="bg-background-50 border border-background-200 rounded-lg p-8 text-center max-w-md">
            <i className="ri-file-list-3-line text-[45px] text-foreground-400"></i>
            <h1 className="mt-3 font-heading text-[20px] md:text-[27px] font-black text-foreground-950">
              아직 문제가 없어요
            </h1>
            <p className="mt-1.5 text-[15px] md:text-[19.5px] text-foreground-600 leading-relaxed">
              이 세부 업무에 문제가 등록되면 응시할 수 있어요. 매니저에게 문의해 주세요.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-1 mt-4 text-[15px] md:text-[19.5px] font-label font-bold text-primary-600"
            >
              세부 업무 목록으로 <i className="ri-arrow-right-line"></i>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const question = questions[currentIndex];
  const selectedIndex = answers[question.id];
  const answeredCount = questions.filter((item) => answers[item.id] !== undefined).length;
  const progress = Math.round((answeredCount / questions.length) * 100);
  const isLast = currentIndex === questions.length - 1;

  const selectOption = (optionIndex: number) => {
    setAnswers((prev) => ({ ...prev, [question.id]: optionIndex }));
  };

  const handleSubmit = async () => {
    if (submitting) return;

    const records: AnswerRecord[] = questions.map((item) => {
      const picked = answers[item.id];
      return {
        questionId: item.id,
        selectedIndex: picked === undefined ? -1 : picked,
        isCorrect: picked === item.answerIndex,
      };
    });
    const score = records.filter((record) => record.isCorrect).length;

    const attempt = {
      subjectId: subject.id,
      score,
      total: questions.length,
      answers: records,
      completedAt: new Date().toISOString(),
    };

    // 서버가 연결되지 않은 환경에서도 결과를 볼 수 있도록 먼저 이 기기에 저장한다.
    saveAttempt(attempt);

    const session = getSession();
    if (isBackendReady && session) {
      setSubmitting(true);
      setSaveError('');
      try {
        await saveAttemptToServer(session, attempt);
      } catch {
        setSubmitting(false);
        setSaveError('응시 기록을 서버에 저장하지 못했어요. 잠시 후 다시 제출해 주세요.');
        return;
      }
      setSubmitting(false);
    }

    navigate(`/result/${subject.id}`, { replace: true });
  };

  const requestSubmit = () => {
    if (submitting) return;
    if (answeredCount < questions.length) {
      setShowModal(true);
      return;
    }
    void handleSubmit();
  };

  return (
    <div className="min-h-screen bg-background-100 flex flex-col">
      <SiteHeader />

      <main className="flex-1 w-full max-w-[1520px] mx-auto px-4 md:px-6 lg:px-10 py-4 md:py-7 pb-16">
        <div className="flex items-center gap-2 text-[14px] md:text-[18px] text-foreground-500 flex-wrap">
          <Link to="/" className="hover:text-primary-600">
            홈
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <Link
            to={`/subjects/${encodeURIComponent(subject.category)}`}
            className="hover:text-primary-600"
          >
            {subject.category}
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <span className="text-foreground-700 font-label font-bold">{subject.shortTitle}</span>
        </div>

        <div className="mt-2 flex items-end justify-between gap-3">
          <div>
            <p className="text-[13px] md:text-[16.5px] font-label font-bold text-primary-600">{subject.category}</p>
            <h1 className="font-heading text-[24px] md:text-[40px] font-black text-foreground-950">
              {subject.title}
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
            <div className="flex items-center justify-between gap-2 px-6 md:px-10 py-5 border-b border-background-200 bg-background-100/60">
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
              <h2 className="font-heading text-[19.5px] md:text-[34px] font-bold text-foreground-950 leading-[1.55] md:leading-[1.5] whitespace-pre-line break-words">
                <QuestionText text={question.question} />
              </h2>

              {question.image ? (
                <div className="mt-5">
                  <QuestionImage
                    src={question.image}
                    alt={question.imageAlt ?? '문제 참고 이미지'}
                    title={`${subject.shortTitle} 문제 참고 이미지 · 눌러서 크게 보기`}
                  />
                  <p className="mt-1.5 flex items-center gap-1.5 text-[13px] md:text-[16.5px] text-foreground-500">
                    <i className="ri-zoom-in-line text-[20px]"></i>
                    이미지를 누르면 크게 볼 수 있어요.
                  </p>
                </div>
              ) : null}

              <div className="mt-6 space-y-3.5">
                {question.options.map((option, optionIndex) => {
                  const active = selectedIndex === optionIndex;
                  return (
                    <button
                      key={`${question.id}-${optionIndex}`}
                      type="button"
                      onClick={() => selectOption(optionIndex)}
                      className={[
                        'w-full text-left flex items-start gap-4 p-5 md:p-6 rounded-md border transition-colors cursor-pointer',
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
                          'text-[16.5px] md:text-[23px] leading-[1.6] md:leading-[1.55] pt-1',
                          active ? 'text-foreground-950 font-bold' : 'text-foreground-800',
                        ].join(' ')}
                      >
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedIndex !== undefined ? (
                <p className="mt-3 flex items-center gap-1.5 text-[13.5px] md:text-[17.5px] text-primary-600">
                  <i className="ri-checkbox-circle-line text-[15.5px] md:text-[21px]"></i>
                  선택 완료. 다음 문제로 넘어가세요.
                </p>
              ) : (
                <p className="mt-3 flex items-center gap-1.5 text-[13.5px] md:text-[17.5px] text-foreground-500">
                  <i className="ri-information-line text-[15.5px] md:text-[21px]"></i>
                  보기를 하나 선택해 주세요.
                </p>
              )}

              {saveError ? (
                <p className="mt-3 flex items-start gap-1.5 text-[13.5px] md:text-[17.5px] leading-relaxed text-primary-700 bg-primary-50 border border-primary-200 rounded-md px-3 py-2">
                  <i className="ri-error-warning-line text-[15.5px] md:text-[21px] mt-0.5"></i>
                  <span>{saveError}</span>
                </p>
              ) : null}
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
                  {submitting ? '기록 저장 중…' : '제출하고 채점'}
                </Button>
              ) : (
                <Button
                  size="md"
                  onClick={() => setCurrentIndex((index) => Math.min(questions.length - 1, index + 1))}
                >
                  다음
                  <i className="ri-arrow-right-s-line text-[20px] md:text-[27px]"></i>
                </Button>
              )}
            </div>
          </section>

          <aside className="bg-background-50 border border-background-200 rounded-lg p-5 lg:sticky lg:top-24">
            <p className="text-[14px] md:text-[18px] font-label font-bold text-foreground-900">문항 바로가기</p>
            <div className="mt-2.5 grid grid-cols-3 lg:grid-cols-4 gap-1.5">
              {questions.map((item, index) => {
                const answered = answers[item.id] !== undefined;
                const current = index === currentIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentIndex(index)}
                    className={[
                      'h-10 rounded-md text-[14px] md:text-[18px] font-label font-bold border transition-colors cursor-pointer',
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
                <span>예상 소요</span>
                <span className="font-label font-bold text-foreground-900">
                  약 {subject.estimatedMinutes}분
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
              {submitting ? '기록 저장 중…' : '지금 제출하기'}
            </Button>

            <p className="mt-3 flex items-start gap-1.5 text-[13px] md:text-[16.5px] text-foreground-500 leading-relaxed">
              <i className="ri-lock-2-line text-[15.5px] md:text-[21px] mt-0.5"></i>
              제출하면 응시 기록이 서버에 저장되어 매니저가 확인할 수 있어요.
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
            void handleSubmit();
          }}
        />
      ) : null}

      {showReport ? (
        <ReportDialog
          questionId={question.id}
          subjectId={subject.id}
          onClose={() => setShowReport(false)}
        />
      ) : null}
    </div>
  );
}