import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

type QuestionImageProps = {
  src: string;
  alt: string;
  title?: string;
  /** 썸네일 영역 크기·모양 (기본: 응시 화면 기준) */
  thumbClassName?: string;
  /** 썸네일 위에 "크게 보기" 안내를 표시할지 (아주 작은 썸네일에서는 끕니다) */
  showHint?: boolean;
};

const DEFAULT_THUMB =
  'w-full max-w-[680px] h-[240px] md:h-[340px] rounded-md overflow-hidden border border-background-200 bg-background-100';

export default function QuestionImage({
  src,
  alt,
  title,
  thumbClassName,
  showHint = true,
}: QuestionImageProps) {
  const [open, setOpen] = useState(false);
  const [broken, setBroken] = useState(false);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (broken) return null;

  return (
    <>
      <div className={thumbClassName ?? DEFAULT_THUMB}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group relative block w-full h-full cursor-zoom-in bg-background-100"
          aria-label={`${alt} 크게 보기`}
        >
          <img
            src={src}
            alt={alt}
            title={title ?? alt}
            className="w-full h-full object-cover object-top"
            onError={() => setBroken(true)}
          />
          {showHint ? (
            <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-foreground-950/70 px-2 py-1 text-[15px] font-label font-bold text-background-50 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
              <i className="ri-zoom-in-line text-[18px]"></i> 크게 보기
            </span>
          ) : null}
        </button>
      </div>

      {open
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`${alt} 확대 보기`}
              className="fixed inset-0 z-[120] flex items-center justify-center p-4 md:p-8 bg-foreground-950/85 animate-fade-in"
              onClick={close}
            >
              <button
                type="button"
                onClick={close}
                className="absolute top-4 right-4 w-10 h-10 rounded-md bg-background-50/95 flex items-center justify-center text-foreground-900 hover:bg-background-50 transition-colors cursor-pointer"
                aria-label="확대 이미지 닫기"
              >
                <i className="ri-close-line text-[27px]"></i>
              </button>

              <figure
                className="max-w-full max-h-full flex flex-col items-center gap-2"
                onClick={(event) => event.stopPropagation()}
              >
                <img
                  src={src}
                  alt={alt}
                  className="max-w-full max-h-[78vh] md:max-h-[82vh] w-auto h-auto object-contain rounded-md bg-background-50"
                />
                {title ? (
                  <figcaption className="text-[16.5px] text-background-100/85 text-center">
                    {title}
                  </figcaption>
                ) : null}
              </figure>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}