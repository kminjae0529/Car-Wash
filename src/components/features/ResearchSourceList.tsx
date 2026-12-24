import { ExternalLink } from 'lucide-react';
import { SOURCE_TYPE_LABELS } from '@/components/ui/labels';
import type { ResearchSource } from '@/types/wash';

export interface ResearchSourceListProps {
  sources: readonly ResearchSource[];
  heading?: string;
  compact?: boolean;
  inline?: boolean;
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
  inline = false,
}: ResearchSourceListProps) {
  const safeSources = sources.filter((source) => isSafeHttpsUrl(source.url));

  if (safeSources.length === 0) {
    return null;
  }

  if (inline) {
    return (
      <div className="source-links">
        <span>{heading}</span>
        {safeSources.map((source, index) => (
          <a
            key={source.id}
            href={source.url.trim()}
            target="_blank"
            rel="noopener noreferrer"
            title={`${source.title} · ${SOURCE_TYPE_LABELS[source.sourceType]} · ${source.verifiedAt}`}
          >
            {index + 1}. {source.publisher}
            <ExternalLink className="ml-1 inline h-3 w-3" aria-hidden="true" />
          </a>
        ))}
      </div>
    );
  }

  return (
    <div className="min-w-0 rounded-xl bg-slate-50 px-3.5 py-3">
      <p className="text-xs font-semibold text-slate-500">
        {heading} <span className="font-normal text-slate-400">{safeSources.length}</span>
      </p>
      <ul
        role="list"
        className={`mt-1.5 ${compact ? 'space-y-1.5' : 'grid gap-x-4 gap-y-2 sm:grid-cols-2'}`}
      >
        {safeSources.map((source) => (
          <li key={source.id} className="min-w-0 text-[13px] leading-relaxed text-slate-600">
            <a
              href={source.url.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full items-center gap-1 break-words font-medium text-slate-800 hover:text-sky-700 hover:underline"
            >
              <span className="min-w-0 break-words">{source.title}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            </a>
            <div className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
              <span>{SOURCE_TYPE_LABELS[source.sourceType]}</span>
              <span aria-hidden="true">·</span>
              <span>{source.publisher}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={source.verifiedAt}>{source.verifiedAt}</time>
            </div>
            {!compact ? (
              <p className="mt-0.5 break-words text-xs text-slate-500">{source.excerpt}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
