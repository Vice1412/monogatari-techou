import React, { useState } from 'react';
import {
  GiDragonHead,
  GiVisoredHelm,
  GiSwordClash,
  GiRollingDices,
  GiSoundOn,
  GiSoundOff,
  GiSpellBook
} from 'react-icons/gi';
import appIcon from '../../assets/app-icon.png';
import poweredByLogo from '../../assets/Powered by Fabula Ultima Logo.png';
import { isSoundEnabled, toggleSoundEnabled } from '../../utils/soundEffects';
import { chapterStatusOf, chapterStatusLabelOf } from './chapterStatus';
import SaveMenu from './SaveMenu';
import CloudMenu from './CloudMenu';
import { useCloud } from '../../data/useCloud';
import { CLOUD_TEXT } from '../../utils/cloudMenu';

/**
 * 封面：書本物件 ＋ 四個章節入口
 *
 * ── 2026-10-23 改版（v5.1「層級優先 · 安靜」）────────────────────────────
 *
 * 依《Refactoring UI》（Adam Wathan／Steve Schoger）的規則重寫。原版的三個結構性問題：
 *
 * 1. **深底＋白字**。原版是深藍皮革封面 ＋ 淺藍白字，正是 GM 在 v5 裁決裡明確否決的
 *    「深色＋白色字」組合（見 index.css 的 v5 註解）。v5 的結論是「全程淺底深字、
 *    靠冷暖分層」，但封面一直是唯一的例外。本版改為**暖紙封面 ＋ 墨字**，
 *    書脊用深紅強調色——書的隱喻留著，白字拿掉。
 * 2. **裝飾壓過內容**。原版同時有：外框、四角括號、內框、卡片漸層、卡片角標、
 *    浮水印大圖示、hover 光掃、blur 光暈 ×2、常駐 `animate-pulse` 狀態點。
 *    書中「Use fewer borders」「Limit your choices」講的就是這件事——
 *    每一樣裝飾都在跟標題搶注意力。本版只留：書脊、頁口、兩條細分隔線。
 * 3. **沒有層級**。四張卡片是四種顏色（emerald／amber／rose／cyan），純裝飾、
 *    不帶語意；卡片裡沒有說明文字，只有標題＋狀態；底部一行「點擊翻開」和標題同級。
 *    本版：標題 t20 ／說明 t14 二級墨 ／狀態 t12 三級墨，三級落差固定；
 *    四個章節共用**一個**強調色，顏色只保留給「狀態」與「主要動作」。
 *
 * 另外把卡片從 `div onClick` 改成 `<button>`：原本只能用滑鼠點，鍵盤完全到不了。
 */
export default function BookCoverHub({ onSelectChapter, onCloudNavigate = null, onOpenDice, onOpenCodex = null, onBackup, onRestore, isOpening, continueCharacter = null, onContinueCharacter = null, onCreateFirstCharacter = null }) {
  const [soundOn, setSoundOn] = useState(isSoundEnabled());
  const [cloudRequest, setCloudRequest] = useState(null);
  const cloudState = useCloud();
  const isConnected = Boolean(cloudState.campaignId);

  const handleSoundToggle = () => {
    const next = toggleSoundEnabled();
    setSoundOn(next);
  };

  const handleOpenJoin = () => {
    setCloudRequest((prev) => ({ dialog: 'join', seq: (prev?.seq || 0) + 1 }));
  };

  const CHAPTERS = [
    { id: 'character', title: '角色卡', desc: '建角、升級、記 HP／MP 和狀態。', icon: GiVisoredHelm },
    { id: 'workshop', title: 'NPC工坊', desc: 'GM 用：建立敵人和 NPC。', icon: GiDragonHead },
    { id: 'combat', title: '戰鬥輪次', desc: '記輪次、傷害與狀態。', icon: GiSwordClash }
    // 2026-12-09：「命刻記錄」整章下架（使用者裁定）。新命刻在角色卡「個人命刻」與戰鬥輪次「場景命刻」；
    // 舊命刻資料仍留在瀏覽器並隨「備份全部」匯出，不刪。
  ];

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-warm-page px-4 py-6 text-ink sm:px-6 md:py-10">
      {/* 紙紋：一條 3.5% 透明度的細橫紋，取代原版的兩顆 blur 光暈與點陣圖層。
          不做動畫——封面沒有「正在發生的事」，動態只會讓人以為在載入。 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(42,50,64,0.035) 0 1px, transparent 1px 4px)',
        }}
      />

      {/* ── 頂部工具列 ──────────────────────────────────────────────
          三個動作全部是「安靜」的：小字、無邊框、hover 才浮出底色。
          還原全站是**破壞性**動作，刻意做得比備份更淡——書中「Actions」一節：
          主要動作要顯眼，次要動作要清楚但不搶眼，第三級動作要「找得到但不礙眼」。 */}
      <div
        className={`relative z-20 mb-4 flex w-full max-w-5xl items-center justify-between transition-opacity duration-200 ${
          isOpening ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <div className="flex items-center gap-2 text-t12 font-medium tracking-[0.18em] text-ink-3">
          <img src={appIcon} alt="" aria-hidden="true" className="h-5 w-5 object-contain" />
          <span>物語手帳</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleSoundToggle}
            aria-pressed={soundOn}
            className="rounded p-1.5 text-ink-3 transition-colors duration-160 hover:bg-warm-panel hover:text-ink"
            title={soundOn ? '關閉翻書音效' : '開啟翻書音效'}
          >
            {soundOn ? <GiSoundOn className="h-4 w-4" /> : <GiSoundOff className="h-4 w-4" />}
          </button>

          {onOpenCodex && (
            <button
              type="button"
              data-testid="cover-open-codex"
              onClick={onOpenCodex}
              className="flex items-center gap-1.5 rounded px-2 py-1.5 text-t12 text-ink-3 transition-colors duration-160 hover:bg-warm-panel hover:text-ink cursor-pointer"
              title="開啟規則索引"
            >
              <GiSpellBook className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">規則索引</span>
            </button>
          )}

          <CloudMenu openRequest={cloudRequest} onNavigate={onCloudNavigate} />

          <SaveMenu
            onRestore={onRestore}
            onBackupAll={onBackup}
            hideLabelBelow="sm"
            buttonClassName="flex items-center gap-1.5 rounded px-2 py-1.5 text-t12 text-ink-3 transition-colors duration-160 hover:bg-warm-panel hover:text-ink"
          />
        </div>
      </div>

      {/* ── 書本物件 ──────────────────────────────────────────────
          書脊（深紅）＋ 封面（暖紙）＋ 右側頁口（細線堆疊）。
          全書只有這一處使用陰影 e3——它是唯一真的「疊在桌面上」的東西。 */}
      <div
        className={`relative z-10 flex w-full max-w-5xl overflow-hidden rounded border border-warm-line bg-warm-card shadow-e3 transition-all duration-300 ease-out ${
          isOpening ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        {/* 書脊 */}
        <div className="hidden w-11 shrink-0 flex-col items-center justify-between bg-[#76252d] py-6 md:flex">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#f7f3e8]/45" />
          <div className="[writing-mode:vertical-rl] font-serif text-t12 font-semibold tracking-[0.42em] text-[#f7f3e8]">
            物語手帳
          </div>
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#f7f3e8]/45" />
        </div>

        {/* 封面正頁 */}
        <div className="flex min-w-0 flex-1 flex-col px-5 py-7 sm:px-8 sm:py-9 md:px-12 md:py-11">
          {/* 書名區：眉標 → 主標 → 副標，三級字級一次拉開 */}
          <header className="flex flex-col items-center text-center">
            <img
              src={appIcon}
              alt=""
              aria-hidden="true"
              className="mb-3 h-11 w-11 object-contain"
            />
            <h1 className="mt-1 font-serif text-t31 font-black tracking-[0.08em] text-ink sm:text-t39">
              物語手帳
            </h1>
            {/* 授權 §8：作品標題不得含「Fabula」「Fabula Ultima」（見 docs/decisions.md §K8）。
                副標緊貼書名，視同標題的一部分，所以這裡不寫遊戲名；相容聲明留在頁尾授權區。 */}
            <p className="mt-2 text-t14 text-ink-2">
              中文角色卡與跑團工具
            </p>
          </header>

          <div aria-hidden="true" className="my-6 h-px w-full bg-warm-line sm:my-7" />

          {/* 第一階段 #19：玩家回來最想做的是「接著用我的角色」，放在三卷之前。未連線時旁附「加入團」。 */}
          {continueCharacter && onContinueCharacter && (
            <div className="mb-3 md:mb-4 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                data-testid="cover-continue-character"
                onClick={onContinueCharacter}
                className="flex-1 min-w-0 flex items-center justify-center gap-2 rounded border border-[#8c3235] bg-[#a63d40] px-4 py-3 text-t14 font-bold text-[#fffdf9] transition-colors hover:bg-[#8c3235]"
              >
                <GiVisoredHelm className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 truncate">
                  繼續：{continueCharacter.name}{continueCharacter.level ? ` · Lv ${continueCharacter.level}` : ''}
                </span>
              </button>
              {!isConnected && (
                <button
                  type="button"
                  data-testid="cover-join-campaign"
                  onClick={handleOpenJoin}
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded border border-warm-line bg-warm-panel px-4 py-3 text-t14 font-bold text-ink transition-colors hover:bg-white cursor-pointer"
                >
                  <span>{CLOUD_TEXT.hubJoin}</span>
                </button>
              )}
            </div>
          )}

          {/* 新手入口：名冊是空的時，給「建立角色」與「加入團」兩條明確起點。 */}
          {!continueCharacter && onCreateFirstCharacter && (
            <div data-testid="cover-first-use" className="mb-3 md:mb-4 flex flex-col items-center gap-3 rounded bg-warm-panel px-4 py-4 text-center">
              <p className="font-serif text-t16 font-bold text-ink">第一次使用？</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  data-testid="cover-create-first-character"
                  onClick={onCreateFirstCharacter}
                  className="inline-flex items-center justify-center gap-2 rounded border border-[#8c3235] bg-[#a63d40] px-5 py-2.5 text-t14 font-bold text-[#fffdf9] transition-colors hover:bg-[#8c3235] cursor-pointer"
                >
                  <GiVisoredHelm className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>建立角色</span>
                </button>
                {!isConnected && (
                  <button
                    type="button"
                    data-testid="cover-join-campaign"
                    onClick={handleOpenJoin}
                    className="inline-flex items-center justify-center gap-1.5 rounded border border-warm-line bg-white px-5 py-2.5 text-t14 font-bold text-ink transition-colors hover:bg-warm-shade cursor-pointer"
                  >
                    <span>{CLOUD_TEXT.hubJoin}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 章節入口：不靠邊框分格，靠底色差與留白 */}
          {/* 2026-12-09：命刻記錄下架後剩三章，2×2 會在右下留一格空位；寬螢幕改三欄一排。 */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
            {CHAPTERS.map((chap) => {
              const Icon = chap.icon;
              // F-008：綠點＝「可以放心用」（完整功能／可用），橘點＝「施工中」。
              const status = chapterStatusOf(chap.id);
              const isReady = status === 'complete' || status === 'usable';

              return (
                <button
                  key={chap.id}
                  type="button"
                  data-chapter-card={chap.id}
                  onClick={() => onSelectChapter(chap.id)}
                  className="group relative flex w-full flex-col gap-2 rounded bg-warm-panel p-4 text-left transition-colors duration-160 hover:bg-white active:bg-warm-shade sm:p-5"
                >
                  {/* 左側 2px 強調條：hover 才出現，用來指示「可進入」而不必加整圈邊框 */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-transparent transition-colors duration-160 group-hover:bg-signal-accent"
                  />

                  <span className="flex items-center gap-2.5">
                    <Icon
                      aria-hidden="true"
                      className="h-5 w-5 shrink-0 text-ink-3 transition-colors duration-160 group-hover:text-signal-accent"
                    />
                    <span className="font-serif text-t20 font-bold tracking-[0.02em] text-ink">
                      {chap.title}
                    </span>
                  </span>

                  <span className="pl-[30px] text-t14 text-ink-2">{chap.desc}</span>

                  {/* 能正常用的卷不標狀態；只有施工中的卷才提醒一句。 */}
                  {!isReady && (
                    <span className="flex items-center gap-1.5 pl-[30px] text-t12 text-ink-3">
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-signal-ip" />
                      {chapterStatusLabelOf(chap.id)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div aria-hidden="true" className="my-6 h-px w-full bg-warm-line sm:my-7" />

          {/* 底部：擲骰器 */}
          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={onOpenDice}
              className="inline-flex items-center justify-center gap-2 rounded bg-signal-accent px-4 py-2 text-t14 font-medium text-white transition-colors duration-160 hover:bg-[#8c3235] active:bg-[#76252d]"
            >
              <GiRollingDices aria-hidden="true" className="h-4 w-4" />
              <span>擲骰器</span>
            </button>
          </div>
        </div>

        {/* 右側頁口 */}
        <div
          aria-hidden="true"
          className="hidden w-2 shrink-0 md:block"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to right, #f4ebd9 0 1px, #fffdf9 1px 3px)',
          }}
        />
      </div>

      {/* ── 本地儲存備份提醒（中文使用提醒，與下方英文授權聲明清楚分區） ── */}
      <p
        className={`relative mt-3 w-full max-w-5xl text-center text-t12 text-ink-3 transition-opacity duration-200 ${
          isOpening ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        資料只存在這台電腦的瀏覽器。換電腦或清除瀏覽紀錄前，請先按右上角「存檔」備份。
      </p>

      {/* ── 授權聲明（全英文，對齊官方 Fabula Ultima Third-Party Tabletop License 1.0 §6） ── */}
      <footer
        className={`relative mt-5 w-full max-w-5xl border-t border-warm-line pt-5 text-left text-t12 leading-relaxed text-ink-2 transition-opacity duration-200 ${
          isOpening ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:gap-6">
          <img
            src={poweredByLogo}
            alt="Powered by Fabula Ultima"
            className="h-16 w-16 shrink-0 object-contain opacity-90 sm:h-20 sm:w-20"
          />
          <div className="min-w-0 flex-1 space-y-1.5 text-center sm:text-left">
            <p>
              <span className="font-semibold text-ink">Monogatari Techou</span> is an independent production by{' '}
              <span className="font-semibold text-ink">ScarletVice</span> and is{' '}
              <span className="font-semibold text-ink">not endorsed or sponsored in any way</span> by Need Games or
              Rooster Games. It is published under the{' '}
              <a
                href="https://need.games/wp-content/uploads/2024/06/Fabula-Ultima-Third-Party-Tabletop-License-1.0.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="text-signal-accent underline underline-offset-2 hover:text-[#8c3235]"
              >
                Fabula Ultima Third-Party Tabletop License 1.0
              </a>
              .
            </p>
            <p>
              Fabula Ultima is a roleplaying game created by Emanuele Galletto and published by Need Games. Fabula
              Ultima is &copy; Emanuele Galletto, Need Games and Rooster Games. This tool requires the{' '}
              <span className="font-semibold text-ink">Fabula Ultima Core Rulebook</span>.
            </p>
            <p>
              <span className="font-semibold text-ink">AI Content Notice:</span> This tool was created with AI
              assistance; all game mechanics and numerical values have been verified against the official rulebooks.
              Only mechanical elements (statistics, formulas, costs, effects, and tables) are reproduced—no official
              artwork, setting lore, or flavor text is included.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
