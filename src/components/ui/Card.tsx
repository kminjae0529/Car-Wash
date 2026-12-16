import { cn } from '@/lib/cn';

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
  as?: 'article' | 'div' | 'section';
  highlighted?: boolean;
  className?: string;
}

export function Card({
  children,
  as: Component = 'div',
  highlighted = false,
  className,
  ...rest
}: CardProps) {
  return (
    <Component
      {...rest}
      className={cn(
        'min-w-0 rounded-2xl border bg-white p-4 transition-colors sm:p-6',
        highlighted
          ? 'border-sky-500 ring-1 ring-sky-500'
          : 'border-slate-200',
        className,
      )}
    >
      {children}
    </Component>
  );
}
