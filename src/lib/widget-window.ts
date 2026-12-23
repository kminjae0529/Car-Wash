interface DocumentPictureInPictureApi {
  requestWindow: (options?: {
    width?: number;
    height?: number;
  }) => Promise<Window>;
}

/** Opens a page in a small window that stays on top; a plain popup where that is not supported */
export async function openWidgetWindow(
  url: string,
  size: { width: number; height: number },
): Promise<void> {
  const pip = (
    window as Window & { documentPictureInPicture?: DocumentPictureInPictureApi }
  ).documentPictureInPicture;
  if (pip) {
    try {
      const target = await pip.requestWindow(size);
      target.document.body.style.margin = '0';
      target.document.body.style.background = '#020617';
      const frame = target.document.createElement('iframe');
      frame.src = url;
      frame.style.cssText = 'width:100%;height:100vh;border:0;display:block';
      target.document.body.appendChild(frame);
      return;
    } catch {
      // Not allowed here: use a popup window
    }
  }
  window.open(
    url,
    'CarWashScreenWidget',
    `width=${size.width},height=${size.height},menubar=no,toolbar=no,location=no,status=no,resizable=yes`,
  );
}

export function openTuningWidget(): Promise<void> {
  return openWidgetWindow('/widget?mode=tuning', { width: 400, height: 560 });
}
