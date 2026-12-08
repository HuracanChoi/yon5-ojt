type ToastTone = 'ok' | 'error';

export type ToastNotice = { message: string; tone: ToastTone } | null;

type ToastProps = {
  notice: ToastNotice;
};

export default function Toast({ notice }: ToastProps) {
  if (!notice) return null;

  const isOk = notice.tone === 'ok';

  return (
    <div className="fixed inset-x-0 bottom-4 md:bottom-6 z-[60] px-4 flex justify-center pointer-events-none">
      <div
        role="status"
        aria-live="polite"
        className={[
          'pointer-events-auto flex items-start gap-2 max-w-[560px] rounded-lg border px-4 py-2.5 animate-fade-up',
          isOk
            ? 'bg-background-50 border-secondary-300'
            : 'bg-background-50 border-primary-300',
        ].join(' ')}
      >
        <i
          className={[
            'text-[22px] mt-0.5 shrink-0',
            isOk ? 'ri-checkbox-circle-line text-secondary-300' : 'ri-error-warning-line text-primary-500',
          ].join(' ')}
        ></i>
        <p
          className={[
            'text-[15px] md:text-[17px] leading-relaxed',
            isOk ? 'text-foreground-900' : 'text-primary-200',
          ].join(' ')}
        >
          {notice.message}
        </p>
      </div>
    </div>
  );
}