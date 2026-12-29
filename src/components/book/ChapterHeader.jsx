import React, { useEffect, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  GiSpellBook,
  GiRollingDices
} from 'react-icons/gi';
import appIcon from '../../assets/app-icon.png';
import SaveMenu from './SaveMenu';
import CloudMenu from './CloudMenu';
import { playBookCloseSound } from '../../utils/soundEffects';
import { chapterTheme as chapterThemeOf } from './chapterChrome';


export default function ChapterHeader({
  chapter,
  onExitToCover,
  backOverride = null,
  onOpenDice,
  onOpenCodex,
  onBackup,
  onRestore,
  extraLeft = null,
  extraRight = null
}) {
  const handleExit = () => {
    if (backOverride && typeof backOverride.onBack === 'function') {
      backOverride.onBack();
      return;
    }
    playBookCloseSound();
    onExitToCover();
  };

  const chapterTheme = chapterThemeOf(chapter?.id);
  const customTheme = backOverride?.theme || null;
  const theme = chapterTheme;
  const ChapterIcon = chapter?.icon;

  /* 2026-12-08：退出鈕原本寫「合上書本 · 返回封面」，翻書比喻讓新手得先猜懂才知道這顆是「回首頁」。
     改成直白的「首頁」後，長短兩版字數相同，手機也不再擠。 */
  const exitLabelLong = backOverride ? backOverride.label : '首頁';
  const exitLabelShort = backOverride ? (backOverride.shortLabel || '返回') : '首頁';

  /**
   * 把標頭**實際**高度寫進 `--chapter-header-h`（2026-11-02，P12）。
   *
   * 為什麼需要：跑團卡的分頁列要釘在標頭下面（`sticky top-[var(--chapter-header-h)]`），
   * 而標頭是 `min-h-[52px]`——**52 是下限，不是高度**。實測 55px，
   * 於是寫死 52 的分頁列上緣被標頭蓋掉 3px（標頭 z-40、分頁列 z-30），
   * 看起來像「那條邊框不見了」，而這種事只有在實機量才看得到。
   *
   * 用 ResizeObserver 而不是寫死一個常數：標頭在手機／桌面／有無副導覽時高度不同，
   * 常數只是把「猜錯」換一個地方發生。沒有 ResizeObserver 的環境（舊瀏覽器、SSR）
   * 就保留 fallback 52——那仍然是可用值，只是可能差幾 px。
   */
  const headerRef = useRef(null);
  const lastHeaderHeightRef = useRef(0);
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return undefined;
    let rafId = null;
    const publish = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0 && h !== lastHeaderHeightRef.current) {
        lastHeaderHeightRef.current = h;
        document.documentElement.style.setProperty('--chapter-header-h', `${h}px`);
      }
    };
    const schedule = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        publish();
      });
    };
    publish();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(schedule);
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <header
      ref={headerRef}
      className={`border-b ${customTheme ? '' : theme.headerBorder} ${customTheme ? 'backdrop-blur-md' : theme.headerBg} px-2.5 sm:px-4 xl:px-6 py-1.5 sm:py-2 flex items-center justify-between gap-2 sticky top-0 z-40 shadow-sm transition-colors duration-300 min-h-[52px]`}
      style={customTheme ? { backgroundColor: `${customTheme.headerBg}f2`, borderColor: customTheme.border } : {}}
    >
      {/* Left: Exit to Book Cover or Back to Parent Button */}
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
        <button
          onClick={handleExit}
          className={`group inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:px-3.5 sm:py-1.5 rounded ${customTheme ? 'text-white shadow-e1' : theme.exitBtn} text-t12 sm:text-t14 font-serif font-bold transition-colors duration-160 shrink-0 cursor-pointer whitespace-nowrap`}
          style={customTheme ? {
            backgroundColor: customTheme.accentDark,
            borderColor: customTheme.border
          } : {}}
          title={backOverride ? (backOverride.title || backOverride.label) : "回到首頁"}
        >
          <ArrowLeft className={`w-4 h-4 shrink-0 ${customTheme ? 'text-white/80' : theme.exitIcon} group-hover:-translate-x-0.5 transition-transform`} />
          <span className="flex items-center gap-1.5">
            {!backOverride && <GiSpellBook className={`hidden sm:block w-4 h-4 ${customTheme ? 'text-white/80' : theme.exitIcon}`} />}
            <span className="sm:hidden">{exitLabelShort}</span>
            <span className="hidden sm:inline">{exitLabelLong}</span>
          </span>
        </button>

        {/* Vertical Divider */}
        <div
          className={`hidden sm:block h-6 w-px shrink-0 ${customTheme ? '' : theme.divider}`}
          style={customTheme ? { backgroundColor: customTheme.border } : {}}
        />

        {/* Current Chapter Indicator */}
        <div className="flex items-center gap-2 min-w-0">
          {ChapterIcon ? (
            <span
              className={`hidden sm:flex p-1.5 rounded border items-center justify-center shrink-0 ${customTheme ? 'shadow-sm' : theme.iconWrapper}`}
              style={customTheme ? { backgroundColor: customTheme.subpanelBg, borderColor: customTheme.border, color: customTheme.accent } : {}}
            >
              <ChapterIcon className="w-5 h-5" />
            </span>
          ) : (
            <img
              src={appIcon}
              alt="FU Icon"
              className={`hidden sm:block w-7 h-7 rounded border ${theme.appIconBorder} object-contain bg-white p-0.5 shrink-0`}
            />
          )}
          <div className="flex flex-col justify-center min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span
                className={`font-serif font-black text-t14 sm:text-t16 xl:text-t20 tracking-wide leading-none whitespace-nowrap shrink-0 ${backOverride?.subTitle ? 'hidden sm:inline' : ''} ${customTheme ? '' : theme.titleText}`}
                style={customTheme ? { color: customTheme.textDark } : {}}
              >
                {chapter.title}
              </span>
              {backOverride?.subTitle && (
                <span
                  className={`hidden md:inline-block text-t12 font-sans font-bold px-2 py-0.5 rounded border truncate max-w-[170px] lg:max-w-[220px] ${customTheme ? '' : (theme.subTitleBadge || 'bg-white/80 border-[#d6c7ab] text-[#3c2415]')}`}
                  style={customTheme ? { backgroundColor: customTheme.cardBg, borderColor: customTheme.border, color: customTheme.textDark } : {}}
                  title={backOverride.subTitle}
                >
                  {backOverride.subTitle}
                </span>
              )}
            </div>
            {chapter.subtitle && !backOverride?.subTitle && (
              <span className={`text-t12 font-serif font-bold hidden xl:inline tracking-wider mt-0.5 truncate ${theme.subtitleText}`}>
                {chapter.subtitle}
              </span>
            )}
          </div>
        </div>

        {/* Extra Left Controls */}
        {extraLeft && (
          <div className="flex items-center ml-1 shrink-0">
            {extraLeft}
          </div>
        )}
      </div>

      {/* Right: Extra Right + Quick Tools */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 justify-end">
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {backOverride?.extraRight || extraRight}
        </div>

        {/* Vertical Divider if extraRight present */}
        {(backOverride?.extraRight || extraRight) && (
          <div
            className={`hidden sm:block h-5 w-px ${customTheme ? '' : theme.divider} my-auto mx-0.5`}
            style={customTheme ? { backgroundColor: customTheme.border } : {}}
          />
        )}

        {/* ── 右側動作群：三個層級，不是三個同級按鈕 ────────────────────
            2026-10-23（v5.1）：原本四顆按鈕（規則速查／擲骰器／還原全站／備份）
            外觀完全同級，使用者得逐字讀才知道哪顆會覆蓋資料。
            書中「Actions」一節的分法是三級：
              · 主要動作 → 實心、高對比（這裡是左側的「合上書本」，因為它是唯一的前進方向）
              · 次要動作 → 外框、低對比（規則速查、擲骰器、備份）
              · 第三級動作 → 像連結一樣，找得到但不礙眼（還原全站：破壞性，不該跟備份長一樣）
            「還原全站」在 ≥sm 顯示文字標籤；手機（<sm）只剩圖示，但它是 `<input type="file">`
            ——點下去只會開檔案選擇器，不選檔就取消，誤觸不會直接覆蓋資料。
            真正該防的那一步（選了哪個檔案）由檔案選擇器自己擋。 */}
        <button
          onClick={onOpenCodex}
          className={`inline-flex items-center gap-1.5 px-1.5 lg:px-2.5 py-1.5 rounded border text-t12 font-bold whitespace-nowrap transition-colors duration-160 cursor-pointer ${customTheme ? 'shadow-sm' : theme.toolBtn}`}
          style={customTheme ? { backgroundColor: customTheme.cardBg, borderColor: customTheme.border, color: customTheme.textDark } : {}}
          title="開啟規則索引"
        >
          <GiSpellBook className="w-4 h-4 shrink-0" style={customTheme ? { color: customTheme.accent } : {}} />
          <span className="hidden lg:inline">規則索引</span>
        </button>

        <button
          onClick={onOpenDice}
          className={`inline-flex items-center gap-1.5 px-1.5 lg:px-2.5 py-1.5 rounded border text-t12 font-bold whitespace-nowrap transition-colors duration-160 cursor-pointer ${customTheme ? 'shadow-sm' : theme.toolBtn}`}
          style={customTheme ? { backgroundColor: customTheme.cardBg, borderColor: customTheme.border, color: customTheme.textDark } : {}}
          title="開啟雙屬性擲骰器"
        >
          <GiRollingDices className="w-4 h-4 shrink-0" style={customTheme ? { color: customTheme.accent } : {}} />
          <span className="hidden lg:inline">擲骰器</span>
        </button>

        {/* 2026-12-09：備份與還原收進「存檔 ▾」。還原放在選單最底、分隔線之後、淡紅字，
            仍然比備份低一級；選了檔案之後 App 還會先列出「會被覆蓋什麼」再請玩家確認。 */}
        <CloudMenu
          hideLabelBelow="lg"
          buttonClassName={`inline-flex items-center gap-1.5 px-1.5 lg:px-2.5 py-1.5 rounded border text-t12 font-bold whitespace-nowrap transition-colors duration-160 cursor-pointer ${customTheme ? 'shadow-sm' : theme.toolBtn}`}
          buttonStyle={customTheme ? { backgroundColor: customTheme.cardBg, borderColor: customTheme.border, color: customTheme.textDark } : undefined}
          iconStyle={customTheme ? { color: customTheme.accent } : undefined}
        />

        <SaveMenu
          onRestore={onRestore}
          onBackupAll={onBackup}
          hideLabelBelow="lg"
          buttonClassName={`inline-flex items-center gap-1.5 px-1.5 lg:px-2.5 py-1.5 rounded border text-t12 font-bold whitespace-nowrap transition-colors duration-160 cursor-pointer ${customTheme ? 'shadow-sm' : theme.toolBtn}`}
          buttonStyle={customTheme ? { backgroundColor: customTheme.cardBg, borderColor: customTheme.border, color: customTheme.textDark } : undefined}
          iconStyle={customTheme ? { color: customTheme.accent } : undefined}
        />
      </div>
    </header>
  );
}
