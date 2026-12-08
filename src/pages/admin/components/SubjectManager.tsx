import { useMemo, useState, type FormEvent } from 'react';
import Button from '@/components/base/Button';
import Modal from '@/components/base/Modal';
import Select from '@/components/base/Select';
import type { Subject } from '@/mocks/subjects';
import { deleteSubject, saveSubject } from '@/lib/adminApi';
import { levelLabel, useCourses, type CourseLevel } from '@/lib/courses';

type SubjectManagerProps = {
  code: string;
  subjects: Subject[];
  onChanged: () => void;
  onNotify: (message: string, tone: 'ok' | 'error') => void;
};

type Draft = {
  title: string;
  shortTitle: string;
  course: string;
  level: CourseLevel;
  description: string;
  estimatedMinutes: string;
};

const emptyDraft: Draft = {
  title: '',
  shortTitle: '',
  course: '',
  level: 'basic',
  description: '',
  estimatedMinutes: '3',
};

const levelOptions: Array<{ value: CourseLevel; label: string; icon: string }> = [
  { value: 'basic', label: '기본', icon: 'ri-checkbox-circle-line' },
  { value: 'advanced', label: '심화', icon: 'ri-fire-line' },
];

export default function SubjectManager({
  code,
  subjects,
  onChanged,
  onNotify,
}: SubjectManagerProps) {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { courses } = useCourses();

  const fallbackCourse = courses[0]?.name ?? '공통';
  const selectedCourse = courses.find((course) => course.name === draft.course);
  const allowAdvanced = selectedCourse?.hasAdvanced ?? false;

  const counts = useMemo(() => {
    const map = new Map<string, { basic: number; advanced: number }>();
    subjects.forEach((subject) => {
      const key = subject.category || '공통';
      const row = map.get(key) ?? { basic: 0, advanced: 0 };
      if (subject.level === 'advanced') row.advanced += 1;
      else row.basic += 1;
      map.set(key, row);
    });
    return map;
  }, [subjects]);

  const startNew = () => {
    setDraft({ ...emptyDraft, course: draft.course || fallbackCourse });
    setEditingId(null);
    setFormOpen(true);
  };

  const startEdit = (subject: Subject) => {
    setDraft({
      title: subject.title,
      shortTitle: subject.shortTitle,
      course: subject.category,
      level: subject.level,
      description: subject.description,
      estimatedMinutes: String(subject.estimatedMinutes),
    });
    setEditingId(subject.id);
    setFormOpen(true);
  };

  const changeCourse = (courseName: string) => {
    const course = courses.find((item) => item.name === courseName);
    setDraft({
      ...draft,
      course: courseName,
      level: course?.hasAdvanced ? draft.level : 'basic',
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    if (draft.title.trim().length < 2) {
      onNotify('세부 업무 이름을 2자 이상 입력해 주세요.', 'error');
      return;
    }

    const level: CourseLevel = allowAdvanced ? draft.level : 'basic';

    setBusy(true);
    try {
      const editingSubject = editingId
        ? subjects.find((subject) => subject.id === editingId)
        : undefined;
      const sortOrder = editingId
        ? subjects.findIndex((subject) => subject.id === editingId)
        : subjects.length;
      await saveSubject(code, {
        id: editingId ?? undefined,
        title: draft.title.trim(),
        shortTitle: draft.shortTitle.trim() || draft.title.trim().slice(0, 10),
        category: draft.course.trim() || fallbackCourse,
        level,
        badge: levelLabel(level),
        description: draft.description.trim(),
        image: editingSubject?.image ?? '',
        imageAlt: `${draft.title.trim()} 안내 이미지`,
        estimatedMinutes: Number(draft.estimatedMinutes) || 3,
        sortOrder: Math.max(0, sortOrder),
      });
      onNotify(editingId ? '세부 업무 정보를 저장했어요.' : '새 세부 업무를 추가했어요.', 'ok');
      setFormOpen(false);
      setEditingId(null);
      setDraft({ ...emptyDraft, course: draft.course });
      onChanged();
    } catch (error) {
      onNotify(error instanceof Error ? error.message : '세부 업무를 저장하지 못했어요.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (subjectId: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await deleteSubject(code, subjectId);
      onNotify('세부 업무를 삭제했어요.', 'ok');
      setConfirmId(null);
      onChanged();
    } catch (error) {
      onNotify(error instanceof Error ? error.message : '세부 업무를 삭제하지 못했어요.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'w-full box-border h-10 px-3 rounded-md border border-background-200 bg-background-50 text-[21px] text-foreground-950 placeholder:text-foreground-400 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100';

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[18.5px] text-foreground-600">
          세부 업무 {subjects.length}개 · 문제가 남아 있는 세부 업무는 삭제할 수 없어요.
        </p>
        <Button size="sm" onClick={startNew}>
          <i className="ri-add-line text-[24px]"></i>
          세부 업무 추가
        </Button>
      </div>

      <Modal
        open={formOpen}
        title={editingId ? '세부 업무 수정' : '세부 업무 추가'}
        subtitle={draft.course || undefined}
        icon="ri-folder-3-line"
        onClose={() => setFormOpen(false)}
        closeDisabled={busy}
        maxWidthClass="max-w-[780px]"
        footer={
          <>
            <Button
              variant="outline"
              size="md"
              onClick={() => {
                setFormOpen(false);
                setEditingId(null);
              }}
              disabled={busy}
            >
              취소
            </Button>
            <Button type="submit" size="md" disabled={busy} form="subject-form">
              <i className="ri-save-3-line text-[24px]"></i>
              {busy ? '저장 중…' : '저장'}
            </Button>
          </>
        }
      >
        <form id="subject-form" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block min-w-0">
              <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
                세부 업무 이름
              </span>
              <input
                type="text"
                value={draft.title}
                onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                placeholder=""
                className={inputClass}
              />
            </label>
            <label className="block min-w-0">
              <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
                짧은 이름
              </span>
              <input
                type="text"
                value={draft.shortTitle}
                onChange={(event) => setDraft({ ...draft, shortTitle: event.target.value })}
                placeholder=""
                className={inputClass}
              />
            </label>
          </div>

          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block min-w-0">
              <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
                과정
              </span>
              <Select
                value={draft.course}
                onChange={changeCourse}
                ariaLabel="과정 선택"
                options={courses.map((course) => {
                  const row = counts.get(course.name) ?? { basic: 0, advanced: 0 };
                  const total = row.basic + row.advanced;
                  return { value: course.name, label: `${course.name} (${total}개)` };
                })}
              />
            </label>

            <div className="block min-w-0">
              <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
                구분
              </span>
              <div className="flex items-center gap-1 p-1 rounded-md bg-background-100 border border-background-200">
                {levelOptions.map((option) => {
                  const disabled = option.value === 'advanced' && !allowAdvanced;
                  const active = draft.level === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      disabled={disabled}
                      onClick={() => setDraft({ ...draft, level: option.value })}
                      className={[
                        'flex-1 h-8 rounded text-[18px] font-label font-bold inline-flex items-center justify-center gap-1 transition-colors',
                        disabled
                          ? 'text-foreground-300 cursor-not-allowed'
                          : active
                            ? option.value === 'advanced'
                              ? 'bg-accent-500 text-foreground-950 cursor-pointer'
                              : 'bg-primary-500 text-white cursor-pointer'
                            : 'text-foreground-600 hover:text-foreground-950 cursor-pointer',
                      ].join(' ')}
                    >
                      <i className={`${option.icon} text-[21px]`}></i>
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-[16px] text-foreground-500">
                {allowAdvanced
                  ? '같은 과정에 기본·심화 세부 업무를 따로 등록할 수 있어요.'
                  : '이 과정은 기본 단계만 운영합니다.'}
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 sm:grid-cols-[2fr_1fr] gap-3">
            <label className="block min-w-0">
              <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
                한 줄 설명
              </span>
              <input
                type="text"
                value={draft.description}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                placeholder="이 세부 업무에서 확인하는 내용을 적어 주세요."
                className={inputClass}
              />
            </label>
            <label className="block min-w-0">
              <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
                예상 시간(분)
              </span>
              <input
                type="number"
                min={1}
                max={60}
                value={draft.estimatedMinutes}
                onChange={(event) => setDraft({ ...draft, estimatedMinutes: event.target.value })}
                className={inputClass}
              />
            </label>
          </div>

        </form>
      </Modal>

      <ul className="mt-3 space-y-2">
        {subjects.map((subject) => (
          <li
            key={subject.id}
            className="bg-background-50 border border-background-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2.5"
          >
            <span className="w-9 h-9 rounded-md bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
              <i className={`${subject.icon} text-[27px]`}></i>
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <p className="text-[20px] font-bold text-foreground-950 truncate">
                  {subject.title}
                </p>
                <span
                  className={[
                    'px-1.5 py-0.5 rounded text-[15.5px] font-label font-bold border whitespace-nowrap',
                    subject.level === 'advanced'
                      ? 'bg-accent-100 text-accent-800 border-accent-200'
                      : 'bg-background-100 text-foreground-600 border-background-200',
                  ].join(' ')}
                >
                  {levelLabel(subject.level)}
                </span>
              </div>
              <p className="mt-0.5 text-[17.5px] text-foreground-500">
                {subject.category} · 문제 {subject.questions.length}개 · 약{' '}
                {subject.estimatedMinutes}분
              </p>
            </div>

            {confirmId === subject.id ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[17.5px] text-primary-700">삭제할까요?</span>
                <Button size="sm" disabled={busy} onClick={() => void handleDelete(subject.id)}>
                  삭제
                </Button>
                <Button variant="outline" size="sm" onClick={() => setConfirmId(null)}>
                  취소
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(subject)}
                  className="h-9 px-2.5 rounded-md border border-background-200 text-[18px] font-label font-bold text-foreground-700 hover:border-primary-300 hover:text-primary-600 transition-colors cursor-pointer whitespace-nowrap"
                >
                  수정
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmId(subject.id)}
                  className="w-9 h-9 rounded-md border border-background-200 text-foreground-500 hover:text-primary-600 hover:border-primary-300 transition-colors cursor-pointer"
                  aria-label={`${subject.title} 삭제`}
                >
                  <i className="ri-delete-bin-line text-[24px]"></i>
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>

      {subjects.length === 0 ? (
        <div className="mt-3 bg-background-50 border border-dashed border-background-300 rounded-lg py-12 px-4 text-center">
          <i className="ri-folder-add-line text-[34px] text-foreground-400"></i>
          <p className="mt-2 text-[20px] font-bold text-foreground-800">
            아직 등록된 세부 업무가 없어요
          </p>
          <p className="mt-1 text-[17.5px] text-foreground-500">
            과정을 고르고 기본·심화 구분을 선택해 첫 세부 업무를 등록해 주세요.
          </p>
          <Button size="md" className="mt-4" onClick={startNew}>
            <i className="ri-add-line text-[24px]"></i>
            세부 업무 추가
          </Button>
        </div>
      ) : null}
    </div>
  );
}