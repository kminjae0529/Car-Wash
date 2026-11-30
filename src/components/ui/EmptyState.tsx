import { cn } from '@/lib/cn';

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center',
        className,
      )}
    >
      <p className="text-base font-semibold text-slate-900">{title}</p>
      <p className="mx-auto mt-1.5 max-w-xl text-sm leading-relaxed text-slate-600">
        {description}
      </p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}
