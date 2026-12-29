import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * 下拉選單按鈕（2026-12-09；2026-12-29 改用 Portal + fixed 定位）。
 *
 * 為什麼改用 Portal：
 *   角色名冊卡片外層有 `overflow-hidden`（用來裁切圓角與立繪），原本用 `absolute`
 *   畫在卡片內會被直接切掉看不到。改掛到 `document.body` 並依按鈕位置智慧決定
 *   向上或向下展開，徹底根治所有被父容器裁切的問題。
 *   SSR 環境（無 document）自動退回內聯渲染，不影響既有無瀏覽器測試。
 *
 * items 每一項：
 *   { key, label, desc?, onSelect?, disabled?, tone?: 'danger', testId?,
 *     file?: { accept, onChange } }   ← 有 file 時這一項是檔案選擇器（例如「從備份還原」）
 *   { divider: true, key }            ← 分隔線
 *
 * `defaultOpen` 只給 SSR 測試用（生產端不傳時行為不變）。
 */
const MENU_WIDTH = 256; // 對應 w-64
const MENU_MARGIN = 8;

export const computeMenuPosition = ({ rect, menuHeight = 220, viewportWidth = 1280, viewportHeight = 800, align = 'right' }) => {
  const spaceBelow = viewportHeight - rect.bottom - MENU_MARGIN;
  const spaceAbove = rect.top - MENU_MARGIN;
  const openUp = spaceBelow < menuHeight && spaceAbove > spaceBelow;

  let left = align === 'right' ? rect.right - MENU_WIDTH : rect.left;
  left = Math.max(MENU_MARGIN, Math.min(left, viewportWidth - MENU_WIDTH - MENU_MARGIN));

  const style = {
    position: 'fixed',
    width: `${Math.min(MENU_WIDTH, viewportWidth - MENU_MARGIN * 2)}px`,
    left: `${Math.round(left)}px`,
    zIndex: 80,
  };
  if (openUp) {
    style.bottom = `${Math.round(viewportHeight - rect.top + 4)}px`;
  } else {
    style.top = `${Math.round(rect.bottom + 4)}px`;
  }
  return { style, openUp };
};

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
  const [posStyle, setPosStyle] = useState(null);
  const rootRef = useRef(null);
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  const setOpenState = (next) => {
    setOpen(next);
    if (onOpenChange) onOpenChange(next);
  };

  const updatePosition = () => {
    if (!btnRef.current || typeof window === 'undefined') return;
    const rect = btnRef.current.getBoundingClientRect();
    const menuHeight = menuRef.current ? menuRef.current.offsetHeight : Math.min(items.length * 42 + 12, 320);
    const { style } = computeMenuPosition({
      rect,
      menuHeight,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      align,
    });
    setPosStyle(style);
  };

  useLayoutEffect(() => {
    if (!open || typeof window === 'undefined') return undefined;
    updatePosition();
    const raf = window.requestAnimationFrame(updatePosition);
    return () => window.cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, items.length, align]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (rootRef.current?.contains(e.target)) return;
      if (menuRef.current?.contains(e.target)) return;
      setOpenState(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenState(false);
    };
    const onViewportChange = () => updatePosition();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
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

  const usePortal = typeof document !== 'undefined' && document.body;

  const menuElement = open ? (
    <div
      ref={menuRef}
      role="menu"
      data-testid={testId ? `${testId}-menu` : undefined}
      style={usePortal ? (posStyle || { position: 'fixed', top: '-9999px', left: '-9999px', width: `${MENU_WIDTH}px`, zIndex: 80 }) : undefined}
      className={`${usePortal ? 'shadow-e3' : `absolute z-50 mt-1 w-64 ${align === 'right' ? 'right-0' : 'left-0'}`} rounded border border-[#d6c7ab] bg-[#fffdf9] p-1`}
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
  ) : null;

  return (
    <div ref={rootRef} className="relative inline-block" data-testid={testId}>
      <button
        ref={btnRef}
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

      {menuElement && (usePortal ? createPortal(menuElement, document.body) : menuElement)}
    </div>
  );
}
