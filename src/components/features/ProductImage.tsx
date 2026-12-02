'use client';

import { useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/cn';
import type { ProductCategory } from '@/types/wash';

export interface ProductImageProps {
  src?: string | null;
  alt: string;
  category?: ProductCategory;
  sizes?: string;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
}

const CATEGORY_ACCENT_COLORS: Readonly<Record<ProductCategory, string>> = {
  car_shampoo: 'text-sky-700 bg-sky-50',
  prewash: 'text-indigo-700 bg-indigo-50',
  rinseless: 'text-teal-700 bg-teal-50',
  decontamination: 'text-purple-700 bg-purple-50',
  sealant_qd: 'text-amber-700 bg-amber-50',
  leather_interior: 'text-stone-700 bg-stone-100',
  wheel_tire: 'text-slate-700 bg-slate-100',
  glass_care: 'text-cyan-700 bg-cyan-50',
};

export function ProductImage({
  src,
  alt,
  category = 'car_shampoo',
  sizes = '(max-width: 768px) 100vw, 240px',
  className,
  imageClassName,
  priority = false,
}: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const normalizedSrc = src?.trim() ? src.trim() : null;
  const shouldRenderImage = Boolean(normalizedSrc) && failedSrc !== normalizedSrc;

  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs',
        className,
      )}
    >
      {shouldRenderImage && normalizedSrc ? (
        <Image
          src={normalizedSrc}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized={!normalizedSrc.startsWith('/')}
          onError={() => setFailedSrc(normalizedSrc)}
          className={cn('object-contain p-2 transition-transform duration-300', imageClassName)}
        />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className={cn(
            'flex h-full w-full flex-col items-center justify-center gap-1.5 p-3',
            CATEGORY_ACCENT_COLORS[category],
          )}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 48 48"
            className="h-10 w-10 opacity-85"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 6h10v5l3 4v25a2 2 0 0 1-2 2H18a2 2 0 0 1-2-2V15l3-4V6Z" />
            <path d="M19 6h10" />
            <path d="M16 21h16" />
            <path d="M16 33h16" />
          </svg>
          <span className="text-[10px] font-bold tracking-tight opacity-75">
            제품 이미지
          </span>
        </div>
      )}
    </div>
  );
}
