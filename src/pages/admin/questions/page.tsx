import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import SiteHeader from '@/components/feature/SiteHeader';
import AdminGuard from '@/components/feature/AdminGuard';
import Button from '@/components/base/Button';
import Toast from '@/components/base/Toast';
import QuestionImage from '@/components/feature/QuestionImage';
import QuestionForm from '@/pages/admin/components/QuestionForm';
import SubjectManager from '@/pages/admin/components/SubjectManager';
import { useCatalog } from '@/lib/catalog';
import { getSession } from '@/lib/quizStore';
import { deleteQuestion, recalcAllScores } from '@/lib/adminApi';
import type { QuizQuestion } from '@/mocks/subjects';

type Tab = 'questions' | 'subjects';
type Notice = { message: string; tone: 'ok' | 'error' };

const optionLabels = ['①', '②', '③', '④'];

export default function AdminQuestionsPage() {
  const session = getSession();
  const code = session?.code ?? '';
  const { subjects, loading, error, reload } = useCatalog();

  const [tab, setTab] = useState<Tab>('questions');
  const [activeSubjectId, setActiveSubjectId] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<QuizQuestion | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState('');
  const [recalculating, setRecalculating] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [subjectQuery, setSubjectQuery] = useState('');

  useEffect(() => {
    if (subjects.length === 0) return;
    const exists = subjects.some((subject) => subject.id === activeSubjectId);
    if (!exists) setActiveSubjectId(subjects[0].id);
  }, [subjects, activeSubjectId]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const activeSubject = useMemo(
    () => subjects.find((subject) => subject.id === activeSubjectId) ?? subjects[0],
    [subjects, activeSubjectId],
  );

  const questions = activeSubject?.questions ?? [];

  // 세부 업무가 많을 때 원하는 항목을 빠르게 찾을 수 있도록 이름으로 걸러 준다.
  const filteredSubjects = useMemo(() => {
    const keyword = subjectQuery.trim().toLowerCase();
    if (!keyword) return subjects;
    return subjects.filter((subject) =>
      `${subject.title} ${subject.shortTitle} ${subject.category}`
        .toLowerCase()
        .includes(keyword),
    );
  }, [subjects, subjectQuery]);

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  const startCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const startEdit = (question: QuizQuestion) => {
    setEditing(question);
    setFormOpen(true);
  };

  // 정답을 고쳤을 때, 기존 응시 기록의 점수를 현재 정답 기준으로 다시 계산한다.
  const handleRecalc = async () => {
    if (recalculating) return;
    setRecalculating(true);
    try {
      const result = await recalcAllScores(code);
      const total = result.quizUpdated + result.practicalUpdated;
      setNotice({
        message:
          total > 0
            ? `기존 응시 기록 ${result.quizUpdated}건과 실전 테스트 ${result.practicalUpdated}건의 점수를 다시 계산했어요.`
            : '모든 응시 기록이 이미 현재 정답과 일치해요.',
        tone: 'ok',
      });
      reload();
    } catch (recalcError) {
      setNotice({
        message:
          recalcError instanceof Error
            ? recalcError.message
            : '점수를 다시 계산하지 못했어요.',
        tone: 'error',
      });
    } finally {
      setRecalculating(false);
    }
  };

  const handleDelete = async (questionId: string) => {
    if (busyId) return;
    setBusyId(questionId);
    try {
      await deleteQuestion(code, questionId);
      setNotice({ message: '문제를 삭제했어요.', tone: 'ok' });
      setConfirmId(null);
      reload();
    } catch (deleteError) {
      setNotice({
        message: deleteError instanceof Error ? deleteError.message : '문제를 삭제하지 못했어요.',
        tone: 'error',
      });
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="min-h-screen bg-background-100 flex flex-col">
      <SiteHeader />

      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-10 py-4 md:py-7">
        <div className="flex items-center gap-2 text-[18px] text-foreground-500 flex-wrap">
          <Link to="/" className="hover:text-primary-600">
            홈
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <Link to="/admin" className="hover:text-primary-600">
            매니저
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <span className="text-foreground-700 font-label font-bold">문제 관리</span>
        </div>

        <div className="mt-2 bg-background-50 border border-background-200 rounded-lg p-4 md:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <span className="w-10 h-10 rounded-md bg-primary-50 border border-primary-100 text-primary-600 flex items-center justify-center shrink-0">
                <i className="ri-settings-3-line text-[30px]"></i>
              </span>
              <div className="min-w-0">
                <h1 className="font-heading text-[27px] md:text-[30px] font-black text-foreground-950">
                  문제 관리
                </h1>
                <p className="mt-0.5 text-[18px] text-foreground-500">
                  문제를 관리해요. 정답을 수정하면 기존 응시 기록의 점수도 자동으로 다시 계산됩니다.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 px-1 py-1 rounded-full bg-background-100 border border-background-200 self-start sm:self-auto">
              {([
                { key: 'questions', label: '문제 관리' },
                { key: 'subjects', label: '세부 업무 관리' },
              ] as Array<{ key: Tab; label: string }>).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={[
                    'px-3.5 h-8 rounded-full text-[18.5px] font-label font-bold whitespace-nowrap transition-colors cursor-pointer',
                    tab === item.key
                      ? 'bg-primary-500 text-white'
                      : 'text-foreground-600 hover:text-foreground-950',
                  ].join(' ')}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <Toast notice={notice} />

        <div className="mt-3">
          <AdminGuard>
            {loading ? (
              <div className="bg-background-50 border border-background-200 rounded-lg py-16 flex flex-col items-center gap-3 text-foreground-500">
                <i className="ri-loader-4-line text-[36px] animate-spin"></i>
                <p className="text-[21px]">문제 데이터를 불러오는 중입니다…</p>
              </div>
            ) : (
              <>
                {error ? (
                  <div className="bg-primary-50 border border-primary-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2">
                    <p className="flex-1 text-[18.5px] text-primary-700">{error}</p>
                    <Button variant="outline" size="sm" onClick={reload}>
                      <i className="ri-refresh-line text-[24px]"></i>
                      다시 시도
                    </Button>
                  </div>
                ) : null}

                {tab === 'subjects' ? (
                  <div className="mt-3">
                    <SubjectManager
                      code={code}
                      subjects={subjects}
                      onChanged={reload}
                      onNotify={(message, tone) => setNotice({ message, tone })}
                    />
                  </div>
                ) : subjects.length === 0 ? (
                  <div className="mt-3 bg-background-50 border border-background-200 rounded-lg py-14 px-4 text-center">
                    <i className="ri-file-add-line text-[36px] text-foreground-400"></i>
                    <p className="mt-2 text-[21px] font-bold text-foreground-800">
                      먼저 세부 업무를 등록해 주세요
                    </p>
                    <p className="mt-1 text-[18px] text-foreground-500">
                      문제는 세부 업무 안에 담깁니다. 과정과 기본·심화를 골라 세부 업무를 먼저
                      만들어 주세요.
                    </p>
                    <Button size="md" className="mt-4" onClick={() => setTab('subjects')}>
                      <i className="ri-arrow-right-line text-[24px]"></i>
                      세부 업무 관리로 이동
                    </Button>
                  </div>
                ) : (
                  <div className="mt-3">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-2">
                      <p className="flex items-center gap-1.5 min-w-0 text-[13px] md:text-[17.5px] text-foreground-600">
                        <i className="ri-list-check-3 text-[18px] md:text-[21px] w-[18px] h-[18px] md:w-[21px] md:h-[21px] flex items-center justify-center text-primary-600"></i>
                        <span className="font-label font-bold text-foreground-800 whitespace-nowrap">
                          세부 업무 {subjects.length}개
                        </span>
                        <span className="hidden xl:inline text-foreground-400 whitespace-nowrap">
                          문제를 추가할 세부 업무를 먼저 골라 주세요
                        </span>
                      </p>

                      <div className="flex items-center gap-2 lg:ml-auto shrink-0">
                        {subjects.length > 12 ? (
                          <div className="relative flex-1 lg:flex-none min-w-0">
                            <i className="ri-search-line absolute left-2.5 top-1/2 -translate-y-1/2 text-[15px] md:text-[19px] text-foreground-400 pointer-events-none"></i>
                            <input
                              type="text"
                              value={subjectQuery}
                              onChange={(event) => setSubjectQuery(event.target.value)}
                              placeholder="세부 업무 찾기"
                              className="w-full lg:w-[210px] box-border h-9 md:h-10 pl-8 pr-3 rounded-md border border-background-200 bg-background-50 text-[14px] md:text-[17px] text-foreground-950 placeholder:text-foreground-400 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                            />
                          </div>
                        ) : null}
                        <Button
                          variant="outline"
                          size="sm"
                          className="shrink-0"
                          disabled={recalculating}
                          onClick={() => void handleRecalc()}
                        >
                          <i className="ri-refresh-line text-[21px] md:text-[24px]"></i>
                          {recalculating ? '계산 중…' : '기존 점수 다시 계산'}
                        </Button>
                        <Button size="sm" className="shrink-0" onClick={startCreate}>
                          <i className="ri-add-line text-[21px] md:text-[24px]"></i>
                          문제 추가
                        </Button>
                      </div>
                    </div>

                    <div className="mt-2 rounded-lg border border-background-200 bg-background-100/70 p-2 max-h-[164px] overflow-y-auto">
                      {filteredSubjects.length === 0 ? (
                        <p className="px-1 py-2 text-[13.5px] md:text-[17px] text-foreground-500">
                          찾는 세부 업무가 없어요. 검색어를 다시 확인해 주세요.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {filteredSubjects.map((subject) => (
                            <button
                              key={subject.id}
                              type="button"
                              onClick={() => {
                                setActiveSubjectId(subject.id);
                                closeForm();
                              }}
                              className={[
                                'px-2.5 md:px-3 h-7 md:h-8 rounded-full text-[13px] md:text-[18.5px] font-label font-bold whitespace-nowrap border transition-colors cursor-pointer',
                                activeSubject?.id === subject.id
                                  ? 'bg-primary-500 text-white border-primary-500'
                                  : 'bg-background-50 text-foreground-700 border-background-200 hover:border-primary-300',
                              ].join(' ')}
                            >
                              {subject.shortTitle} {subject.questions.length}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {formOpen && activeSubject ? (
                      <QuestionForm
                          code={code}
                          subjects={subjects}
                          defaultSubjectId={activeSubject.id}
                          initial={editing}
                          onSaved={() => {
                            setNotice({ message: '문제를 저장했어요.', tone: 'ok' });
                            closeForm();
                            reload();
                          }}
                          onClose={closeForm}
                        />
                    ) : null}

                    <ul className="mt-3 space-y-2.5">
                      {questions.map((question, index) => (
                        <li
                          key={question.id}
                          className="bg-background-50 border border-background-200 rounded-lg p-4"
                        >
                          <div className="flex items-start gap-2.5">
                            <span className="shrink-0 w-6 h-6 rounded bg-primary-500 text-white text-[16.5px] font-label font-bold flex items-center justify-center mt-0.5">
                              {index + 1}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="text-[20px] font-bold text-foreground-950 leading-relaxed whitespace-pre-line">
                                {question.question}
                              </p>

                              <ul className="mt-2 space-y-1">
                                {question.options.map((option, optionIndex) => {
                                  const correct = optionIndex === question.answerIndex;
                                  return (
                                    <li
                                      key={`${question.id}-${optionIndex}`}
                                      className={[
                                        'text-[18px] leading-relaxed rounded px-2 py-1 border',
                                        correct
                                          ? 'bg-accent-500/25 border-accent-500/70 text-accent-950 font-bold'
                                          : 'bg-background-100 border-background-200 text-foreground-700',
                                      ].join(' ')}
                                    >
                                      <span className="mr-1">{optionLabels[optionIndex]}</span>
                                      {option}
                                      {correct ? (
                                        <i className="ri-check-line ml-1 text-accent-400"></i>
                                      ) : null}
                                    </li>
                                  );
                                })}
                              </ul>

                              {question.explanation ? (
                                <p className="mt-2 text-[17.5px] leading-relaxed text-foreground-600 whitespace-pre-line break-words">
                                  <span className="font-label font-bold text-accent-800">해설 </span>
                                  {question.explanation}
                                </p>
                              ) : null}

                              {question.image ? (
                                <div className="mt-2 flex items-center gap-2">
                                  <QuestionImage
                                    src={question.image}
                                    alt={question.imageAlt ?? '문제 참고 이미지'}
                                    title={`${activeSubject?.shortTitle ?? '문제'} 참고 이미지`}
                                    thumbClassName="w-16 h-16 shrink-0 rounded border border-background-200 bg-background-100 overflow-hidden"
                                    showHint={false}
                                  />
                                  <span className="inline-flex items-center gap-1 text-[16.5px] text-foreground-500">
                                    <i className="ri-image-line"></i> 참고 이미지 포함
                                  </span>
                                </div>
                              ) : null}
                            </div>

                            <div className="shrink-0 flex flex-col sm:flex-row items-end gap-1.5">
                              {confirmId === question.id ? (
                                <>
                                  <Button
                                    size="sm"
                                    disabled={busyId === question.id}
                                    onClick={() => void handleDelete(question.id)}
                                  >
                                    삭제
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setConfirmId(null)}
                                  >
                                    취소
                                  </Button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => startEdit(question)}
                                    className="h-8 px-2.5 rounded-md border border-background-200 text-[18px] font-label font-bold text-foreground-700 hover:border-primary-300 hover:text-primary-600 transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    수정
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmId(question.id)}
                                    className="w-8 h-8 rounded-md border border-background-200 text-foreground-500 hover:text-primary-600 hover:border-primary-300 transition-colors cursor-pointer"
                                    aria-label="문제 삭제"
                                  >
                                    <i className="ri-delete-bin-line text-[24px]"></i>
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>

                    {questions.length === 0 ? (
                      <div className="mt-3 bg-background-50 border border-background-200 rounded-lg py-14 px-4 text-center">
                        <i className="ri-file-list-3-line text-[36px] text-foreground-400"></i>
                        <p className="mt-2 text-[21px] font-bold text-foreground-800">
                          이 세부 업무에는 아직 문제가 없어요
                        </p>
                        <p className="mt-1 text-[18px] text-foreground-500">
                          [문제 추가]를 눌러 첫 문항을 만들어 주세요.
                        </p>
                        <Button size="md" className="mt-4" onClick={startCreate}>
                          <i className="ri-add-line text-[24px]"></i>
                          문제 추가
                        </Button>
                      </div>
                    ) : null}
                  </div>
                )}
              </>
            )}
          </AdminGuard>
        </div>
      </main>
    </div>
  );
}