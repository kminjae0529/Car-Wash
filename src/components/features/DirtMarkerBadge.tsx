export interface DirtMarkerBadgeProps {
  label: string;
  value: number;
  isHighlighted: boolean;
  labelTestId?: string;
}

/** Dot and percentage pill shared by the home studio and wash bay dirt markers */
export function DirtMarkerBadge({
  label,
  value,
  isHighlighted,
  labelTestId,
}: DirtMarkerBadgeProps) {
  const isSevere = value >= 60;
  return (
    <span className="relative flex items-center gap-1">
      <span
        className={`h-3.5 w-3.5 shrink-0 rounded-full border-2 border-white shadow-md ${
          isHighlighted
            ? 'bg-rose-600'
            : isSevere
              ? 'bg-amber-600'
              : 'bg-amber-500'
        }`}
      />
      <span
        data-testid={labelTestId}
        className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-sm backdrop-blur-xs ${
          isHighlighted
            ? 'border-rose-500 bg-rose-600 text-white'
            : isSevere
              ? 'border-amber-700/80 bg-amber-900/90 text-amber-50'
              : 'border-amber-300 bg-white/95 text-amber-950'
        }`}
      >
        {label} · {value}%
      </span>
    </span>
  );
}
