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
        'min-w-0 rounded-2xl border-2 bg-white p-4 shadow-xs transition-colors sm:p-5',
        highlighted
          ? 'border-sky-700 bg-sky-50/40'
          : 'border-slate-200',
        className,
      )}
    >
      {children}
    </Component>
  );
}
