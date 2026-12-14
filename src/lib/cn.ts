import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const CW_COLOR_TOKENS = [
  'cw-bg',
  'cw-surface',
  'cw-surface-subtle',
  'cw-text',
  'cw-text-muted',
  'cw-primary',
  'cw-primary-strong',
  'cw-border',
  'cw-success',
  'cw-success-soft',
  'cw-warning',
  'cw-warning-soft',
  'cw-danger',
  'cw-focus',
] as const;

const CW_FONT_SIZE_TOKENS = ['cw-title', 'cw-body', 'cw-caption'] as const;
const CW_SPACING_TOKENS = ['cw-xs', 'cw-sm', 'cw-md', 'cw-lg', 'cw-xl'] as const;
const CW_RADIUS_TOKENS = ['cw-sm', 'cw-md', 'cw-lg', 'cw-pill'] as const;
const CW_SHADOW_TOKENS = ['cw-card', 'cw-floating'] as const;

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      color: [...CW_COLOR_TOKENS],
      text: [...CW_FONT_SIZE_TOKENS],
      spacing: [...CW_SPACING_TOKENS],
      radius: [...CW_RADIUS_TOKENS],
      shadow: [...CW_SHADOW_TOKENS],
    },
    classGroups: {
      'font-size': [{ text: [...CW_FONT_SIZE_TOKENS] }],
      'text-color': [{ text: [...CW_COLOR_TOKENS] }],
      'bg-color': [{ bg: [...CW_COLOR_TOKENS] }],
      'border-color': [{ border: [...CW_COLOR_TOKENS] }],
      'outline-color': [{ outline: [...CW_COLOR_TOKENS] }],
      rounded: [{ rounded: [...CW_RADIUS_TOKENS] }],
      shadow: [{ shadow: [...CW_SHADOW_TOKENS] }],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
