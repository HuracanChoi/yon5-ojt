import { useEffect, type ReactNode } from 'react';

type ModalProps = {
  open: boolean;
  title: string;
  subtitle?: string;
  icon?: string;
  onClose: () => void;
  closeDisabled?: boolean;
  maxWidthClass?: string;
  footer?: ReactNode;
  children: ReactNode;
};

export default function Modal({
  open,
  title,
  subtitle,
  icon,
  onClose,
  closeDisabled = false,
  maxWidthClass = 'max-w-[760px]',
  footer,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !closeDisabled) onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, closeDisabled, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <button
        type="button"
        aria-label="팝업 닫기"
        onClick={() => {
          if (!closeDisabled) onClose();
        }}
        className={[
          'absolute inset-0 bg-black/60 backdrop-blur-[2px] animate-fade-in',
          closeDisabled ? 'cursor-not-allowed' : 'cursor-pointer',
        ].join(' ')}
      ></button>

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={[
          'relative w-full bg-background-50 border border-background-200 flex flex-col overflow-hidden animate-pop-in',
          'rounded-t-xl sm:rounded-lg max-h-[92vh] sm:max-h-[88vh]',
          maxWidthClass,
        ].join(' ')}
      >
        <div className="shrink-0 flex items-center gap-2.5 px-4 md:px-5 py-3 border-b border-background-200 bg-background-100/60">
          {icon ? (
            <span className="w-9 h-9 rounded-md bg-primary-50 border border-primary-100 text-primary-500 flex items-center justify-center shrink-0">
              <i className={`${icon} text-[24px]`}></i>
            </span>
          ) : null}
          <div className="min-w-0 flex-1">
            <h3 className="font-heading text-[20px] md:text-[22px] font-black text-foreground-950 truncate">
              {title}
            </h3>
            {subtitle ? (
              <p className="mt-0.5 text-[14.5px] md:text-[16px] text-foreground-500 truncate">
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={closeDisabled}
            className="shrink-0 w-9 h-9 rounded-md border border-background-200 flex items-center justify-center text-foreground-500 hover:text-foreground-900 hover:border-primary-300 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="닫기"
          >
            <i className="ri-close-line text-[26px]"></i>
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 md:px-5 py-4">{children}</div>

        {footer ? (
          <div className="shrink-0 flex items-center justify-end gap-2 flex-wrap px-4 md:px-5 py-3 border-t border-background-200 bg-background-100/60">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}