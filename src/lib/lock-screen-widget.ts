export interface LockScreenCar {
  name: string;
  status: string;
  colorName: string;
  /** PNG data URL */
  picture: string | null;
  /** Address that opens when the car on the lock screen is tapped */
  openUrl?: string;
}

/** Script for the free Scriptable app, which can put its own widget on the iPhone lock screen */
export function buildIosWidgetScript({
  name,
  status,
  colorName,
  picture,
  openUrl,
}: LockScreenCar): string {
  const image = picture?.startsWith('data:image/png;base64,') ? picture.split(',')[1] : '';
  return `// 카워시 가이드 - iPhone 잠금화면 위젯 (Scriptable)
const NAME = ${JSON.stringify(name)};
const STATUS = ${JSON.stringify(`${status} · ${colorName}`)};
const PICTURE = ${JSON.stringify(image)};
const family = config.widgetFamily ?? "accessoryRectangular";
const isLockScreen = family.startsWith("accessory");
const w = new ListWidget();${openUrl ? `\nw.url = ${JSON.stringify(openUrl)};` : ''}
if (!isLockScreen) w.backgroundColor = new Color("#0f172a");
const addCar = (box, width) => {
  if (!PICTURE) return;
  const car = box.addImage(Image.fromData(Data.fromBase64String(PICTURE)));
  car.imageSize = new Size(width, width * 9 / 16);
};
const addText = (box, text, font) => {
  const line = box.addText(text);
  line.font = font;
  line.textColor = Color.white();
  line.lineLimit = 1;
  line.minimumScaleFactor = 0.7;
};
if (family === "accessoryInline") {
  addText(w, NAME, Font.systemFont(12));
} else if (family === "accessoryCircular") {
  w.addAccessoryWidgetBackground = true;
  addCar(w, 50);
} else {
  addCar(w, isLockScreen ? 76 : 130);
  addText(w, NAME, Font.boldSystemFont(isLockScreen ? 13 : 16));
  if (!isLockScreen) addText(w, STATUS, Font.systemFont(12));
}
Script.setWidget(w);
if (!config.runsInWidget) await w.presentAccessoryRectangular();
Script.complete();
`;
}

export type LockScreenResult = 'shown' | 'denied' | 'unsupported' | 'error';

/** Android: a silent notification that stays on the lock screen */
export async function showOnLockScreen(
  vehicleId: string,
  { name, status, colorName, picture, openUrl }: LockScreenCar,
): Promise<LockScreenResult> {
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return 'unsupported';
  try {
    const registration = await navigator.serviceWorker.register('/sw.js');
    if ((await Notification.requestPermission()) !== 'granted') return 'denied';
    await navigator.serviceWorker.ready;
    (registration.active ?? registration.installing ?? registration.waiting)?.postMessage({
      type: 'UPDATE_CAR_LOCKSCREEN_WIDGET',
      payload: {
        vehicleId,
        url: openUrl,
        title: `${name} · ${status}`,
        body: colorName,
        icon: picture ?? undefined,
        image: picture ?? undefined,
      },
    });
    return 'shown';
  } catch {
    return 'error';
  }
}

export const LOCK_SCREEN_MESSAGES: Readonly<Record<LockScreenResult, string>> = {
  shown: '잠금화면 알림에 내 차를 표시했습니다. 알림을 지우면 사라지니, 그때는 다시 눌러 주세요.',
  denied: '알림 권한이 꺼져 있습니다. 휴대폰 설정에서 이 사이트의 알림을 허용한 뒤 다시 눌러 주세요.',
  unsupported: '이 브라우저에서는 알림을 쓸 수 없습니다. https 주소로 접속했는지 확인해 주세요.',
  error: '알림을 켜지 못했습니다. https 주소로 접속한 뒤 다시 눌러 주세요.',
};
