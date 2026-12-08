import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import SiteHeader from '@/components/feature/SiteHeader';
import { buttonStyles } from '@/components/base/Button';
import type { QuizQuestion, Subject } from '@/mocks/subjects';
import { useCatalog } from '@/lib/catalog';
import { formatCompletedAt } from '@/lib/quizStore';
import { useSyncedAttempts } from '@/lib/scoreSync';

type WrongNote = {
  subject: Subject;
  question: QuizQuestion;
  selectedIndex: number;
  completedAt: string;
};

const optionLabels = ['①', '②', '③', '④'];

export default function WrongNotesPage() {
  const { subjects, loading, error, reload } = useCatalog();
  // 정답이 수정된 문제는 오답노트에서도 정답으로 바뀐다.
  const attempts = useSyncedAttempts(subjects);
  const notes = useMemo<WrongNote[]>(() => {
    const list: WrongNote[] = [];
    attempts.forEach((attempt) => {
      const subject = subjects.find((item) => item.id === attempt.subjectId);
      if (!subject) return;
      attempt.answers.forEach((answer) => {
        if (answer.isCorrect) return;
        const question = subject.questions.find((item) => item.id === answer.questionId);
        if (!question) return;
        list.push({
          subject,
          question,
          selectedIndex: answer.selectedIndex,
          completedAt: attempt.completedAt,
        });
      });
    });
    return list;
  }, [attempts, subjects]);

  const [activeSubject, setActiveSubject] = useState('all');

  const subjectTabs = useMemo(() => {
    const seen = new Map<string, string>();
    notes.forEach((note) => {
      seen.set(note.subject.id, note.subject.shortTitle);
    });
    return Array.from(seen.entries()).map(([id, label]) => ({ id, label }));
  }, [notes]);

  const filteredNotes =
    activeSubject === 'all' ? notes : notes.filter((note) => note.subject.id === activeSubject);

  const completedSubjects = attempts.length;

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
                  응시한 세부 업무 {completedSubjects}개에서 틀린 문제만 모았어요.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 md:w-[240px]">
              <div className="rounded-md bg-background-100 border border-background-200 px-3 py-2 md:py-2.5">
                <p className="text-[12px] md:text-[16.5px] text-foreground-500">틀린 문항</p>
                <p className="font-heading text-[20px] md:text-[27px] font-black text-primary-600">
                  {notes.length}
                  <span className="text-[12.5px] md:text-[16.5px] text-foreground-500 font-bold">개</span>
                </p>
              </div>
              <div className="rounded-md bg-background-100 border border-background-200 px-3 py-2 md:py-2.5">
                <p className="text-[12px] md:text-[16.5px] text-foreground-500">응시 세부 업무</p>
                <p className="font-heading text-[20px] md:text-[27px] font-black text-foreground-950">
                  {completedSubjects}
                  <span className="text-[12.5px] md:text-[16.5px] text-foreground-500 font-bold">개</span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {notes.length > 0 ? (
          <>
            <div className="mt-5 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setActiveSubject('all')}
                className={[
                  'px-3 h-7 md:h-8 rounded-full text-[13px] md:text-[18.5px] font-label font-bold whitespace-nowrap border transition-colors',
                  activeSubject === 'all'
                    ? 'bg-primary-500 text-white border-primary-500'
                    : 'bg-background-50 text-foreground-700 border-background-200 hover:border-primary-300',
                ].join(' ')}
              >
                전체 {notes.length}
              </button>
              {subjectTabs.map((tab) => {
                const count = notes.filter((note) => note.subject.id === tab.id).length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveSubject(tab.id)}
                    className={[
                      'px-3 h-7 md:h-8 rounded-full text-[13px] md:text-[18.5px] font-label font-bold whitespace-nowrap border transition-colors',
                      activeSubject === tab.id
                        ? 'bg-primary-500 text-white border-primary-500'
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
                <li
                  key={`${note.question.id}-${note.completedAt}`}
                  className="bg-background-50 border border-background-200 rounded-lg overflow-hidden animate-fade-up"
                  style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}
                >
                  <div className="flex items-center justify-between gap-2 px-3.5 md:px-4 py-2 md:py-2.5 border-b border-background-200 bg-background-100/60">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2 py-0.5 rounded bg-background-50 text-foreground-700 text-[12px] md:text-[16.5px] font-label font-bold border border-background-200 whitespace-nowrap">
                        {note.subject.shortTitle}
                      </span>
                      <span className="text-[12px] md:text-[16.5px] text-foreground-500 truncate">
                        {formatCompletedAt(note.completedAt)} 응시
                      </span>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 text-[12px] md:text-[16.5px] font-label font-bold text-primary-600">
                      <i className="ri-close-circle-fill"></i> 오답
                    </span>
                  </div>

                  <div className="p-3.5 md:p-4">
                    <p className="text-[15px] md:text-[21px] font-bold text-foreground-950 leading-relaxed whitespace-pre-line break-words">
                      {note.question.question}
                    </p>

                    <div className="mt-3 space-y-2">
                      <div className="rounded-md bg-primary-50 border border-primary-100 px-3 py-2">
                        <p className="text-[12px] md:text-[16.5px] font-label font-bold text-primary-700">내가 고른 답</p>
                        <p className="mt-0.5 text-[13px] md:text-[18.5px] text-foreground-900 leading-relaxed">
                          {note.selectedIndex >= 0
                            ? `${optionLabels[note.selectedIndex]} ${note.question.options[note.selectedIndex]}`
                            : '응답하지 않음'}
                        </p>
                      </div>
                      <div className="rounded-md bg-secondary-50 border border-secondary-200 px-3 py-2">
                        <p className="text-[12px] md:text-[16.5px] font-label font-bold text-secondary-300">정답</p>
                        <p className="mt-0.5 text-[13px] md:text-[18.5px] text-foreground-900 leading-relaxed">
                          {optionLabels[note.question.answerIndex]}{' '}
                          {note.question.options[note.question.answerIndex]}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 rounded-md bg-accent-50 border border-accent-200 px-3 py-2 md:py-2.5">
                      <p className="flex items-center gap-1.5 text-[12px] md:text-[16.5px] font-label font-bold text-accent-800">
                        <i className="ri-lightbulb-line text-[15px] md:text-[21px]"></i> 해설
                      </p>
                      <p className="mt-1 text-[13px] md:text-[18.5px] text-accent-950/80 leading-relaxed whitespace-pre-line break-words">
                        {note.question.explanation}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <Link
                        to={`/result/${note.subject.id}`}
                        className="text-[12.5px] md:text-[18px] font-label font-bold text-foreground-600 hover:text-primary-600 inline-flex items-center gap-1"
                      >
                        <i className="ri-file-chart-line"></i> 이 세부 업무 결과 보기
                      </Link>
                      <Link
                        to={`/quiz/${note.subject.id}`}
                        className={buttonStyles('outline', 'sm')}
                      >
                        다시 풀기
                        <i className="ri-arrow-right-s-line text-[18px] md:text-[24px]"></i>
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="mt-4 bg-background-50 border border-background-200 rounded-lg py-16 px-4 text-center">
            <span className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-primary-50 text-primary-500 inline-flex items-center justify-center">
              <i className="ri-checkbox-circle-line text-[28px] md:text-[36px]"></i>
            </span>
            <h2 className="mt-3 font-heading text-[17px] md:text-[24px] font-black text-foreground-950">
              {attempts.length === 0 ? '아직 응시 기록이 없어요' : '틀린 문제가 없어요'}
            </h2>
            <p className="mt-1.5 text-[13px] md:text-[19.5px] text-foreground-600 leading-relaxed break-keep">
              {attempts.length === 0
                ? '세부 업무를 하나 응시하면 틀린 문제가 이곳에 자동으로 저장됩니다.'
                : '모든 문항을 맞혔어요. 다른 세부 업무에도 도전해 보세요.'}
            </p>
            <Link to="/" className={buttonStyles('primary', 'md', 'mt-5')}>
              <i className="ri-book-open-line text-[18px] md:text-[24px]"></i>
              세부 업무 목록으로
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}