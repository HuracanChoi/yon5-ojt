import { useState, type FormEvent } from 'react';
import Button from '@/components/base/Button';
import Modal from '@/components/base/Modal';
import { COURSE_ICONS, useCourses, type Course } from '@/lib/courses';
import { deleteCourse, saveCourse } from '@/lib/adminApi';

type CourseManagerProps = {
  code: string;
  onNotify: (message: string, tone: 'ok' | 'error') => void;
};

type Draft = {
  id?: string;
  name: string;
  icon: string;
  description: string;
  hasAdvanced: boolean;
};

const emptyDraft: Draft = {
  name: '',
  icon: 'ri-folder-3-line',
  description: '',
  hasAdvanced: true,
};

const inputClass =
  'w-full box-border h-10 px-3 rounded-md border border-background-200 bg-background-50 text-[21px] text-foreground-950 placeholder:text-foreground-400 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100';

export default function CourseManager({ code, onNotify }: CourseManagerProps) {
  const { courses, loading, error, reload } = useCourses();
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [formOpen, setFormOpen] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const startNew = () => {
    setDraft({ ...emptyDraft });
    setFormOpen(true);
  };

  const startEdit = (course: Course) => {
    setDraft({
      id: course.id,
      name: course.name,
      icon: course.icon,
      description: course.description,
      hasAdvanced: course.hasAdvanced,
    });
    setFormOpen(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    if (draft.name.trim().length < 1) {
      onNotify('과정 이름을 입력해 주세요.', 'error');
      return;
    }

    setBusy(true);
    try {
      const sortOrder = draft.id
        ? (courses.find((course) => course.id === draft.id)?.sortOrder ?? courses.length)
        : courses.length + 1;
      await saveCourse(code, {
        id: draft.id,
        name: draft.name.trim(),
        icon: draft.icon,
        description: draft.description.trim(),
        hasAdvanced: draft.hasAdvanced,
        sortOrder,
      });
      onNotify(draft.id ? '과정 정보를 저장했어요.' : '새 과정을 추가했어요.', 'ok');
      setFormOpen(false);
      setDraft({ ...emptyDraft });
      reload();
    } catch (saveError) {
      onNotify(
        saveError instanceof Error ? saveError.message : '과정 정보를 저장하지 못했어요.',
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await deleteCourse(code, id);
      onNotify('과정을 삭제했어요.', 'ok');
      setConfirmId(null);
      reload();
    } catch (deleteError) {
      onNotify(
        deleteError instanceof Error ? deleteError.message : '과정을 삭제하지 못했어요.',
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <p className="text-[18.5px] text-foreground-600">
          과정 {courses.length}개 · 이름을 바꾸면 그 과정에 속한 세부 업무도 함께 옮겨집니다.
        </p>
        <Button size="sm" onClick={startNew}>
          <i className="ri-add-line text-[24px]"></i>
          과정 추가
        </Button>
      </div>

      {error ? (
        <div className="mt-3 bg-primary-50 border border-primary-200 rounded-md px-3 py-2 flex flex-col sm:flex-row sm:items-center gap-2">
          <p className="flex-1 text-[18px] text-primary-700">{error}</p>
          <Button variant="outline" size="sm" onClick={reload}>
            <i className="ri-refresh-line text-[24px]"></i>
            다시 시도
          </Button>
        </div>
      ) : null}

      <Modal
        open={formOpen}
        title={draft.id ? '과정 수정' : '과정 추가'}
        subtitle={draft.id ? '이름을 바꾸면 소속 세부 업무도 함께 옮겨집니다' : '새 과정을 만들어 세부 업무를 담을 수 있어요'}
        icon="ri-folder-settings-line"
        onClose={() => setFormOpen(false)}
        closeDisabled={busy}
        maxWidthClass="max-w-[720px]"
        footer={
          <>
            <Button
              variant="outline"
              size="md"
              onClick={() => {
                setFormOpen(false);
                setDraft({ ...emptyDraft });
              }}
              disabled={busy}
            >
              취소
            </Button>
            <Button type="submit" size="md" disabled={busy} form="course-form">
              <i className="ri-save-3-line text-[24px]"></i>
              {busy ? '저장 중…' : '저장'}
            </Button>
          </>
        }
      >
        <form id="course-form" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr] gap-3">
            <label className="block min-w-0">
              <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
                과정 이름
              </span>
              <input
                type="text"
                value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                placeholder="예: 공통"
                maxLength={20}
                className={inputClass}
              />
            </label>

            <div className="block min-w-0">
              <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
                심화 단계 운영
              </span>
              <div className="flex items-center gap-1 p-1 rounded-md bg-background-100 border border-background-200">
                {[
                  { value: true, label: '기본 + 심화', icon: 'ri-fire-line' },
                  { value: false, label: '기본만', icon: 'ri-checkbox-circle-line' },
                ].map((option) => {
                  const active = draft.hasAdvanced === option.value;
                  return (
                    <button
                      key={String(option.value)}
                      type="button"
                      onClick={() => setDraft({ ...draft, hasAdvanced: option.value })}
                      className={[
                        'flex-1 h-8 rounded text-[18px] font-label font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap',
                        active
                          ? option.value
                            ? 'bg-accent-500 text-foreground-950'
                            : 'bg-primary-500 text-white'
                          : 'text-foreground-600 hover:text-foreground-950',
                      ].join(' ')}
                    >
                      <i className={`${option.icon} text-[21px]`}></i>
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <label className="mt-3 block min-w-0">
            <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
              과정 설명
            </span>
            <textarea
              value={draft.description}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })}
              placeholder="예: 모든 업무에 공통으로 적용되는 기본 규칙과 안전 기준을 확인합니다."
              maxLength={160}
              rows={2}
              className="w-full box-border px-3 py-2 rounded-md border border-background-200 bg-background-50 text-[20px] leading-relaxed text-foreground-950 placeholder:text-foreground-400 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 resize-none"
            ></textarea>
            <span className="mt-1 block text-[16px] text-foreground-500">
              {draft.description.length} / 160자 · 카드에 두 줄까지 보입니다.
            </span>
          </label>

          <div className="mt-3">
            <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
              아이콘
            </span>
            <div className="flex flex-wrap gap-1.5">
              {COURSE_ICONS.map((icon) => {
                const active = draft.icon === icon;
                return (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => setDraft({ ...draft, icon })}
                    aria-label={`아이콘 ${icon}`}
                    className={[
                      'w-10 h-10 rounded-md border flex items-center justify-center transition-colors cursor-pointer',
                      active
                        ? 'bg-primary-500 border-primary-500 text-white'
                        : 'bg-background-50 border-background-200 text-foreground-600 hover:border-primary-300 hover:text-primary-600',
                    ].join(' ')}
                  >
                    <i className={`${icon} text-[24px]`}></i>
                  </button>
                );
              })}
            </div>
          </div>

        </form>
      </Modal>

      {loading ? (
        <div className="mt-3 bg-background-50 border border-background-200 rounded-lg py-14 flex flex-col items-center gap-3 text-foreground-500">
          <i className="ri-loader-4-line text-[34px] animate-spin"></i>
          <p className="text-[20px]">과정 목록을 불러오는 중입니다…</p>
        </div>
      ) : (
        <ul className="mt-3 space-y-2">
          {courses.map((course) => (
            <li
              key={course.id}
              className="bg-background-50 border border-background-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3"
            >
              <span className="w-10 h-10 rounded-md bg-primary-100 text-primary-600 flex items-center justify-center shrink-0">
                <i className={`${course.icon} text-[27px]`}></i>
              </span>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-[20px] font-bold text-foreground-950 truncate">
                    {course.name}
                  </p>
                  <span
                    className={[
                      'px-1.5 py-0.5 rounded text-[15.5px] font-label font-bold border whitespace-nowrap',
                      course.hasAdvanced
                        ? 'bg-accent-100 text-accent-800 border-accent-200'
                        : 'bg-background-100 text-foreground-600 border-background-200',
                    ].join(' ')}
                  >
                    {course.hasAdvanced ? '기본 + 심화' : '기본만'}
                  </span>
                </div>
                <p className="mt-0.5 text-[17.5px] leading-relaxed text-foreground-500 line-clamp-2">
                  {course.description || '설명이 없습니다. [수정]을 눌러 설명을 추가해 보세요.'}
                </p>
              </div>

              {confirmId === course.id ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[17.5px] text-primary-700 whitespace-nowrap">삭제할까요?</span>
                  <Button size="sm" disabled={busy} onClick={() => void handleDelete(course.id)}>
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
                    onClick={() => startEdit(course)}
                    className="h-9 px-2.5 rounded-md border border-background-200 text-[18px] font-label font-bold text-foreground-700 hover:border-primary-300 hover:text-primary-600 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    수정
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmId(course.id)}
                    className="w-9 h-9 rounded-md border border-background-200 text-foreground-500 hover:text-primary-600 hover:border-primary-300 transition-colors cursor-pointer"
                    aria-label={`${course.name} 삭제`}
                  >
                    <i className="ri-delete-bin-line text-[24px]"></i>
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {!loading && courses.length === 0 ? (
        <div className="mt-3 bg-background-50 border border-dashed border-background-300 rounded-lg py-12 px-4 text-center">
          <i className="ri-folder-add-line text-[34px] text-foreground-400"></i>
          <p className="mt-2 text-[20px] font-bold text-foreground-800">아직 과정이 없어요</p>
          <p className="mt-1 text-[17.5px] text-foreground-500">
            [과정 추가]를 눌러 첫 과정을 만들어 주세요.
          </p>
        </div>
      ) : null}
    </div>
  );
}