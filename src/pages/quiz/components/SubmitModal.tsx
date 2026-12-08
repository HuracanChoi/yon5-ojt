import Button from '@/components/base/Button';

type SubmitModalProps = {
  unanswered: number;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function SubmitModal({ unanswered, onCancel, onConfirm }: SubmitModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-modal-title"
    >
      <button
        type="button"
        aria-label="닫기"
        onClick={onCancel}
        className="absolute inset-0 bg-black/70"
      ></button>
      <div className="relative w-full max-w-[540px] bg-background-50 rounded-xl border border-background-200 p-6 md:p-8 animate-pop-in">
        <div className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center">
          <i className="ri-question-line text-[28px] md:text-[36px]"></i>
        </div>
        <h3
          id="submit-modal-title"
          className="mt-4 font-heading text-[20px] md:text-[26px] font-black text-foreground-950"
        >
          아직 풀지 않은 문제가 있어요
        </h3>
        <p className="mt-1.5 text-[15px] md:text-[19.5px] text-foreground-600 leading-relaxed">
          {unanswered}문항이 비어 있습니다. 비어 있는 문항은 오답으로 처리되고, 제출하면 바로
          채점됩니다.
        </p>
        <div className="mt-7 flex items-center gap-3">
          <Button variant="outline" size="md" className="flex-1" onClick={onCancel}>
            계속 풀기
          </Button>
          <Button size="md" className="flex-1" onClick={onConfirm}>
            제출하기
          </Button>
        </div>
      </div>
    </div>
  );
}