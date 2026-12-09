import React from 'react';

/**
 * 紅墨印章（2026-12-09，使用者確認用字與效果）。
 *
 * 用在「這一刻值得記住」的地方：擲出大成功／大失敗、完成創角。
 * 外觀是書頁上的朱紅印：雙線框、襯線粗字、微斜，沒有陰影、沒有漸層（v5 紅線）。
 *
 * `animate`：剛發生的那一刻才「蓋下去」；之後重新打開畫面，印章直接在那裡，不重播。
 * `tone`：'seal'＝朱紅（大成功、完成創角）；'warn'＝深酒紅（大失敗）。
 */
const TONES = {
  seal: 'text-[#a63d40] border-[#a63d40]',
  warn: 'text-[#8c2d36] border-[#8c2d36]'
};

export default function InkStamp({
  text,
  tone = 'seal',
  animate = false,
  size = 'md',
  rotate = -8,
  testId,
  className = ''
}) {
  const sizeClass = size === 'sm'
    ? 'text-t12 px-1.5 py-0.5 border-2'
    : 'text-t20 px-3 py-1 border-2';
  return (
    <span
      data-testid={testId}
      role="img"
      aria-label={`印章：${text}`}
      className={`ink-stamp inline-block select-none rounded font-serif font-black tracking-widest leading-none bg-[#fffdf9]/70 outline outline-1 outline-offset-2 ${TONES[tone] || TONES.seal} ${sizeClass} ${animate ? 'animate-stamp' : ''} ${className}`}
      style={{ '--stamp-rotate': `${rotate}deg`, outlineColor: 'currentColor' }}
    >
      {text}
    </span>
  );
}
