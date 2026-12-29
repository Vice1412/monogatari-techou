import React, { useEffect, useRef, useState } from 'react';

/**
 * 下拉選單按鈕（2026-12-09）。
 *
 * 為什麼要有：備份按鈕散在四處、跑團頂部一排八顆同級按鈕，玩家得逐字讀才找得到。
 * 把同一類的動作收進一顆按鈕，畫面上只剩「類別」，細節點開才看。
 *
 * items 每一項：
 *   { key, label, desc?, onSelect?, disabled?, tone?: 'danger', testId?,
 *     file?: { accept, onChange } }   ← 有 file 時這一項是檔案選擇器（例如「從備份還原」）
 *   { divider: true, key }            ← 分隔線
 *
 * `badge`：按鈕文字旁的小字（例如聯機的「已同步」）；不傳時與原本完全相同。
 *
 * `defaultOpen` 只給 SSR 測試用（生產端不傳時行為不變）。
 */
export default function MenuButton({
  label,
  icon: Icon = null,
  items = [],
  testId,
  title,
  align = 'right',
  onOpenChange = null,
  buttonClassName = '',
  buttonStyle = undefined,
  iconStyle = undefined,
  hideLabelBelow = '',
  badge = '',
  hideCaret = false,
  defaultOpen = false
}) {
  const [open, setOpen] = useState(defaultOpen);
  const rootRef = useRef(null);

  const setOpenState = (next) => {
    setOpen(next);
    if (onOpenChange) onOpenChange(next);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpenState(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenState(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Tailwind 只認得原始碼裡完整出現的 class 字串，所以用對照表，不拼字串。
  const labelClass = { sm: 'hidden sm:inline', lg: 'hidden lg:inline' }[hideLabelBelow] || '';

  const itemBody = (item) => (
    <>
      <span className={`block text-t12 font-bold ${item.tone === 'danger' ? 'text-[#a63d40]' : 'text-[#2c221e]'}`}>
        {item.label}
      </span>
      {item.desc && (
        <span className="block text-t12 text-[#6b5a4b] leading-snug">{item.desc}</span>
      )}
    </>
  );
  const itemClass = (item) => `block w-full text-left px-3 py-2 rounded transition-colors ${
    item.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer hover:bg-[#f4ebd9]'
  }`;

  return (
    <div ref={rootRef} className="relative inline-block" data-testid={testId}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpenState(!open)}
        title={title}
        data-testid={testId ? `${testId}-toggle` : undefined}
        className={buttonClassName}
        style={buttonStyle}
      >
        {Icon && <Icon className="w-4 h-4" style={iconStyle} />}
        <span className={labelClass}>{label}</span>
        {badge && <span className="text-t10 font-normal opacity-80" data-testid={testId ? `${testId}-badge` : undefined}>{badge}</span>}
        {!hideCaret && <span aria-hidden="true" className="text-t10 leading-none">▾</span>}
      </button>

      {open && (
        <div
          role="menu"
          data-testid={testId ? `${testId}-menu` : undefined}
          className={`absolute z-50 mt-1 w-64 rounded border border-[#d6c7ab] bg-[#fffdf9] p-1 ${align === 'right' ? 'right-0' : 'left-0'}`}
        >
          {items.map((item) => {
            if (item.divider) {
              return <div key={item.key} role="separator" className="my-1 h-px bg-[#e8dcc4]" />;
            }
            if (item.file) {
              return (
                <label
                  key={item.key}
                  role="menuitem"
                  data-testid={item.testId}
                  className={itemClass(item)}
                >
                  <input
                    type="file"
                    accept={item.file.accept}
                    className="hidden"
                    disabled={item.disabled}
                    aria-label={item.label}
                    onChange={(e) => {
                      setOpenState(false);
                      item.file.onChange(e);
                    }}
                  />
                  {itemBody(item)}
                </label>
              );
            }
            return (
              <button
                key={item.key}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                data-testid={item.testId}
                onClick={() => {
                  setOpenState(false);
                  if (item.onSelect) item.onSelect();
                }}
                className={itemClass(item)}
              >
                {itemBody(item)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
