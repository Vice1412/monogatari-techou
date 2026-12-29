import React, { useState, useRef, useEffect } from 'react';

/**
 * 主題色選擇器（共用於角色編輯器／跑團畫面與 NPC 工坊頂部）。
 *
 * 2026-12-29 改版（方案 1）：原本寬螢幕平鋪 6 顆無文字色球、窄螢幕只剩一顆色點，
 * 新手不知道那是換顏色用的。現在統一收成「色點 ＋ 主題色」單顆按鈕，
 * 點開下拉清單顯示色名與選中標記，既直觀又替標頭省空間。
 */
export default function ThemeColorPicker({
  themes = [],
  selectedId,
  onSelect,
  borderColor = '#d6c7ab',
  defaultOpen = false
}) {
  const [open, setOpen] = useState(defaultOpen);
  const rootRef = useRef(null);
  const current = themes.find((t) => t.id === selectedId) || themes[0];

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!current) return null;

  return (
    <div ref={rootRef} className="relative shrink-0" data-testid="theme-color-picker">
      <button
        type="button"
        aria-label={`主題色（目前：${current.name}）`}
        aria-expanded={open}
        aria-haspopup="menu"
        title={`主題色：${current.name}`}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded border bg-white/90 px-2 py-1.5 text-t12 font-bold text-[#2c221e] cursor-pointer transition-colors hover:bg-[#f4ebd9] whitespace-nowrap"
        style={{ borderColor }}
      >
        <span
          aria-hidden="true"
          className="w-3.5 h-3.5 rounded-full shrink-0 block"
          style={{ backgroundColor: current.accent }}
        />
        <span className="hidden sm:inline">主題色</span>
        <span aria-hidden="true" className="text-t12 leading-none opacity-70">▾</span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-1.5 w-36 rounded border border-[#d6c7ab] bg-[#fffdf9] p-1 z-50 space-y-0.5"
        >
          {themes.map((t) => {
            const isSelected = t.id === selectedId;
            return (
              <button
                key={t.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  onSelect?.(t.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left text-t12 cursor-pointer transition-colors ${
                  isSelected ? 'bg-[#f4ebd9] font-bold text-[#2c221e]' : 'text-[#3c2415] hover:bg-[#f9f5eb]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-3.5 h-3.5 rounded-full shrink-0 flex items-center justify-center"
                  style={{ backgroundColor: t.accent }}
                >
                  {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white block" />}
                </span>
                <span className="truncate">{t.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
