import React, { useState, useRef, useEffect } from 'react';

/**
 * 精簡主題色選擇器（共用於角色卡與 NPC 工坊頂部導覽列）。
 * - 寬螢幕（xl+）：直接平鋪 6 顆精簡小圓點，單行緊湊不撐寬標頭。
 * - 窄螢幕／手機（<xl）：收合成 1 顆顯示目前主題色的圓點按鈕，點擊展開 6 色清單，
 *   徹底避免 6 顆圓點與左側標題／返回鈕在 390px 畫面互相壓疊。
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
      {/* 窄螢幕（<xl）：單一圓球觸發鈕，點擊展開下拉色盤 */}
      <button
        type="button"
        aria-label={`切換主題色（目前：${current.name}）`}
        aria-expanded={open}
        aria-haspopup="menu"
        title={`主題色：${current.name}`}
        onClick={() => setOpen((v) => !v)}
        className="xl:hidden w-7 h-7 rounded border bg-white/90 flex items-center justify-center cursor-pointer transition-colors hover:bg-[#f4ebd9]"
        style={{ borderColor }}
      >
        <span
          className="w-4 h-4 rounded-full block shadow-e1"
          style={{ backgroundColor: current.accent }}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="xl:hidden absolute right-0 mt-1.5 w-36 rounded bg-[#fffdf9] shadow-e3 p-1.5 z-50 space-y-0.5"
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

      {/* 寬螢幕（xl+）：平鋪 6 顆緊湊圓點 */}
      <div
        className="hidden xl:flex items-center gap-1 px-1.5 py-1 rounded bg-white/80 border transition-colors"
        style={{ borderColor }}
      >
        {themes.map((t) => {
          const isSelected = t.id === selectedId;
          return (
            <button
              key={t.id}
              type="button"
              aria-label={`切換主題色：${t.name}`}
              title={`主題色：${t.name}`}
              onClick={() => onSelect?.(t.id)}
              className={`w-4 h-4 rounded-full transition-all relative flex items-center justify-center cursor-pointer ${
                isSelected ? 'shadow-e1 ring-2 ring-offset-1' : 'opacity-70 hover:opacity-100'
              }`}
              style={{
                backgroundColor: t.accent,
                '--tw-ring-color': t.accent
              }}
            >
              {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white block" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
