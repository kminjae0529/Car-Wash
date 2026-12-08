export type CarMoodLevel = 'clean' | 'mild' | 'dirty';

export interface CarMoodReaction {
  level: CarMoodLevel;
  idleEmoji: string;
  hoverEmoji: string;
  hoverCaption: string;
  particles: readonly string[];
  badgeTextClass: string;
}

export function getCarMoodReaction(dirtScore: number): CarMoodReaction {
  if (dirtScore <= 0) {
    return {
      level: 'clean',
      idleEmoji: '😊',
      hoverEmoji: '🥰',
      hoverCaption: '반짝반짝 기분 좋아요!',
      particles: ['🌸', '🌼', '✨', '🌷'],
      badgeTextClass: 'text-emerald-300',
    };
  }
  if (dirtScore <= 45) {
    return {
      level: 'mild',
      idleEmoji: '🙂',
      hoverEmoji: '😅',
      hoverCaption: '먼지가 조금 쌓였어요',
      particles: ['💨', '💧', '✨'],
      badgeTextClass: 'text-amber-300',
    };
  }
  return {
    level: 'dirty',
    idleEmoji: '😣',
    hoverEmoji: '😭',
    hoverCaption: '세차해 주세요!',
    particles: ['🫧', '💦', '💨'],
    badgeTextClass: 'text-rose-300',
  };
}
