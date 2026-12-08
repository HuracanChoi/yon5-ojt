import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'outline' | 'secondary' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary-500 text-white hover:bg-primary-600 active:bg-primary-600 disabled:bg-background-300 disabled:text-foreground-500',
  outline:
    'bg-background-50 text-foreground-900 border border-background-300 hover:border-primary-400 hover:text-primary-600 disabled:text-foreground-500',
  secondary:
    'bg-secondary-500 text-foreground-950 hover:bg-secondary-400 disabled:bg-background-300 disabled:text-foreground-500',
  ghost:
    'bg-transparent text-foreground-700 hover:bg-background-100 disabled:text-foreground-500',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-[14px] rounded-md gap-1 md:h-10 md:px-3.5 md:text-[18px]',
  md: 'h-10 px-4 text-[15px] rounded-md gap-1.5 md:h-12 md:px-5 md:text-[20px]',
  lg: 'h-12 px-5 text-[16.5px] rounded-md gap-1.5 md:h-14 md:px-7 md:text-[22.5px]',
};

export function buttonStyles(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  extra = '',
): string {
  return [
    'inline-flex items-center justify-center font-label font-bold whitespace-nowrap transition-colors duration-150',
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 focus-visible:ring-offset-1',
    'disabled:cursor-not-allowed',
    variantClasses[variant],
    sizeClasses[size],
    extra,
  ]
    .filter(Boolean)
    .join(' ');
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
};

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={buttonStyles(variant, size, className)} {...rest}>
      {children}
    </button>
  );
}