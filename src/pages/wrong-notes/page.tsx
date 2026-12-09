import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SiteHeader from '@/components/feature/SiteHeader';
import { buttonStyles } from '@/components/base/Button';
import type { QuizQuestion } from '@/mocks/subjects';
import { useCatalog } from '@/lib/catalog';
import { getSession } from '@/lib/quizStore';
import useServerAttempts from '@/hooks/useServerAttempts';
import usePracticalWrongNotes from '@/hooks/usePracticalWrongNotes';
import WrongNoteCard from '@/pages/wrong-notes/components/WrongNoteCard';

type NoteSource = 'subject' | 'practical';

type WrongNote = {
  id: string;
  subjectId: string;
  subjectLabel: string;
  question: QuizQuestion;
  selectedIndex: number;
  completedAt: string;
  sortAt: number;
};

export default function WrongNotesPage() {
  const [searchParams] = useSearchParams();
  const {
    subjects,
    loading: catalogLoading,
    error: catalogError,
    reload: reloadCatalog,
  } = useCatalog();
  const session = getSession();
  // 세부 업무 기록과 실전 테스트 기록은 서로 다른 서버 테이블에 있어 따로 불러온 뒤 탭으로 나눈다.
  const {
    attempts,
    loading: attemptsLoading,
    error: attemptsError,
    reload: reloadAttempts,
  } = useServerAttempts(session?.code ?? '', subjects);
  const {
    notes: practicalNotes,
    attemptCount: practicalAttemptCount,
    loading: practicalLoading,
    error: practicalError,
    reload: reloadPractical,
  } = usePracticalWrongNotes(session?.code ?? '', subjects);

  const subjectNotes = useMemo<WrongNote[]>(() => {
    const list: WrongNote[] = [];
    attempts.forEach((attempt) => {
      const subject = subjects.find((item) => item.id === attempt.subjectId);
      if (!subject) return;
      attempt.answers.forEach((answer) => {
        if (answer.isCorrect) return;
        const question = subject.questions.find((item) => item.id === answer.questionId);
        if (!question) return;
        list.push({
          id: `${attempt.subjectId}-${answer.questionId}`,
          subjectId: subject.id,
          subjectLabel: subject.shortTitle || subject.title,
          question,
          selectedIndex: answer.selectedIndex,
          completedAt: attempt.completedAt,
          sortAt: new Date(attempt.completedAt).getTime(),
        });
      });
    });
    return list.sort((a, b) => b.sortAt - a.sortAt);
  }, [attempts, subjects]);

  const practicalNoteList = useMemo<WrongNote[]>(
    () =>
      practicalNotes
        .map((note) => ({
          id: note.key,
          subjectId: note.subject.id,
          subjectLabel: note.subject.shortTitle || note.subject.title,
          question: note.question,
          selectedIndex: note.selectedIndex,
          completedAt: note.completedAt,
          sortAt: new Date(note.completedAt).getTime(),
        }))
        .sort((a, b) => b.sortAt - a.sortAt),
    [practicalNotes],
  );

  const [source, setSource] = useState<NoteSource>(
    searchParams.get('source') === 'practical' ? 'practical' : 'subject',
  );
  const [activeSubject, setActiveSubject] = useState('all');

  const activeNotes = source === 'subject' ? subjectNotes : practicalNoteList;
  const attemptTotal = source === 'subject' ? attempts.length : practicalAttemptCount;

  const loading = catalogLoading || attemptsLoading || practicalLoading;
  const error = [catalogError, attemptsError, practicalError].filter(Boolean).join(' ');

  const reload = () => {
    reloadCatalog();
    reloadAttempts();
    reloadPractical();
  };

  const subjectTabs = useMemo(() => {
    const seen = new Map<string, string>();
    activeNotes.forEach((note) => {
      if (!seen.has(note.subjectId)) seen.set(note.subjectId, note.subjectLabel);
    });
    return Array.from(seen.entries()).map(([id, label]) => ({ id, label }));
  }, [activeNotes]);

  const filteredNotes =
    activeSubject === 'all'
      ? activeNotes
      : activeNotes.filter((note) => note.subjectId === activeSubject);

  const switchSource = (next: NoteSource) => {
    setSource(next);
    setActiveSubject('all');
  };

  const emptyTitle =
    activeNotes.length === 0 && attemptTotal === 0
      ? source === 'subject'
        ? '아직 세부 업무 응시 기록이 없어요'
        : '아직 실전 테스트 응시 기록이 없어요'
      : '틀린 문제가 없어요';

  const emptyDescription =
    activeNotes.length === 0 && attemptTotal === 0
      ? source === 'subject'
        ? '세부 업무를 하나 응시하면 틀린 문제가 이곳에 자동으로 정리됩니다.'
        : '실전 테스트를 응시하면 틀린 문제가 이곳에 자동으로 정리됩니다.'
      : '모든 문항을 맞혔어요. 다른 세부 업무에도 도전해 보세요.';

  return (
    <div className="min-h-screen bg-background-100 flex flex-col">
      <SiteHeader />

      <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 md:px-6 lg:px-10 py-5 md:py-8 pb-16 md:pb-20">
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

        {loading ? (
          <div className="mb-3 flex items-center gap-2 text-[13px] md:text-[18px] text-foreground-500">
            <i className="ri-loader-4-line animate-spin"></i> 문제 데이터를 확인하는 중입니다…
          </div>
        ) : null}

        <div className="bg-background-50 border border-background-200 rounded-lg p-4 md:p-6 animate-fade-up">
          <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-6">
            <div className="flex items-center gap-2.5 md:gap-3 flex-1">
              <span className="w-9 h-9 md:w-11 md:h-11 rounded-md bg-primary-50 border border-primary-100 text-primary-600 flex items-center justify-center shrink-0">
                <i className="ri-file-edit-line text-[20px] md:text-[30px]"></i>
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] md:text-[16.5px] font-label font-bold text-primary-600">복습 노트</p>
                <h1 className="font-heading text-[21px] md:text-[36px] font-black text-foreground-950">
                  오답노트
                </h1>
                <p className="mt-0.5 text-[12.5px] md:text-[18px] text-foreground-500 break-keep">
                  {source === 'subject'
                    ? `응시한 세부 업무 ${attemptTotal}개에서 틀린 문제만 모았어요.`
                    : `실전 테스트 ${attemptTotal}회 응시에서 틀린 문제만 모았어요.`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 md:w-[240px]">
              <div className="rounded-md bg-background-100 border border-background-200 px-3 py-2 md:py-2.5">
                <p className="text-[12px] md:text-[16.5px] text-foreground-500">틀린 문항</p>
                <p className="font-heading text-[20px] md:text-[27px] font-black text-primary-600">
                  {activeNotes.length}
                  <span className="text-[12.5px] md:text-[16.5px] text-foreground-500 font-bold">개</span>
                </p>
              </div>
              <div className="rounded-md bg-background-100 border border-background-200 px-3 py-2 md:py-2.5">
                <p className="text-[12px] md:text-[16.5px] text-foreground-500">
                  {source === 'subject' ? '응시 세부 업무' : '실전 테스트 응시'}
                </p>
                <p className="font-heading text-[20px] md:text-[27px] font-black text-foreground-950">
                  {attemptTotal}
                  <span className="text-[12.5px] md:text-[16.5px] text-foreground-500 font-bold">개</span>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 inline-flex items-center gap-1 p-1 rounded-full bg-background-200/70">
            <button
              type="button"
              onClick={() => switchSource('subject')}
              className={[
                'px-3.5 h-8 md:h-9 rounded-full text-[13px] md:text-[17.5px] font-label font-bold whitespace-nowrap transition-colors cursor-pointer',
                source === 'subject'
                  ? 'bg-primary-500 text-background-50'
                  : 'text-foreground-700 hover:text-foreground-950',
              ].join(' ')}
            >
              세부 업무 오답 {subjectNotes.length}
            </button>
            <button
              type="button"
              onClick={() => switchSource('practical')}
              className={[
                'px-3.5 h-8 md:h-9 rounded-full text-[13px] md:text-[17.5px] font-label font-bold whitespace-nowrap transition-colors cursor-pointer',
                source === 'practical'
                  ? 'bg-primary-500 text-background-50'
                  : 'text-foreground-700 hover:text-foreground-950',
              ].join(' ')}
            >
              실전 테스트 오답 {practicalNoteList.length}
            </button>
          </div>
        </div>

        {activeNotes.length > 0 ? (
          <>
            <div className="mt-5 flex flex-wrap items-center gap-1.5 md:gap-2">
              <button
                type="button"
                onClick={() => setActiveSubject('all')}
                className={[
                  'px-3 h-7 md:h-8 rounded-full text-[13px] md:text-[18.5px] font-label font-bold whitespace-nowrap border transition-colors cursor-pointer',
                  activeSubject === 'all'
                    ? 'bg-primary-500 text-background-50 border-primary-500'
                    : 'bg-background-50 text-foreground-700 border-background-200 hover:border-primary-300',
                ].join(' ')}
              >
                전체 {activeNotes.length}
              </button>
              {subjectTabs.map((tab) => {
                const count = activeNotes.filter((note) => note.subjectId === tab.id).length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveSubject(tab.id)}
                    className={[
                      'px-3 h-7 md:h-8 rounded-full text-[13px] md:text-[18.5px] font-label font-bold whitespace-nowrap border transition-colors cursor-pointer',
                      activeSubject === tab.id
                        ? 'bg-primary-500 text-background-50 border-primary-500'
                        : 'bg-background-50 text-foreground-700 border-background-200 hover:border-primary-300',
                    ].join(' ')}
                  >
                    {tab.label} {count}
                  </button>
                );
              })}
            </div>

            <ul className="mt-4 space-y-3">
              {filteredNotes.map((note, index) => (
                <WrongNoteCard
                  key={note.id}
                  source={source}
                  subjectId={note.subjectId}
                  subjectLabel={note.subjectLabel}
                  question={note.question}
                  selectedIndex={note.selectedIndex}
                  completedAt={note.completedAt}
                  index={index}
                />
              ))}
            </ul>
          </>
        ) : (
          <div className="mt-4 bg-background-50 border border-background-200 rounded-lg py-16 px-4 text-center">
            <span className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-primary-50 text-primary-500 inline-flex items-center justify-center">
              <i className="ri-checkbox-circle-line text-[28px] md:text-[36px]"></i>
            </span>
            <h2 className="mt-3 font-heading text-[17px] md:text-[24px] font-black text-foreground-950">
              {emptyTitle}
            </h2>
            <p className="mt-1.5 text-[13px] md:text-[19.5px] text-foreground-600 leading-relaxed break-keep">
              {emptyDescription}
            </p>
            <Link
              to={source === 'subject' ? '/' : '/practical'}
              className={buttonStyles('primary', 'md', 'mt-5')}
            >
              <i className={source === 'subject' ? 'ri-book-open-line text-[18px] md:text-[24px]' : 'ri-timer-flash-line text-[18px] md:text-[24px]'}></i>
              {source === 'subject' ? '세부 업무 목록으로' : '실전 테스트로'}
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}