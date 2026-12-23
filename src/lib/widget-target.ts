/** Where this device can keep a car in sight: Mac menu bar, phone lock screen, or a floating window */
export type WidgetTarget = 'mac' | 'ios' | 'android' | 'window';

export function getWidgetTarget({
  userAgent,
  maxTouchPoints,
}: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>): WidgetTarget {
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'ios';
  if (/Android/.test(userAgent)) return 'android';
  // An iPad asking for desktop pages calls itself a Mac
  if (/Macintosh/.test(userAgent)) return maxTouchPoints > 1 ? 'ios' : 'mac';
  return 'window';
}
