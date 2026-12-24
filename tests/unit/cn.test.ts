import { describe, expect, it } from 'vitest';
import { cn } from '@/lib/cn';

describe('cn() tailwind-merge cw-* token conflict resolution', () => {
  it('preserves both typography and color cw-* utilities when combined', () => {
    expect(cn('text-cw-title text-cw-primary')).toBe('text-cw-title text-cw-primary');
    expect(cn('text-cw-primary text-cw-title')).toBe('text-cw-primary text-cw-title');
    expect(cn('text-cw-caption text-cw-text-muted')).toBe('text-cw-caption text-cw-text-muted');
  });

  it('merges conflicting font-size classes across Tailwind built-ins and cw-* typography tokens', () => {
    expect(cn('text-sm text-cw-body')).toBe('text-cw-body');
    expect(cn('text-cw-body text-xl')).toBe('text-xl');
    expect(cn('text-cw-caption text-cw-title')).toBe('text-cw-title');
  });

  it('merges conflicting text/background/border color classes with cw-* color tokens', () => {
    expect(cn('text-slate-900 text-cw-text')).toBe('text-cw-text');
    expect(cn('bg-white bg-cw-surface-subtle')).toBe('bg-cw-surface-subtle');
    expect(cn('border-slate-200 border-cw-border')).toBe('border-cw-border');
    expect(cn('text-cw-primary text-cw-primary-strong')).toBe('text-cw-primary-strong');
  });

  it('merges conflicting spacing classes across Tailwind built-ins and cw-* spacing tokens', () => {
    expect(cn('p-4 p-cw-lg')).toBe('p-cw-lg');
    expect(cn('p-cw-xs p-6')).toBe('p-6');
    expect(cn('gap-2 gap-cw-md')).toBe('gap-cw-md');
    expect(cn('mx-4 mx-cw-xl')).toBe('mx-cw-xl');
  });

  it('merges conflicting radius and shadow classes with cw-* tokens', () => {
    expect(cn('rounded-xl rounded-cw-md')).toBe('rounded-cw-md');
    expect(cn('rounded-2xl rounded-cw-lg')).toBe('rounded-cw-lg');
    expect(cn('rounded-full rounded-cw-pill')).toBe('rounded-cw-pill');
    expect(cn('shadow-xs shadow-cw-card')).toBe('shadow-cw-card');
    expect(cn('shadow-2xl shadow-cw-floating')).toBe('shadow-cw-floating');
  });

  it('preserves standard clsx + tailwind-merge behavior for existing call sites', () => {
    const isActive = true;
    const isHidden = false;
    expect(
      cn(
        'px-2 py-1 text-sm font-semibold',
        isActive && 'px-4 bg-white',
        isHidden && 'hidden',
      ),
    ).toBe('py-1 text-sm font-semibold px-4 bg-white');
  });
});
