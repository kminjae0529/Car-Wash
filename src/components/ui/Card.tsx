import { cn } from '@/lib/cn';

export interface CardProps {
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
}: CardProps) {
  return (
    <Component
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
