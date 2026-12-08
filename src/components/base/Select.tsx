import { useEffect, useMemo, useRef, useState } from 'react';

export type SelectOption = {
  value: string;
  label: string;
};

export type SelectGroup = {
  label: string;
  options: SelectOption[];
};

type SelectProps = {
  value: string;
  onChange: (value: string) => void;
  options?: SelectOption[];
  groups?: SelectGroup[];
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
};

export default function Select({
  value,
  onChange,
  options = [],
  groups,
  placeholder = '선택해 주세요',
  ariaLabel,
  className = '',
  disabled = false,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const flatOptions = useMemo(() => {
    if (groups && groups.length > 0) return groups.flatMap((group) => group.options);
    return options;
  }, [groups, options]);

  const selected = flatOptions.find((option) => option.value === value);

  // 바깥을 누르거나 ESC를 누르면 목록을 닫는다.
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const renderOption = (option: SelectOption) => {
    const active = option.value === value;
    return (
      <li key={option.value}>
        <button
          type="button"
          onClick={() => {
            onChange(option.value);
            setOpen(false);
          }}
          className={[
            'w-full text-left px-3 py-2 rounded text-[19.5px] leading-relaxed transition-colors cursor-pointer flex items-center justify-between gap-2',
            active
              ? 'bg-primary-50 text-primary-700 font-bold'
              : 'text-foreground-800 hover:bg-background-100 hover:text-foreground-950',
          ].join(' ')}
        >
          <span className="truncate">{option.label}</span>
          {active ? <i className="ri-check-line text-[21px] text-primary-600 shrink-0"></i> : null}
        </button>
      </li>
    );
  };

  return (
    <div ref={containerRef} className="relative w-full box-border">
      <button
        type="button"
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={[
          'w-full box-border h-10 px-3 rounded-md border bg-background-50 text-[20px] text-left inline-flex items-center justify-between gap-2 transition-colors',
          disabled
            ? 'border-background-200 text-foreground-400 cursor-not-allowed'
            : open
              ? 'border-primary-500 ring-2 ring-primary-100 text-foreground-950 cursor-pointer'
              : 'border-background-200 text-foreground-950 hover:border-primary-300 cursor-pointer',
          className,
        ].join(' ')}
      >
        <span className={`truncate ${selected ? '' : 'text-foreground-400'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <i
          className={`ri-arrow-down-s-line text-[24px] shrink-0 text-foreground-500 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        ></i>
      </button>

      {open ? (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 bg-background-50 border border-background-200 rounded-md p-1 max-h-72 overflow-y-auto">
          {groups && groups.length > 0 ? (
            <ul>
              {groups.map((group) => (
                <li key={group.label}>
                  <p className="px-3 pt-2 pb-1 text-[16.5px] font-label font-bold text-foreground-500">
                    {group.label}
                  </p>
                  <ul>{group.options.map(renderOption)}</ul>
                </li>
              ))}
            </ul>
          ) : (
            <ul>{options.map(renderOption)}</ul>
          )}
        </div>
      ) : null}
    </div>
  );
}