import { ExternalLink } from 'lucide-react';
import { SOURCE_TYPE_LABELS } from '@/components/ui/labels';
import type { ResearchSource } from '@/types/wash';

export interface ResearchSourceListProps {
  sources: readonly ResearchSource[];
  heading?: string;
  compact?: boolean;
}

export function isSafeHttpsUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

export function ResearchSourceList({
  sources,
  heading = '리서치 출처 및 근거',
  compact = false,
}: ResearchSourceListProps) {
  const safeSources = sources.filter((source) => isSafeHttpsUrl(source.url));

  if (safeSources.length === 0) {
    return null;
  }

  return (
    <div className="min-w-0 space-y-2">
      <p className="text-xs font-bold tracking-wide text-slate-700">
        {heading} ({safeSources.length})
      </p>
      <ul
        role="list"
        className={compact ? 'space-y-1.5' : 'grid gap-2.5 sm:grid-cols-2'}
      >
        {safeSources.map((source) => (
          <li
            key={source.id}
            className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs leading-relaxed text-slate-700"
          >
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-600">
              <span className="rounded bg-white px-1.5 py-0.5 text-slate-700 ring-1 ring-slate-200">
                {SOURCE_TYPE_LABELS[source.sourceType]}
              </span>
              <span>{source.publisher}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={source.verifiedAt}>{source.verifiedAt}</time>
            </div>
            <a
              href={source.url.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex min-h-11 max-w-full items-center gap-1.5 break-words font-semibold text-sky-800 underline decoration-sky-400/70 underline-offset-2 hover:text-sky-950"
            >
              <span className="min-w-0 break-words">{source.title}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
            {!compact ? (
              <p className="mt-1 break-words text-slate-600">{source.excerpt}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
