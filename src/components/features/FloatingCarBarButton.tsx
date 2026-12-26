'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { PictureInPicture2 } from 'lucide-react';
import {
  isInsideCarBar,
  subscribeFloatingCarBar,
  toggleFloatingCarBar,
} from '@/lib/mac-car-bar';

const NEVER_CHANGES = () => () => {};

/** Only shown inside the Mac app: keeps the studio on top of other apps */
export function FloatingCarBarButton() {
  const isInside = useSyncExternalStore(NEVER_CHANGES, isInsideCarBar, () => false);
  const [isFloating, setIsFloating] = useState(false);
  useEffect(() => subscribeFloatingCarBar(setIsFloating), []);
  if (!isInside) return null;
  return (
    <button
      type="button"
      data-testid="car-bar-float-btn"
      aria-pressed={isFloating}
      title={isFloating ? '상단바 아래에서 열리게 되돌리기' : '다른 앱 위에 계속 띄워 두기'}
      onClick={toggleFloatingCarBar}
      className={`inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2.5 text-xs font-bold ${
        isFloating ? 'bg-white text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
      }`}
    >
      <PictureInPicture2 className="h-3.5 w-3.5" aria-hidden="true" />
      띄우기
    </button>
  );
}
