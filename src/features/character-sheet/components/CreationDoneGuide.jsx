import React from 'react';
import { GiScrollUnfurled, GiCrossedSwords } from 'react-icons/gi';

/**
 * 完成創角後的「下一步」引導（第一階段 #17）。
 *
 * 為什麼：按下「完成創角」後畫面原地不動，只跳一則提示；新玩家不知道接下來要去哪。
 * 這裡只出現在「剛剛按下定稿」的那一次（由編輯器決定何時顯示），
 * 兩顆按鈕都是既有功能的入口，不新增任何行為。
 */
export default function CreationDoneGuide({ theme, onEnterPlayMode = null, onOpenPreview = null }) {
  const buttonClass = 'w-full px-2.5 py-1.5 rounded border text-t12 font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90';
  return (
    <div
      data-testid="creation-done-guide"
      className="rounded border p-2.5 space-y-2"
      style={{ borderColor: theme.accent, backgroundColor: theme.subpanelBg }}
    >
      <p className="text-t12 font-black" style={{ color: theme.textDark }}>創角完成！接下來可以：</p>
      {onEnterPlayMode && (
        <button
          type="button"
          data-testid="creation-done-play"
          onClick={onEnterPlayMode}
          className={buttonClass}
          style={{ backgroundColor: '#a63d40', borderColor: '#8c3235', color: '#fffdf9' }}
        >
          <GiCrossedSwords className="w-3.5 h-3.5 shrink-0" />
          開啟跑團面板
        </button>
      )}
      {onOpenPreview && (
        <button
          type="button"
          data-testid="creation-done-preview"
          onClick={onOpenPreview}
          className={buttonClass}
          style={{ backgroundColor: theme.cardBg, borderColor: theme.border, color: theme.textDark }}
        >
          <GiScrollUnfurled className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accent }} />
          卡片預覽與列印
        </button>
      )}
    </div>
  );
}
