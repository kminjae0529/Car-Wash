import { cn } from '@/lib/cn';

export interface SectionHeadingProps {
  id: string;
  eyebrow?: string;
  title: string;
  description?: string;
  badge?: React.ReactNode;
  className?: string;
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  badge,
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn('min-w-0 space-y-1.5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          {eyebrow ? (
            <p className="text-xs font-bold tracking-wider text-sky-800 uppercase">
              {eyebrow}
            </p>
          ) : null}
          <h2
            id={id}
            className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl"
          >
            {title}
          </h2>
        </div>
        {badge ? <div className="shrink-0">{badge}</div> : null}
      </div>
      {description ? (
        <p className="text-sm leading-relaxed text-slate-700">{description}</p>
      ) : null}
    </div>
  );
}
