'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

const INSTALL_COMMAND = './macos/build.sh --open';

/** Copy button that leaves the text selectable where the clipboard is not available (plain http) */
export function CopyBlock({
  text,
  label,
  testId,
}: {
  text: string;
  label: string;
  testId?: string;
}) {
  const [result, setResult] = useState<'idle' | 'copied' | 'failed'>('idle');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setResult('copied');
    } catch {
      setResult('failed');
    }
  };
  return (
    <div className="space-y-2">
      <button
        type="button"
        data-testid={testId}
        onClick={() => void copy()}
        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-sm font-bold text-white hover:bg-sky-800"
      >
        {result === 'copied' ? (
          <Check className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Copy className="h-4 w-4" aria-hidden="true" />
        )}
        {result === 'copied' ? '복사했습니다' : label}
      </button>
      {result === 'failed' ? (
        <>
          <p role="status" className="text-xs font-semibold">
            자동 복사가 막혀 있습니다. 아래 글을 눌러 전체 선택한 뒤 복사해 주세요.
          </p>
          <textarea
            readOnly
            aria-label={label}
            value={text}
            onFocus={(event) => event.currentTarget.select()}
            className="h-24 w-full rounded-lg border border-slate-300 bg-white p-2 font-mono text-xs text-slate-900"
          />
        </>
      ) : null}
    </div>
  );
}

export function MacBarSteps() {
  return (
    <div className="space-y-2">
      <ol className="list-decimal space-y-1 pl-5 text-sm leading-relaxed">
        <li>맥의 터미널에서 프로젝트 폴더로 이동합니다.</li>
        <li>
          아래 명령을 실행하면 상단바의 빈 공간에 차가 나타납니다. 다음부터는 맥을 켤 때
          자동으로 실행됩니다(macOS 13 이상).
        </li>
      </ol>
      <code className="block rounded-lg bg-slate-900 px-3 py-2 font-mono text-xs text-white">
        {INSTALL_COMMAND}
      </code>
      <CopyBlock text={INSTALL_COMMAND} label="명령 복사" />
    </div>
  );
}

export function IosWidgetSteps({ script }: { script: string }) {
  return (
    <div className="space-y-2">
      <ol className="list-decimal space-y-1 pl-5 text-sm leading-relaxed">
        <li>
          App Store에서 무료 앱{' '}
          <a
            href="https://apps.apple.com/app/scriptable/id1405459188"
            target="_blank"
            rel="noreferrer"
            className="font-bold underline"
          >
            Scriptable
          </a>
          을 설치합니다.
        </li>
        <li>아래 버튼으로 코드를 복사해 Scriptable의 새 스크립트에 붙여넣습니다.</li>
        <li>
          잠금화면을 길게 눌러 <strong>사용자화 → 위젯 추가 → Scriptable</strong>에서 가로로 긴
          위젯을 고르고, 위젯을 눌러 방금 만든 스크립트를 선택합니다.
        </li>
      </ol>
      <CopyBlock text={script} label="잠금화면 위젯 코드 복사" testId="copy-ios-widget-btn" />
      <p className="text-xs leading-relaxed">
        iPhone 잠금화면 위젯은 시스템이 한 가지 색으로 그려 차의 색은 보이지 않습니다. 차를 바꾸면
        코드를 다시 복사해 붙여넣어 주세요.
      </p>
    </div>
  );
}
