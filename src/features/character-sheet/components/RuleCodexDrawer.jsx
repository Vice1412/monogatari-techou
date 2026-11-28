import React, { useState, useEffect, useRef, useMemo } from 'react';
import ReactDOM from 'react-dom';
import {
  GiSpellBook,
  GiSparkles,
  GiCauldron,
  GiGearHammer,
  GiPawPrint,
  GiScrollQuill,
  GiCoins,
  GiShield,
  GiBroadsword
} from 'react-icons/gi';
import { X, Search } from 'lucide-react';
import {
  GiMusicalNotes,
  GiSonicShoes,
  GiQuillInk,
  GiFlowerPot,
  GiCookingPot,
  GiStoneSphere,
  GiBrain,
  GiWolfHead,
  GiSteeringWheel,
  GiCrystalShine,
  GiCardPlay
} from 'react-icons/gi';
import { RULE_CODEX, findCodexRule } from '../data/ruleCodexData';
import { buildCodexIndex, searchCodex } from '../utils/codexSearch';
import { groupCodexTableRows } from '../utils/codexTableLayout';
import { renderTextWithAffinities } from '../../../components/ui/FUIcon';

/**
 * 分頁所屬的原書 —— 直接由 `RULE_CODEX[id].page` 推導
 * （例：「高度奇幻手冊 138~139 頁」→「高度奇幻手冊」），不另外維護對照表，免得新增條目時漏改。
 */
const bookOfCodex = (id) => String(RULE_CODEX[id]?.page || '').split(/\s+/)[0];

/**
 * 依表格欄數決定最小寬度：桌面自然撐滿不捲動，窄視窗啟用外層橫向滑動，避免把多欄壓成 30px 豆芽菜。
 */
const codexTableMinWidth = (colCount) => {
  if (colCount >= 5) return 'min-w-[680px]';
  if (colCount === 4) return 'min-w-[480px]';
  return '';
};

const STAGE_BADGE_HEADERS = new Set(['生長命刻', '解鎖']);

/**
 * 依欄位角色決定通用表格儲存格樣式：
 * - 長說明欄（最後一欄，或 6 欄附魔魔石表的第 3~5 欄）保持舒適行高自然換行，並吃下剩餘寬度；
 * - 短公式／數值／專有名詞欄（如 `(DEX + INS) +1`、`直到你下個回合開始`、`SL 1`）不拆行；
 * - 分組合併的首欄（如魔法種子、元素源泉）右側加上細分隔線，明確標出「左名右效」的從屬結構。
 */
const codexTableCellClass = (columns, ci, cellText, { isGroupedHead = false } = {}) => {
  const colCount = columns.length;
  const text = String(cellText ?? '').trim();
  const isSixColProse = colCount >= 6 && ci >= 3;
  const isLastCol = ci === colCount - 1;

  if (isLastCol || isSixColProse) {
    if (isSixColProse && text === '無') {
      return 'p-2 sm:p-2.5 text-[#7c6a58] align-top whitespace-nowrap w-[14%]';
    }
    const widthHint = isSixColProse ? 'w-[26%] min-w-[11rem]' : 'w-full min-w-[9rem] sm:min-w-[13rem]';
    return `p-2 sm:p-2.5 text-[#6b5a4b] leading-relaxed align-top ${widthHint}`;
  }

  if (ci === 0) {
    const groupDivider = isGroupedHead ? ' border-r border-[#e8dcc4]' : '';
    // 首欄若帶長括號附註（> 9 字，如「盾牌模組（僅限外骨骼與機甲框架）」），限制最大寬度讓括號自然換行，不吞掉整張表
    if (text.length > 9) {
      return `p-2 sm:p-2.5 font-bold text-[#2c221e] align-top min-w-[7rem] sm:min-w-[7.5rem] max-w-[11rem] leading-snug${groupDivider}`;
    }
    return `p-2 sm:p-2.5 font-bold text-[#2c221e] whitespace-nowrap align-top${groupDivider}`;
  }

  if (STAGE_BADGE_HEADERS.has(columns[ci])) {
    return 'p-2 sm:p-2.5 align-top whitespace-nowrap text-center w-16 sm:w-24';
  }

  // 中間欄：短屬性／公式／倍率／持續時間（≤ 16 字，涵蓋 `(DEX + INS) +1` 等完整公式）一律同色單行呈現
  if (text.length <= 16) {
    return 'p-2 sm:p-2.5 text-[#3c2415] font-medium whitespace-nowrap align-top';
  }
  return 'p-2 sm:p-2.5 text-[#6b5a4b] leading-snug align-top min-w-[8rem] sm:min-w-[9rem] max-w-[14rem]';
};

/**
 * 表格標籤儲存格渲染：
 * - 「生長命刻／解鎖」階段欄位以緊湊數字徽章呈現，方便一眼對照 0–1 / 2–3 或 SL 階段；
 * - 若字串尾端帶全形括號附註（如「秘法（僅武器）」「禁忌帝王（需英雄技能）」
 *   「盾牌模組（僅限外骨骼與機甲框架）」），將括號附註獨立為次行小字，避免斷成「（僅武／器）」。
 */
const renderCodexCellContent = (columns, ci, cell) => {
  if (STAGE_BADGE_HEADERS.has(columns[ci]) && typeof cell === 'string') {
    return (
      <span className="inline-block min-w-[2.5rem] text-center px-1.5 py-0.5 rounded bg-[#fffdf9] border border-[#d6c7ab] text-t12 font-bold text-[#3c2415] tabular-nums">
        {cell}
      </span>
    );
  }
  const isProseCol = ci === columns.length - 1 || (columns.length >= 6 && ci >= 3);
  if (!isProseCol && typeof cell === 'string') {
    const m = cell.match(/^([^（]+)(（[^）]+）)$/);
    // 排除祈喚表的「風之源泉（風）」這類單字屬性標註（那裡需要走 renderTextWithAffinities 畫屬性圖示）
    if (m && m[2].length >= 5) {
      return (
        <>
          <span className="block whitespace-nowrap">{renderTextWithAffinities(m[1])}</span>
          <span className="block text-t11 font-normal text-[#6b5a4b] leading-snug">{renderTextWithAffinities(m[2])}</span>
        </>
      );
    }
  }
  return renderTextWithAffinities(cell);
};

export default function RuleCodexDrawer({
  isOpen: propIsOpen,
  onClose: propOnClose,
  initialRuleId = null
}) {
  const [mounted, setMounted] = useState(false);
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const [activeRuleId, setActiveRuleId] = useState('arcana');
  const [searchTerm, setSearchTerm] = useState('');
  // 目錄搜尋（跨 18 節）。與 `searchTerm` 是兩件事：`searchTerm` 篩的是**區塊內的清單**
  // （阿爾卡納目錄、咒語），`query` 篩的是**目錄本身**。
  const [query, setQuery] = useState('');
  const contentScrollRef = useRef(null);
  const activeTabRef = useRef(null);

  // 索引只建一次：18 節、約 3 萬字。
  // 注意：這兩個 `useMemo` **必須在所有 early return 之前**——放在
  // `if (!internalIsOpen) return null;` 之後的話，關著的時候不會執行、開的時候才執行，
  // React 會判定「hook 數量變了」並整個畫面掛掉（`Rendered more hooks than during the previous render`）。
  // 這個錯 build 不會報、單元測試也不會報，只有真的把抽屜打開才看得到。
  const codexIndex = useMemo(() => buildCodexIndex(RULE_CODEX), []);
  const searchResults = useMemo(() => searchCodex(codexIndex, query), [codexIndex, query]);

  useEffect(() => {
    setMounted(true);
  }, []);

  // 當切換標籤頁或開啟速查時，確保滾動容器回到最頂端
  useEffect(() => {
    if (contentScrollRef.current) {
      contentScrollRef.current.scrollTop = 0;
    }
  }, [activeRuleId, internalIsOpen]);

  // 由技能關鍵詞深連結開啟時（例：點技能裡的「魔法種子」跳到花園），把當前分頁捲進視野——
  // 窄視窗的分頁列仍是橫向滑動的，不捲的話使用者看不到自己被切到哪一頁。
  useEffect(() => {
    if (!internalIsOpen) return;
    activeTabRef.current?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' });
  }, [internalIsOpen, activeRuleId]);

  // 分頁列在窄視窗仍需橫向捲動時，讓滑鼠滾輪直接左右滑（原本只能去拖那條細捲軸）。
  const handleTabStripWheel = (e) => {
    const el = e.currentTarget;
    if (el.scrollWidth <= el.clientWidth) return;
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    el.scrollLeft += e.deltaY;
  };

  // 支援全域事件 fu:open-rule-codex
  useEffect(() => {
    const handleGlobalOpen = (e) => {
      const { ruleId, keyword } = e.detail || {};
      if (ruleId && RULE_CODEX[ruleId]) {
        setActiveRuleId(ruleId);
      } else if (keyword) {
        const found = findCodexRule(keyword);
        if (found) {
          setActiveRuleId(found.id);
        }
      }
      setInternalIsOpen(true);
      // 深連結進來時把目錄搜尋清掉：帶著上一次的字串進來，目錄會只剩幾列，
      // 而使用者要看的正是他點進來的那一節。
      setQuery('');
    };

    window.addEventListener('fu:open-rule-codex', handleGlobalOpen);
    return () => window.removeEventListener('fu:open-rule-codex', handleGlobalOpen);
  }, []);

  // 監聽 prop 變化
  useEffect(() => {
    if (propIsOpen !== undefined) {
      setInternalIsOpen(propIsOpen);
    }
  }, [propIsOpen]);

  useEffect(() => {
    if (initialRuleId && RULE_CODEX[initialRuleId]) {
      setActiveRuleId(initialRuleId);
    }
  }, [initialRuleId]);

  // ESC 鍵關閉與鎖定背景滾動
  useEffect(() => {
    if (!internalIsOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      document.body.style.overflow = originalOverflow;
    };
  }, [internalIsOpen]);

  const handleClose = () => {
    setInternalIsOpen(false);
    setSearchTerm('');
    setQuery('');
    if (propOnClose) propOnClose();
  };

  if (!internalIsOpen || !mounted || typeof document === 'undefined') return null;

  const currentRule = RULE_CODEX[activeRuleId] || RULE_CODEX.arcana;

  // 分頁順序＝原書的章節順序（核心 → 高度 → 自然 → 科技 → 特典）。
  const navItems = [
    { id: 'arcana', label: '阿爾卡納', icon: GiSparkles },
    { id: 'rituals', label: '儀式', icon: GiScrollQuill },
    { id: 'gadgets', label: '小工具', icon: GiCauldron },
    { id: 'projects', label: '造物專案', icon: GiGearHammer },
    { id: 'companion', label: '忠實夥伴', icon: GiPawPrint },
    { id: 'spellbooks', label: '核心法術書', icon: GiSpellBook },
    { id: 'chanter', label: '樂句與音調', icon: GiMusicalNotes },
    { id: 'dancer', label: '舞步', icon: GiSonicShoes },
    { id: 'symbolist', label: '徽記', icon: GiQuillInk },
    { id: 'floralist', label: '花園與魔法種子', icon: GiFlowerPot },
    { id: 'gourmet', label: '食材與美食', icon: GiCookingPot },
    { id: 'invoker', label: '元素源泉', icon: GiStoneSphere },
    { id: 'esper', label: '天賦', icon: GiBrain },
    { id: 'mutant', label: '混合形態', icon: GiWolfHead },
    { id: 'pilot', label: '個人載具', icon: GiSteeringWheel },
    { id: 'technospheres', label: '魔晶石', icon: GiCrystalShine },
    { id: 'aceOfCards', label: '牌組與組合', icon: GiCardPlay },
    // 公測修訂（§BF）：變體秘儀師的阿爾卡納規則與核心版並存，不互相覆寫。
    { id: 'arcanaVariant', label: '阿爾卡納（變體）', icon: GiSparkles }
  ];

  // 目錄依原書分組。分組**不另外維護對照表**——`bookOfCodex` 已經從 `page` 推導，
  // 測試也在守「變體條目掛在公測修訂下」，所以這裡只是把同一份推導排成樹。
  const navGroups = navItems.reduce((groups, item) => {
    const book = bookOfCodex(item.id);
    const last = groups[groups.length - 1];
    if (last && last.book === book) last.items.push(item);
    else groups.push({ book, items: [item] });
    return groups;
  }, []);

  // 點搜尋結果：切到那一節，並把同一個字串交給區塊內的篩選（阿爾卡納目錄／咒語會自動收窄）。
  const openSearchHit = (hit) => {
    const term = query.trim();
    setActiveRuleId(hit.id);
    setSearchTerm(term);
    setQuery('');
  };

  const modalContent = (
    <div className="fixed inset-0 z-[10001] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      {/* 點擊遮罩背景 */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm animate-fade-in"
        onClick={handleClose}
      />

      {/* 居中焦點典籍卡片 */}
      <div
        className="relative w-full max-w-5xl bg-[#fffdf9] border-2 border-[#d6c7ab] rounded shadow-e3 overflow-hidden my-auto flex flex-col max-h-[88vh] text-[#2c221e] animate-modal-pop z-10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 頂部裝飾條 */}
        <div className="h-1.5 w-full bg-[#a63d40] shrink-0" />

        {/* 典籍標題 Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#3c2415] text-[#f7f3e8] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <GiSpellBook className="text-2xl text-[#f7f3e8] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-black tracking-wide flex items-center flex-wrap gap-x-2 gap-y-1">
                <span className="whitespace-nowrap">規則索引</span>
                <span className="text-t12 font-normal text-[#e8dcc4] font-mono bg-[#2c221e]/60 px-2 py-0.5 rounded border border-[#7c6a58]/40 whitespace-nowrap">
                  {currentRule.page}
                </span>
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            data-testid="codex-close"
            className="p-1.5 rounded text-[#e8dcc4] hover:text-[#f7f3e8] hover:bg-[#f7f3e8]/10 transition-colors shrink-0"
            title="關閉索引 (ESC)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 搜尋列：跨 18 節，命中時回報「命中在哪一層」。
            這裡只篩目錄，不直接改內容——內容要等使用者點進那一節才換。 */}
        <div className="shrink-0 flex items-center gap-3 px-3 py-2 bg-[#f7f3e8] border-b border-[#e8dcc4]">
          <div className="relative w-full sm:w-64">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchResults.length > 0) openSearchHit(searchResults[0]);
              }}
              placeholder={`搜尋 ${navItems.length} 節規則…`}
              aria-label="搜尋規則索引"
              data-testid="codex-search"
              className="w-full px-2.5 py-1 pr-7 text-t12 rounded border border-[#d6c7ab] bg-white text-[#3c2415] focus:outline-none focus:ring-1 focus:ring-[#3c2415]"
            />
            <Search className="w-3.5 h-3.5 text-[#7c6a58] absolute right-2 top-2 pointer-events-none" />
          </div>
          <span className="text-t12 text-[#6b5a4b] whitespace-nowrap" data-testid="codex-search-status">
            {query.trim()
              ? `命中 ${searchResults.length} 節`
              : `${navItems.length} 節 · ${navGroups.length} 本原書`}
          </span>
        </div>

        {/* 目錄 ＋ 內容
            sm 以上：左欄目錄（分原書組），右欄內容——切換仍是 1 次點擊。
            手機：目錄退回單列橫向滑動（組頭隱藏），維持原本的操作。 */}
        <div className="flex-1 flex min-h-0 flex-col sm:flex-row">
          <nav
            className="shrink-0 flex flex-row sm:flex-col overflow-x-auto sm:overflow-y-auto sm:w-52 bg-[#f7f3e8] border-b sm:border-b-0 sm:border-r border-[#e8dcc4]"
            onWheel={handleTabStripWheel}
            data-testid="codex-nav"
          >
            {query.trim() ? (
              searchResults.length > 0 ? (
                searchResults.map((hit) => (
                  <button
                    key={hit.id}
                    type="button"
                    onClick={() => openSearchHit(hit)}
                    data-testid={`codex-hit-${hit.id}`}
                    className="shrink-0 sm:w-full min-w-[220px] sm:min-w-0 text-left px-3 py-2 border-b border-[#e8dcc4] last:border-b-0 hover:bg-[#f4ebd9] transition-colors space-y-0.5"
                  >
                    <span className="block text-t12 font-bold text-[#2c221e] leading-snug">
                      {hit.title}
                    </span>
                    <span className="block text-t11 text-[#6b5a4b]">
                      {/* 「共 N 處」的「共」是必要的：只寫「標題 · 34 處」會被讀成
                          「標題裡有 34 個」，而 34 是**整節**命中的欄位數。 */}
                      {hit.label}{hit.count > 1 ? ` · 共 ${hit.count} 處` : ''}
                    </span>
                    {hit.snippet ? (
                      <span className="block text-t12 text-[#6b5a4b] truncate">
                        {hit.snippet}
                      </span>
                    ) : null}
                  </button>
                ))
              ) : (
                // 「查無」不是「空狀態」：要留在原地、保留搜尋框與已輸入的字，
                // 所以不走 `EmptyState`（那支服務的是「從零開始」）。
                <p className="px-3 py-4 text-t12 text-[#6b5a4b] sm:w-full" data-testid="codex-no-hit">
                  查無「{query.trim()}」。改試技能或名詞：阿爾卡納、徽記、MP、詛咒。
                </p>
              )
            ) : (
              navGroups.map((group) => (
                <React.Fragment key={group.book}>
                  <div
                    key={`group-${group.book}`}
                    data-testid="codex-group"
                    className="hidden sm:flex items-center justify-between gap-2 px-3 pt-2.5 pb-1 shrink-0"
                  >
                    <span className="text-t12 font-bold text-[#6b5a4b]">{group.book}</span>
                    <span className="text-t12 text-[#7c6a58]">{group.items.length}</span>
                  </div>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeRuleId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        ref={isActive ? activeTabRef : undefined}
                        title={RULE_CODEX[item.id]?.page}
                        aria-current={isActive ? 'true' : undefined}
                        data-testid={`codex-nav-${item.id}`}
                        onClick={() => {
                          setActiveRuleId(item.id);
                          setSearchTerm('');
                        }}
                        className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-t12 font-bold transition-colors whitespace-nowrap sm:w-full text-left ${ isActive ? 'bg-[#a63d40] text-[#fffdf9]' : 'text-[#3c2415] hover:bg-[#f4ebd9]' }`}
                      >
                        <Icon className="text-sm shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </React.Fragment>
              ))
            )}
          </nav>

          {/* 內容主滾動容器 */}
          <div ref={contentScrollRef} className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-6 text-[#2c221e] text-t14 sm:text-t16 leading-relaxed">
          {/* 當前概念頭銜 */}
          <div className="border-b border-[#e8dcc4] pb-3">
            <div className="flex items-center justify-between">
              <h1 className="text-t20 sm:text-t25 font-black text-[#2c221e]">
                {currentRule.title}
              </h1>
            </div>
            <p className="mt-2 text-[#3c2415] text-t14 leading-relaxed bg-[#fbf7ee] p-3 rounded border border-[#e8dcc4]">
              {currentRule.summary}
            </p>
          </div>

          {/* 條列規則 */}
          {currentRule.rules && currentRule.rules.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-bold text-[#3c2415] text-t16 sm:text-t20">核心運作規則：</h3>
              <ul className="list-disc list-outside space-y-1.5 text-t14 text-[#3c2415] pl-5">
                {currentRule.rules.map((r, rIdx) => (
                  <li key={rIdx} className="leading-relaxed">
                    <span>{renderTextWithAffinities(r)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 通用區塊渲染（擴充手冊的 11 個子系統） */}
          {currentRule.sections && (
            <div className="space-y-5">
              {currentRule.sections.map((sec, si) => (
                <div key={si} className="space-y-2">
                  <h3 className="font-bold text-[#3c2415] text-t16 sm:text-t20">
                    {sec.title}
                  </h3>

                  {sec.kind === 'rules' && (
                    <ul className="list-disc list-outside space-y-1.5 text-t14 text-[#3c2415] pl-5 leading-relaxed">
                      {sec.items.map((r, ri) => (
                        <li key={ri}>{renderTextWithAffinities(r)}</li>
                      ))}
                    </ul>
                  )}

                  {sec.kind === 'table' && (() => {
                    const { hasMultiRowGroups, groups } = groupCodexTableRows(sec.columns, sec.rows);
                    return (
                      <div className="overflow-x-auto rounded border border-[#d6c7ab] shadow-e1">
                        <table className={`w-full ${codexTableMinWidth(sec.columns.length)} text-left text-t12 sm:text-t14 bg-white`}>
                          <thead className={`bg-[#f4ebd9] text-[#3c2415] font-bold ${hasMultiRowGroups ? 'border-b-2 border-[#d6c7ab]' : 'border-b border-[#e8dcc4]'}`}>
                            <tr>
                              {sec.columns.map((c, ci) => (
                                <th
                                  key={ci}
                                  className={`p-2 sm:p-2.5 whitespace-nowrap ${STAGE_BADGE_HEADERS.has(c) ? 'text-center' : ''}`}
                                >
                                  {c}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          {hasMultiRowGroups ? (
                            groups.map((group, gi) => (
                              <tbody
                                key={gi}
                                data-testid="codex-row-group"
                                className={`${gi % 2 === 0 ? 'bg-white' : 'bg-[#fbf7ee]'} hover:bg-[#f4ebd9] transition-colors`}
                              >
                                {group.rows.map((row, subIdx) => {
                                  const rowBorder = gi > 0 && subIdx === 0
                                    ? 'border-t-2 border-[#d6c7ab]'
                                    : subIdx > 0
                                      ? 'border-t border-dashed border-[#e8dcc4]'
                                      : '';
                                  return (
                                    <tr key={subIdx} className={`align-top ${rowBorder}`}>
                                      {row.map((cell, ci) => {
                                        if (ci === 0 && subIdx > 0) return null;
                                        return (
                                          <td
                                            key={ci}
                                            rowSpan={ci === 0 && group.rows.length > 1 ? group.rows.length : undefined}
                                            className={codexTableCellClass(sec.columns, ci, cell, { isGroupedHead: true })}
                                          >
                                            {renderCodexCellContent(sec.columns, ci, cell)}
                                          </td>
                                        );
                                      })}
                                    </tr>
                                  );
                                })}
                              </tbody>
                            ))
                          ) : (
                            <tbody className="divide-y divide-[#e8dcc4]">
                              {sec.rows.map((row, ri) => (
                                <tr key={ri} className="hover:bg-[#f9f5eb] align-top">
                                  {row.map((cell, ci) => (
                                    <td
                                      key={ci}
                                      className={codexTableCellClass(sec.columns, ci, cell)}
                                    >
                                      {renderCodexCellContent(sec.columns, ci, cell)}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          )}
                        </table>
                      </div>
                    );
                  })()}

                  {sec.kind === 'cards' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-t14">
                      {sec.items.map((it, ii) => (
                        <div
                          key={ii}
                          className="p-3 rounded bg-white border border-[#e8dcc4] space-y-1"
                        >
                          <div className="flex items-center justify-between flex-wrap gap-x-2 gap-y-0.5 border-b border-[#e8dcc4] pb-1">
                            <strong className="text-[#2c221e]">{it.name}</strong>
                            {it.meta && (
                              <span className="text-t12 font-mono text-[#3c2415] font-bold whitespace-nowrap">
                                {it.meta}
                              </span>
                            )}
                          </div>
                          <p className="text-t14 text-[#6b5a4b] leading-relaxed">
                            {renderTextWithAffinities(it.body)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* 1. 阿爾卡納目錄展示
              核心版（9 個，無脈衝）與變體版（11 個，含脈衝）共用同一段渲染：
              判準是「這條有沒有 catalog」，不是「這條叫不叫 arcana」——
              否則每加一版阿爾卡納就要再複製一段 JSX。 */}
          {Array.isArray(currentRule.catalog) && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="font-bold text-[#3c2415] text-t16 sm:text-t20">
                  {currentRule.catalogTitle || '阿爾卡納目錄'}
                </h3>
                <div className="relative">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="搜尋阿爾卡納或領域..."
                    className="px-2.5 py-1 text-t12 rounded border border-[#d6c7ab] bg-white text-[#3c2415] pr-7 focus:outline-none focus:ring-1 focus:ring-[#3c2415]"
                  />
                  <Search className="w-3.5 h-3.5 text-[#7c6a58] absolute right-2 top-2 pointer-events-none" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {currentRule.catalog
                  .filter(a => !searchTerm || a.name.includes(searchTerm) || a.domains.includes(searchTerm))
                  .map((arcana) => (
                    <div
                      key={arcana.id}
                      className="p-3 rounded bg-white border border-[#e8dcc4] space-y-2"
                    >
                      <div className="flex items-center justify-between flex-wrap gap-x-2 gap-y-0.5 border-b border-[#e8dcc4] pb-1.5">
                        <span className="font-bold text-t16 text-[#2c221e]">
                          {arcana.name}
                        </span>
                        <span className="text-t14 font-mono text-[#6b5a4b]">{arcana.domains}</span>
                      </div>
                      <div className="space-y-1 text-t14">
                        <div>
                          <strong className="text-[#3c2415] font-bold">【連結】：</strong>
                          <span className="text-[#3c2415]">{renderTextWithAffinities(arcana.merge)}</span>
                        </div>
                        {arcana.pulse && (
                          <div>
                            <strong className="text-[#3c2415] font-bold">【脈衝】：</strong>
                            <span className="text-[#3c2415]">{renderTextWithAffinities(arcana.pulse)}</span>
                          </div>
                        )}
                        <div>
                          <strong className="text-[#8c2d36] font-bold">【解除】：</strong>
                          <span className="text-[#3c2415]">{renderTextWithAffinities(arcana.dismiss)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 2. 儀式展示 */}
          {activeRuleId === 'rituals' && (
            <div className="space-y-5">
              {/* 六大學派表格 */}
              <div className="space-y-2">
                <h3 className="font-bold text-[#3c2415] text-t16 sm:text-t20">
                  六大學派與施法檢定
                </h3>
                <div className="overflow-x-auto rounded border border-[#e8dcc4] shadow-e1">
                  <table className="w-full text-left text-t12 sm:text-t14 bg-white">
                    <thead className="bg-[#f4ebd9] text-[#3c2415] font-bold border-b border-[#e8dcc4]">
                      <tr>
                        <th className="p-2.5 w-20">學派</th>
                        <th className="p-2.5">施法檢定</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e8dcc4]">
                      {currentRule.disciplines.map((d, dIdx) => (
                        <tr key={dIdx} className="hover:bg-[#f9f5eb]">
                          <td className="p-2.5 font-bold text-[#2c221e] whitespace-nowrap">{d.name}</td>
                          <td className="p-2.5 font-mono font-bold text-[#3c2415] whitespace-nowrap">{d.formula}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 儀式五大禁忌 */}
              <div className="p-4 rounded bg-[#f9f5eb] border border-[#d6c7ab] space-y-2">
                <h3 className="font-bold text-[#3c2415] text-t16 sm:text-t20">
                  記住，儀式魔法永遠不能完成以下任何一項：
                </h3>
                <ul className="list-disc list-outside space-y-1.5 text-t14 text-[#3c2415] pl-5 leading-relaxed">
                  {currentRule.restrictions.map((r, rIdx) => (
                    <li key={rIdx}>{r}</li>
                  ))}
                </ul>
              </div>

              {/* 施法三步驟與計算表 */}
              <div className="space-y-3">
                <h3 className="font-bold text-[#3c2415] text-t16 sm:text-t20">
                  施法流程與費用計算
                </h3>
                <ol className="list-decimal list-outside space-y-1.5 text-t14 text-[#3c2415] pl-5 leading-relaxed">
                  {currentRule.steps.map((s, sIdx) => (
                    <li key={sIdx}>{s}</li>
                  ))}
                </ol>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
                  {/* 效力表 */}
                  <div className="overflow-x-auto rounded border border-[#e8dcc4] shadow-e1">
                    <table className="w-full text-left text-t12 sm:text-t14 bg-white">
                      <thead className="bg-[#f4ebd9] text-[#3c2415] font-bold border-b border-[#e8dcc4]">
                        <tr>
                          <th className="p-2.5 whitespace-nowrap text-center">效力</th>
                          <th className="p-2.5 whitespace-nowrap text-center">MP</th>
                          <th className="p-2.5 whitespace-nowrap text-center">DL</th>
                          <th className="p-2.5">例子</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e8dcc4]">
                        {currentRule.potencyTable.map((p, pIdx) => (
                          <tr key={pIdx} className="hover:bg-[#f9f5eb] align-top">
                            <td className="p-2.5 font-bold text-[#2c221e] text-center whitespace-nowrap">{p.tier}</td>
                            <td className="p-2.5 font-mono text-[#3c2415] font-bold text-center whitespace-nowrap">{p.mp}</td>
                            <td className="p-2.5 font-mono font-bold text-center whitespace-nowrap">{p.dl}</td>
                            <td className="p-2.5 text-[#6b5a4b] leading-relaxed">{p.example}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* 範圍表 */}
                  <div className="overflow-x-auto rounded border border-[#e8dcc4] shadow-e1">
                    <table className="w-full text-left text-t12 sm:text-t14 bg-white">
                      <thead className="bg-[#f4ebd9] text-[#3c2415] font-bold border-b border-[#e8dcc4]">
                        <tr>
                          <th className="p-2.5 whitespace-nowrap text-center">範圍</th>
                          <th className="p-2.5 whitespace-nowrap text-center">MP 倍率</th>
                          <th className="p-2.5">例子</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e8dcc4]">
                        {currentRule.areaTable.map((a, aIdx) => (
                          <tr key={aIdx} className="hover:bg-[#f9f5eb] align-top">
                            <td className="p-2.5 font-bold text-[#2c221e] text-center whitespace-nowrap">{a.area}</td>
                            <td className="p-2.5 font-mono text-[#3c2415] font-bold text-center whitespace-nowrap">{a.multiplier}</td>
                            <td className="p-2.5 text-[#6b5a4b] leading-relaxed">{a.example}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* 團隊檢定與減少成本 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-t14">
                <div className="p-3.5 rounded bg-white border border-[#e8dcc4] space-y-1.5">
                  <h4 className="font-bold text-[#3c2415] border-b border-[#e8dcc4] pb-1">
                    團隊檢定下的儀式魔法
                  </h4>
                  <p className="text-[#6b5a4b] leading-relaxed">
                    {currentRule.groupCheck}
                  </p>
                </div>
                <div className="p-3.5 rounded bg-white border border-[#e8dcc4] space-y-1.5">
                  <h4 className="font-bold text-[#3c2415] border-b border-[#e8dcc4] pb-1">
                    減少儀式的成本
                  </h4>
                  <ul className="list-disc list-outside space-y-1 text-[#6b5a4b] leading-relaxed pl-5">
                    {currentRule.costReduction.map((c, cIdx) => (
                      <li key={cIdx}>{c}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* 衝突期間的儀式 */}
              <div className="p-4 rounded bg-white border border-[#e8dcc4] space-y-3">
                <div className="border-b border-[#e8dcc4] pb-2 space-y-1">
                  <h3 className="font-bold text-[#3c2415] text-t16 sm:text-t20">
                    衝突期間的儀式
                  </h3>
                  <p className="text-t14 text-[#6b5a4b] leading-relaxed">{currentRule.conflict.intro}</p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-t14">
                  {currentRule.conflict.clocks.map((c, cIdx) => (
                    <div key={cIdx} className="p-2 rounded bg-[#f9f5eb] border border-[#e8dcc4] text-center">
                      <span className="text-[#3c2415] font-bold block">{c.tier}效力</span>
                      <span className="text-[#3c2415] font-mono font-bold text-t16">{c.clock}</span>
                    </div>
                  ))}
                </div>
                <ol className="list-decimal list-outside space-y-1.5 text-t14 text-[#6b5a4b] leading-relaxed pl-5">
                  {currentRule.conflict.steps.map((s, sIdx) => (
                    <li key={sIdx}>{s}</li>
                  ))}
                </ol>
              </div>

            </div>
          )}

          {/* 3. 小工具發明展示 */}
          {activeRuleId === 'gadgets' && (
            <div className="space-y-5">
              {/* 煉金術 */}
              {currentRule.alchemy && (
                <div className="p-4 rounded bg-white border border-[#e8dcc4] space-y-3.5">
                  <div className="border-b border-[#e8dcc4] pb-2">
                    <h4 className="font-bold text-[#3c2415] text-t16 flex items-center justify-between">
                      <span>{currentRule.alchemy.title}</span>
                      <span className="text-t12 font-normal text-[#6b5a4b]">使用庫存動作調配</span>
                    </h4>
                    <p className="text-t14 text-[#6b5a4b] mt-1">{currentRule.alchemy.desc}</p>
                  </div>

                  {/* 混合藥劑規格表 */}
                  <div className="space-y-1.5">
                    <span className="font-bold text-t12 text-[#3c2415] block">混合藥劑規格與消耗：</span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-t14">
                      {currentRule.alchemy.mixes.map((m, mIdx) => (
                        <div key={mIdx} className="p-2.5 rounded bg-[#f9f5eb] border border-[#e8dcc4]">
                          <div className="flex justify-between font-bold mb-1">
                            <span className="text-[#2c221e]">{m.tier}</span>
                            <span className="font-mono text-[#3c2415]">{m.cost}</span>
                          </div>
                          <p className="text-t14 text-[#6b5a4b] leading-relaxed">{m.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 目標表與效果表（上下滿寬展開：消除窗中窗雙重捲軸，避免目標表窄欄單字斷行） */}
                  <div className="space-y-3 text-t14 pt-1">
                    {/* 目標表 */}
                    <div className="space-y-1.5">
                      <span className="font-bold text-t12 text-[#3c2415] block">目標表（分配 1 個 d20）：</span>
                      <div className="rounded border border-[#e8dcc4] overflow-x-auto">
                        <table className="w-full text-left">
                          <thead className="bg-[#f4ebd9] font-bold border-b border-[#e8dcc4]">
                            <tr>
                              <th className="p-2 w-24 text-center whitespace-nowrap">骰值</th>
                              <th className="p-2">影響目標</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#e8dcc4] bg-white text-t12 sm:text-t14">
                            {currentRule.alchemy.targets.map((t, tIdx) => (
                              <tr key={tIdx}>
                                <td className="p-2 text-center font-mono font-bold text-[#3c2415] whitespace-nowrap">{t.roll}</td>
                                <td className="p-2 text-[#3c2415] leading-relaxed">{t.target}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* 效果表 */}
                    <div className="space-y-1.5">
                      <span className="font-bold text-t12 text-[#3c2415] block">效果表（分配 1 個 d20）：</span>
                      <div className="rounded border border-[#e8dcc4] overflow-x-auto">
                        <table className="w-full text-left">
                          <thead className="bg-[#f4ebd9] font-bold border-b border-[#e8dcc4]">
                            <tr>
                              <th className="p-2 w-28 text-center whitespace-nowrap">骰值</th>
                              <th className="p-2">藥劑效果</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#e8dcc4] bg-white text-t12 sm:text-t14">
                            {currentRule.alchemy.effects.map((e, eIdx) => (
                              <tr key={eIdx} className="align-top">
                                <td className="p-2 text-center font-mono font-bold text-[#3c2415] whitespace-nowrap">{e.roll}</td>
                                <td className="p-2 text-[#3c2415] leading-relaxed">{renderTextWithAffinities(e.effect)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 灌注術 */}
              {currentRule.infusions && (
                <div className="p-4 rounded bg-white border border-[#e8dcc4] space-y-3.5">
                  <div className="border-b border-[#e8dcc4] pb-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <h4 className="font-bold text-[#3c2415] text-t16">
                        {currentRule.infusions.title}
                      </h4>
                      <span className="text-t14 font-bold text-[#3c2415] bg-[#f9f5eb] px-2 py-0.5 rounded border border-[#d6c7ab] whitespace-nowrap">
                        技能對象：{currentRule.infusions.target}
                      </span>
                    </div>
                    <ul className="list-disc list-outside space-y-1 text-t14 text-[#6b5a4b] mt-2 pl-5 leading-relaxed">
                      {currentRule.infusions.rules.map((ir, irIdx) => (
                        <li key={irIdx}>{ir}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-3 text-t14">
                    <div>
                      <span className="font-bold text-[#3c2415] block mb-1">基礎灌注 (2 IP)：</span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {currentRule.infusions.basic.map((item, idx) => (
                          <div key={idx} className="p-2.5 rounded bg-[#fbf7ee] border border-[#d6c7ab]">
                            <span className="font-bold text-[#3c2415] block mb-0.5">{item.name} ({item.cost})</span>
                            <span className="text-t14 text-[#6b5a4b] leading-relaxed">{renderTextWithAffinities(item.desc)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="font-bold text-[#3c2415] block mb-1">高級灌注 (2 IP)：</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {currentRule.infusions.advanced.map((item, idx) => (
                          <div key={idx} className="p-2.5 rounded bg-[#fbf7ee] border border-[#d6c7ab]">
                            <span className="font-bold text-[#3c2415] block mb-0.5">{item.name} ({item.cost})</span>
                            <span className="text-t14 text-[#6b5a4b] leading-relaxed">{renderTextWithAffinities(item.desc)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="font-bold text-[#3c2415] block mb-1">最高灌注 (2 IP)：</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {currentRule.infusions.superior.map((item, idx) => (
                          <div key={idx} className="p-2.5 rounded bg-[#fbf7ee] border border-[#d6c7ab]">
                            <span className="font-bold text-[#3c2415] block mb-0.5">{item.name} ({item.cost})</span>
                            <span className="text-t14 text-[#6b5a4b] leading-relaxed">{renderTextWithAffinities(item.desc)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 魔科技 */}
              {currentRule.magitech && (
                <div className="p-4 rounded bg-white border border-[#e8dcc4] space-y-3.5">
                  <div className="border-b border-[#e8dcc4] pb-2">
                    <h4 className="font-bold text-[#3c2415] text-t16 flex items-center justify-between flex-wrap gap-1">
                      <span>{currentRule.magitech.title}</span>
                      <span className="text-t12 font-normal text-[#6b5a4b]">官方最新勘誤版機制</span>
                    </h4>
                    <p className="text-t14 text-[#6b5a4b] mt-1">{currentRule.magitech.desc}</p>
                  </div>

                  <div className="space-y-3 text-t14">
                    {/* 基礎：魔科技篡奪 */}
                    <div className="p-3 rounded bg-[#f9f5eb] border border-[#e8dcc4] space-y-1">
                      <div className="flex justify-between items-center font-bold gap-2">
                        <span className="text-[#2c221e]">{currentRule.magitech.basic.name}</span>
                        <span className="font-mono text-[#3c2415] whitespace-nowrap">{currentRule.magitech.basic.cost}</span>
                      </div>
                      <p className="text-[#3c2415] leading-relaxed text-t14">
                        {currentRule.magitech.basic.desc}
                      </p>
                    </div>

                    {/* 高級：魔加農 */}
                    <div className="p-3 rounded bg-[#f9f5eb]/70 border border-[#e8dcc4] space-y-2">
                      <div className="flex justify-between items-center font-bold gap-2">
                        <span className="text-[#2c221e]">{currentRule.magitech.advanced.name}</span>
                        <span className="font-mono text-[#3c2415] whitespace-nowrap">{currentRule.magitech.advanced.cost}</span>
                      </div>
                      <p className="text-[#3c2415] leading-relaxed text-t14">
                        {renderTextWithAffinities(currentRule.magitech.advanced.desc)}
                      </p>
                      {/* 武器數據表 */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 p-2.5 bg-white/80 rounded border border-[#e8dcc4]/60 text-t12 sm:text-t14">
                        <div><span className="text-[#6b5a4b] block text-t11">類別</span><span className="font-bold text-[#3c2415]">{currentRule.magitech.advanced.weaponStats.category}</span></div>
                        <div><span className="text-[#6b5a4b] block text-t11">持握</span><span className="font-bold text-[#3c2415]">{currentRule.magitech.advanced.weaponStats.hands}</span></div>
                        <div><span className="text-[#6b5a4b] block text-t11">射程</span><span className="font-bold text-[#3c2415]">{currentRule.magitech.advanced.weaponStats.range}</span></div>
                        <div><span className="text-[#6b5a4b] block text-t11">命中檢定</span><span className="font-bold text-[#3c2415] font-mono whitespace-nowrap">{currentRule.magitech.advanced.weaponStats.accuracy}</span></div>
                        <div><span className="text-[#6b5a4b] block text-t11">傷害</span><span className="font-bold text-[#3c2415] font-mono">{currentRule.magitech.advanced.weaponStats.damage}</span></div>
                        <div><span className="text-[#6b5a4b] block text-t11">特性</span><span className="font-bold text-[#3c2415]">{currentRule.magitech.advanced.weaponStats.quality}</span></div>
                      </div>
                    </div>

                    {/* 最高：魔法球 */}
                    <div className="p-3 rounded bg-[#f9f5eb] border border-[#d6c7ab] space-y-1">
                      <div className="flex justify-between items-center font-bold">
                        <span className="text-[#3c2415]">{currentRule.magitech.superior.name}</span>
                        <span className="font-mono text-[#6b5a4b]">{currentRule.magitech.superior.cost}</span>
                      </div>
                      <p className="text-[#3c2415] leading-relaxed text-t14">
                        {currentRule.magitech.superior.desc}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4. 造物專案官方體系 */}
          {activeRuleId === 'projects' && (
            <div className="space-y-6">
              {/* 六大造物流程步驟 */}
              <div className="p-4 rounded bg-white border border-[#e8dcc4] space-y-3">
                <div className="border-b border-[#e8dcc4] pb-2">
                  <h4 className="font-bold text-[#3c2415] text-t16">
                    造物流程六大步驟（核心手冊 134~137 頁）
                  </h4>
                  <p className="text-t14 text-[#6b5a4b] mt-0.5">
                    修補匠的自訂發明體系。任何發明皆依據以下六個標準步驟推進研發。
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-t14">
                  {currentRule.steps.map((st, stIdx) => (
                    <div key={stIdx} className="p-2.5 rounded bg-[#fbf7ee] border border-[#d6c7ab] space-y-1">
                      <span className="font-bold text-[#3c2415] block">{st.step}</span>
                      <p className="text-t14 text-[#6b5a4b] leading-relaxed">{st.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 成本計算公式與三大乘數表 */}
              <div className="space-y-3">
                <div className="p-3 bg-[#f9f5eb] rounded border border-[#e8dcc4] space-y-1 text-t14">
                  <div className="flex items-center justify-between flex-wrap gap-1">
                    <span className="font-bold text-[#2c221e]">材料總成本計算公式：</span>
                    <span className="font-mono font-bold text-[#3c2415]">總成本 = 基礎效力 × 範圍倍率 × 使用次數倍率</span>
                  </div>
                  <p className="text-t12 text-[#6b5a4b] leading-relaxed">
                    若為發明協商加入一項致命缺陷（如定時充電、極不可靠、笨重或巨大噪音等），總成本直接減免 25%（× 0.75）。中等以上效力必須包含一項跑團冒險焦點的特殊材料。
                  </p>
                </div>

                <div className="space-y-3 text-t14">
                  {/* 效力表（說明較長，獨立滿寬展示避免擠成 8 行細柱） */}
                  <div className="space-y-1.5">
                    <span className="font-bold text-t12 text-[#3c2415] block">1. 效力表（基礎成本）：</span>
                    <div className="rounded border border-[#e8dcc4] overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-[#f4ebd9] font-bold border-b border-[#e8dcc4]">
                          <tr>
                            <th className="p-2.5 w-16 text-center whitespace-nowrap">效力</th>
                            <th className="p-2.5 w-20 text-center whitespace-nowrap">基礎</th>
                            <th className="p-2.5">效果範例</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e8dcc4] bg-white text-t12 sm:text-t14">
                          {currentRule.potencyTable.map((p, pIdx) => (
                            <tr key={pIdx} className="align-top">
                              <td className="p-2 text-center font-bold text-[#2c221e] whitespace-nowrap">{p.tier}</td>
                              <td className="p-2 text-center font-mono font-bold text-[#3c2415] whitespace-nowrap">{p.cost}</td>
                              <td className="p-2 text-[#6b5a4b] leading-relaxed">{p.desc}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 範圍表與使用次數表於寬螢幕雙欄並排 */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {/* 範圍表 */}
                    <div className="space-y-1.5">
                      <span className="font-bold text-t12 text-[#3c2415] block">2. 範圍表（成本倍率）：</span>
                      <div className="rounded border border-[#e8dcc4] overflow-x-auto">
                        <table className="w-full text-left">
                          <thead className="bg-[#f4ebd9] font-bold border-b border-[#e8dcc4]">
                            <tr>
                              <th className="p-2.5 w-16 text-center whitespace-nowrap">範圍</th>
                              <th className="p-2.5 w-16 text-center whitespace-nowrap">倍率</th>
                              <th className="p-2.5">影響範例</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#e8dcc4] bg-white text-t12 sm:text-t14">
                            {currentRule.areaTable.map((a, aIdx) => (
                              <tr key={aIdx} className="align-top">
                                <td className="p-2 text-center font-bold text-[#2c221e] whitespace-nowrap">{a.area}</td>
                                <td className="p-2 text-center font-mono font-bold text-[#3c2415] whitespace-nowrap">{a.multiplier}</td>
                                <td className="p-2 text-[#6b5a4b] leading-relaxed">{a.desc}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* 使用次數表 */}
                    <div className="space-y-1.5">
                      <span className="font-bold text-t12 text-[#3c2415] block">3. 使用次數表（成本倍率）：</span>
                      <div className="rounded border border-[#e8dcc4] overflow-x-auto">
                        <table className="w-full text-left">
                          <thead className="bg-[#f4ebd9] font-bold border-b border-[#e8dcc4]">
                            <tr>
                              <th className="p-2.5 w-20 text-center whitespace-nowrap">類型</th>
                              <th className="p-2.5 w-16 text-center whitespace-nowrap">倍率</th>
                              <th className="p-2.5">持續性說明</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#e8dcc4] bg-white text-t12 sm:text-t14">
                            {currentRule.usesTable.map((u, uIdx) => (
                              <tr key={uIdx} className="align-top">
                                <td className="p-2 text-center font-bold text-[#2c221e] whitespace-nowrap">{u.use}</td>
                                <td className="p-2 text-center font-mono font-bold text-[#3c2415] whitespace-nowrap">{u.multiplier}</td>
                                <td className="p-2 text-[#6b5a4b] leading-relaxed">{u.desc}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 進度與推進機制 */}
              <div className="p-4 rounded bg-white border border-[#e8dcc4] space-y-2 text-t14">
                <h4 className="font-bold text-[#3c2415] border-b border-[#e8dcc4] pb-1 flex items-center justify-between">
                  <span>進度計算與每日自動累積</span>
                  <span className="font-mono text-t12 text-[#6b5a4b] font-normal">所需進度 = 最終總成本 / 100z</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1 text-t14">
                  <div className="p-2 rounded bg-[#fbf7ee] border border-[#d6c7ab]">
                    <strong className="text-[#2c221e] block mb-0.5">每位參與 PC</strong>
                    <span className="text-[#6b5a4b]">每日結束時自動 +1 進度</span>
                  </div>
                  <div className="p-2 rounded bg-[#fbf7ee] border border-[#d6c7ab]">
                    <strong className="text-[#2c221e] block mb-0.5">每位修補匠 (1級+)</strong>
                    <span className="text-[#6b5a4b]">額外 +1 進度（基礎一人 2 點）</span>
                  </div>
                  <div className="p-2 rounded bg-[#fbf7ee] border border-[#d6c7ab]">
                    <strong className="text-[#2c221e] block mb-0.5">技能《高瞻遠矚》</strong>
                    <span className="text-[#6b5a4b]">每日額外 +SL 進度並抵扣【SL × 100】z</span>
                  </div>
                  <div className="p-2 rounded bg-[#fbf7ee] border border-[#d6c7ab]">
                    <strong className="text-[#2c221e] block mb-0.5">招聘幫手 (半價薪酬)</strong>
                    <span className="text-[#6b5a4b]">每名幫手每日額外 +1 進度</span>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* 5. 忠實夥伴詳細規格 */}
          {activeRuleId === 'companion' && (
            <div className="space-y-4">
              <h3 className="font-bold text-[#3c2415] text-t16 sm:text-t20">
                忠實夥伴面板規格與戰鬥機制
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-t14">
                <div className="p-3 rounded bg-white border border-[#e8dcc4] space-y-2">
                  <span className="font-bold text-[#2c221e] block border-b border-[#e8dcc4] pb-1">
                    基礎屬性配置方案
                  </span>
                  <p className="text-[#6b5a4b] leading-relaxed text-t12">
                    從【d8, d8, d8, d8】、【d10, d8, d8, d6】、【d10, d10, d6, d6】或【d12, d8, d6, d6】中任選一組分配至 DEX, INS, MIG, WLP。固定為 5 級，物種可選野獸、構造體、元素或植物。
                  </p>
                </div>
                <div className="p-3 rounded bg-white border border-[#e8dcc4] space-y-2">
                  <span className="font-bold text-[#2c221e] block border-b border-[#e8dcc4] pb-1">
                    最大 HP 動態公式
                  </span>
                  <div className="font-mono text-[#3c2415] font-bold bg-[#f9f5eb] p-1.5 rounded">
                    最大 HP = (SL × 夥伴基礎 MIG) + ⌊旅人等級 / 2⌋
                  </div>
                  <p className="text-[#6b5a4b] text-t12">危機值為最大 HP / 2。物防等於當前 DEX 骰，魔防等於當前 INS 骰。</p>
                </div>
              </div>
              <div className="p-3 rounded bg-white border border-[#e8dcc4] space-y-2 text-t14">
                <span className="font-bold text-[#3c2415] block border-b border-[#e8dcc4] pb-1">
                  行動指揮與基礎攻擊
                </span>
                <ul className="list-disc list-outside space-y-1.5 text-[#3c2415] text-t14 leading-relaxed pl-5">
                  <li>夥伴最多擁有 2 種基礎攻擊（傷害為【HR + 5】），其命中檢定與魔法檢定獲得等於【SL】的加值。</li>
                  <li>夥伴在衝突中沒有獨立回合；在旅人回合中，旅人可花費一個動作讓夥伴執行動作（每回合限一次）。</li>
                  <li>當 HP 降至 0 時夥伴逃離戰場；在旅人登場的下一場景以危機 HP 重新歸隊。</li>
                </ul>
              </div>
            </div>
          )}

          {/* 6. 核心法術書展示 */}
          {activeRuleId === 'spellbooks' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="font-bold text-[#3c2415] text-t16 sm:text-t20">
                  三大核心法術書（共 38 門咒語）
                </h3>
                <div className="relative">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="搜尋咒語名稱或效果..."
                    className="px-2.5 py-1 text-t12 rounded border border-[#d6c7ab] bg-white text-[#3c2415] pr-7 focus:outline-none focus:ring-1 focus:ring-[#3c2415]"
                  />
                  <Search className="w-3.5 h-3.5 text-[#7c6a58] absolute right-2 top-2 pointer-events-none" />
                </div>
              </div>

              <div className="space-y-5">
                {currentRule.schools.map((school, sIdx) => {
                  const filteredSpells = school.spells.filter(
                    sp => !searchTerm || sp.name.includes(searchTerm) || sp.desc.includes(searchTerm)
                  );
                  if (filteredSpells.length === 0) return null;
                  return (
                    <div key={sIdx} className="space-y-2">
                      <div className="flex items-center justify-between border-b border-[#e8dcc4] pb-1">
                        <h4 className="font-bold text-[#3c2415] text-t16">
                          {school.name}
                        </h4>
                        <span className="text-t12 font-mono font-bold text-[#6b5a4b]">
                          施法檢定：{school.check}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        {filteredSpells.map((sp, spIdx) => (
                          <div key={spIdx} className="p-2.5 rounded bg-white border border-[#e8dcc4] text-t14 space-y-1">
                            <div className="flex items-center justify-between flex-wrap gap-1">
                              <span className="font-bold text-[#2c221e] flex items-center gap-1.5">
                                {sp.offensive && (
                                  <span className="fu-icon text-[#8c2d36] font-bold" title="攻擊性咒語">
                                    o
                                  </span>
                                )}
                                <span>{sp.name}</span>
                              </span>
                              <span className="text-t14 font-mono text-[#6b5a4b]">
                                MP: {sp.mp} | 目標: {sp.target} | 持續: {sp.duration}
                              </span>
                            </div>
                            <p className="text-[#6b5a4b] text-t14 leading-relaxed">{renderTextWithAffinities(sp.desc)}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          </div>
        </div>

        {/* 底部 Footer */}
        <div className="p-3 bg-[#f4ebd9] border-t border-[#e8dcc4] flex justify-between items-center gap-3 text-t12 text-[#6b5a4b] shrink-0">
          <span className="text-t12 sm:text-t14 text-[#6b5a4b] leading-snug">
            提示：按 ESC 或點擊視窗外空白處即可關閉並返回
          </span>
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-1.5 bg-[#a63d40] hover:bg-[#76252d] text-[#fffdf9] rounded font-bold transition-colors shadow-e1 flex items-center gap-1 shrink-0 whitespace-nowrap"
          >
            <span>關閉並返回</span>
          </button>
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
}
