import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Button from '@/components/base/Button';
import Modal from '@/components/base/Modal';
import QuestionImage from '@/components/feature/QuestionImage';
import Select from '@/components/base/Select';
import type { QuizQuestion, Subject } from '@/mocks/subjects';
import { saveQuestion, uploadQuestionImage } from '@/lib/adminApi';
import { levelLabel } from '@/lib/courses';

type QuestionFormProps = {
  code: string;
  subjects: Subject[];
  defaultSubjectId: string;
  initial: QuizQuestion | null;
  onSaved: () => void;
  onClose: () => void;
};

const optionLabels = ['①', '②', '③', '④'];
const emptyOptions = ['', '', '', ''];

export default function QuestionForm({
  code,
  subjects,
  defaultSubjectId,
  initial,
  onSaved,
  onClose,
}: QuestionFormProps) {
  const [subjectId, setSubjectId] = useState(defaultSubjectId);
  const [questionText, setQuestionText] = useState(initial?.question ?? '');
  const [options, setOptions] = useState<string[]>(() => {
    const base = initial?.options ?? [];
    return [0, 1, 2, 3].map((index) => base[index] ?? emptyOptions[index]);
  });
  const [answerIndex, setAnswerIndex] = useState(initial?.answerIndex ?? 0);
  const [explanation, setExplanation] = useState(initial?.explanation ?? '');
  const [imagePath, setImagePath] = useState(initial?.imagePath ?? '');
  const [imagePreview, setImagePreview] = useState<string | null>(initial?.image ?? null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 과정별로 묶어서 선택 목록을 보여 준다.
  const groupedSubjects = (() => {
    const map = new Map<string, Subject[]>();
    subjects.forEach((subject) => {
      const key = subject.category || '공통';
      const list = map.get(key) ?? [];
      list.push(subject);
      map.set(key, list);
    });
    return Array.from(map.entries());
  })();

  const handleOptionChange = (index: number, value: string) => {
    setOptions((prev) => prev.map((item, itemIndex) => (itemIndex === index ? value : item)));
    setError('');
  };

  const handleImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || uploading) return;

    setUploading(true);
    setError('');
    try {
      const result = await uploadQuestionImage(code, file);
      setImagePath(result.path);
      setImagePreview(result.previewUrl);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : '이미지를 올리지 못했어요.');
    } finally {
      setUploading(false);
    }
  };

  const handleImageRemove = () => {
    setImagePath('');
    setImagePreview(null);
    setError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    if (!subjectId) {
      setError('세부 업무를 선택해 주세요.');
      return;
    }
    if (questionText.trim().length < 5) {
      setError('문제 내용을 5자 이상 입력해 주세요.');
      return;
    }
    if (options.some((option) => option.trim().length === 0)) {
      setError('보기 4개를 모두 입력해 주세요.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await saveQuestion(code, {
        id: initial?.id,
        subjectId,
        question: questionText.trim(),
        choices: options.map((option) => option.trim()),
        answerIndex,
        explanation: explanation.trim(),
        imagePath,
      });
      onSaved();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : '문제를 저장하지 못했어요.',
      );
      setSaving(false);
    }
  };

  const inputClass =
    'w-full box-border h-10 px-3 rounded-md border border-background-200 bg-background-50 text-[21px] text-foreground-950 placeholder:text-foreground-400 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100';

  const busy = saving || uploading;

  const currentSubject = subjects.find((subject) => subject.id === subjectId);
  const subtitle = currentSubject
    ? `${currentSubject.category} · ${levelLabel(currentSubject.level)} · ${currentSubject.title}`
    : undefined;

  return (
    <Modal
      open
      title={initial ? '문제 수정' : '문제 추가'}
      subtitle={subtitle}
      icon={initial ? 'ri-edit-2-line' : 'ri-add-circle-line'}
      onClose={onClose}
      closeDisabled={saving}
      maxWidthClass="max-w-[820px]"
      footer={
        <>
          <Button variant="outline" size="md" onClick={onClose} disabled={saving}>
            취소
          </Button>
          <Button type="submit" size="md" disabled={busy} form="question-form">
            <i className="ri-save-3-line text-[24px]"></i>
            {saving ? '저장 중…' : '저장'}
          </Button>
        </>
      }
    >
      <form id="question-form" onSubmit={handleSubmit}>
      <div className="space-y-3.5">
        <label className="block min-w-0">
          <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
            세부 업무
          </span>
          <Select
            value={subjectId}
            onChange={setSubjectId}
            ariaLabel="세부 업무 선택"
            placeholder="세부 업무를 선택해 주세요"
            groups={groupedSubjects.map(([courseName, items]) => ({
              label: courseName,
              options: items.map((subject) => ({
                value: subject.id,
                label: `[${levelLabel(subject.level)}] ${subject.title}`,
              })),
            }))}
          />
        </label>

        <label className="block min-w-0">
          <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
            문제 내용
          </span>
          <textarea
            value={questionText}
            onChange={(event) => {
              setQuestionText(event.target.value);
              setError('');
            }}
            rows={3}
            maxLength={1000}
            placeholder=""
            className="w-full box-border px-3 py-2.5 rounded-md border border-background-200 bg-background-50 text-[21px] text-foreground-950 placeholder:text-foreground-400 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 resize-y"
          />
        </label>

        <div>
          <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
            보기 4개 · 정답 선택
          </span>
          <div className="space-y-2">
            {options.map((option, index) => (
              <div key={index} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAnswerIndex(index)}
                  className={[
                    'shrink-0 w-9 h-10 rounded-md border flex items-center justify-center text-[19.5px] font-label font-bold transition-colors cursor-pointer',
                    answerIndex === index
                      ? 'bg-primary-500 text-white border-primary-500'
                      : 'bg-background-100 text-foreground-600 border-background-200 hover:border-primary-300',
                  ].join(' ')}
                  aria-label={`${index + 1}번 보기를 정답으로 지정`}
                >
                  {optionLabels[index]}
                </button>
                <input
                  type="text"
                  value={option}
                  onChange={(event) => handleOptionChange(index, event.target.value)}
                  maxLength={400}
                  placeholder={`${index + 1}번 보기`}
                  className={inputClass}
                />
              </div>
            ))}
          </div>
          <p className="mt-1.5 text-[16.5px] text-foreground-500">
            정답으로 지정할 보기의 번호 버튼을 눌러 주세요. (현재 정답 {optionLabels[answerIndex]})
          </p>
        </div>

        <label className="block min-w-0">
          <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
            해설
          </span>
          <textarea
            value={explanation}
            onChange={(event) => setExplanation(event.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="정답인 이유와 오답을 고르기 쉬운 이유를 적어 주세요."
            className="w-full box-border px-3 py-2.5 rounded-md border border-background-200 bg-background-50 text-[21px] text-foreground-950 placeholder:text-foreground-400 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 resize-y"
          />
        </label>

        <div>
          <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
            참고 이미지 (선택)
          </span>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="w-full sm:w-[240px] h-[150px] shrink-0 rounded-md border border-background-200 bg-background-100 overflow-hidden flex items-center justify-center">
              {imagePreview ? (
                <QuestionImage
                  src={imagePreview}
                  alt="문제 참고 이미지 미리보기"
                  thumbClassName="w-full h-full"
                  showHint={false}
                />
              ) : (
                <div className="flex flex-col items-center gap-1 text-foreground-400">
                  <i className="ri-image-add-line text-[30px]"></i>
                  <span className="text-[16.5px] whitespace-nowrap">올린 사진이 없어요</span>
                </div>
              )}
            </div>

            <div className="flex flex-col items-start justify-center gap-2 min-w-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => void handleImageChange(event)}
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <i className="ri-upload-2-line text-[24px]"></i>
                  {uploading ? '올리는 중…' : imagePreview ? '사진 바꾸기' : '사진 올리기'}
                </Button>
                {imagePreview ? (
                  <Button variant="outline" size="sm" disabled={busy} onClick={handleImageRemove}>
                    <i className="ri-delete-bin-line text-[24px]"></i>
                    사진 빼기
                  </Button>
                ) : null}
              </div>
              <p className="text-[16.5px] leading-relaxed text-foreground-500">
                jpg·png 사진을 1장 올릴 수 있어요. 응시 화면에서 문제와 함께 보여요. 미리보기를 누르면
                크게 볼 수 있어요.
              </p>
            </div>
          </div>
        </div>

      </div>

      {error ? (
        <p className="mt-3 flex items-start gap-1.5 text-[18px] leading-relaxed text-primary-700 bg-primary-50 border border-primary-200 rounded-md px-3 py-2">
          <i className="ri-error-warning-line text-[21px] mt-0.5"></i>
          <span>{error}</span>
        </p>
      ) : null}
      </form>
    </Modal>
  );
}