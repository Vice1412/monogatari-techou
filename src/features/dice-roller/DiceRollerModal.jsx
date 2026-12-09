import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import JRPGModal from '../../components/ui/JRPGModal';
import JRPGButton from '../../components/ui/JRPGButton';
import FUIcon from '../../components/ui/FUIcon';
import CopyTextButton from '../../components/ui/CopyTextButton';
import { formatRollResultCopyText } from '../character-sheet/utils/playCopyFormat';
import { getSkillLevel } from '../character-sheet/utils/skillFormulaEvaluator';
import { GiSparkles, GiRollingDices, GiHazardSign, GiCrossedSwords, GiHeartShield, GiCycle, GiScrollQuill } from 'react-icons/gi';
import { computeRollOutcome, swapDieWithLuckyNumber } from './utils/rollOutcome';
import { ROLL_TICK_MS, rollAnimationMs, prefersReducedMotion, randomFace, rollStampFor } from './utils/rollPresentation';
import InkStamp from '../../components/ui/InkStamp';
import { playDiceRollSound, playStampSound } from '../../utils/soundEffects';

const DICE_TIERS = [6, 8, 10, 12];

export default function DiceRollerModal({
  isOpen,
  onClose,
  initialConfig = null
}) {
  const [die1Type, setDie1Type] = useState(initialConfig?.die1 || 8);
  const [die2Type, setDie2Type] = useState(initialConfig?.die2 || 8);
  // 2026-11-03：從屬性卡進來的檢定**骰階已經定了**（`DEX d6 + MIG d10`），
  // 再擺兩組 d6/d8/d10/d12 只會讓玩家以為要自己挑——使用者原話：
  // 「點擊屬性的話就不要再讓玩家選骰子大小了，直接把你上面的標題放下來就一目了然。」
  // `lockDice` 為真時隱藏選擇器、改顯示大字摘要；自由擲骰／進階修正仍保留選擇器。
  const [lockDice, setLockDice] = useState(Boolean(initialConfig?.lockDice));
  const [modifier, setModifier] = useState(initialConfig?.modifier !== undefined ? initialConfig.modifier : 0);
  const [rollLabel, setRollLabel] = useState(initialConfig?.label || '');
  const [rollResult, setRollResult] = useState(initialConfig?.initialRollResult || null);
  const [isRolling, setIsRolling] = useState(false);
  // 2026-12-09：擲骰時兩顆骰面先亂跳約半秒再停（減少動態效果時不跳）。
  const [rollingFaces, setRollingFaces] = useState([1, 1]);
  const rollTimersRef = useRef({ tick: null, done: null });
  useEffect(() => () => {
    clearInterval(rollTimersRef.current.tick);
    clearTimeout(rollTimersRef.current.done);
  }, []);

  // 傷害結算狀態（由武器／攻擊咒語傳入 damageBonus 與 damageType 時自動啟用）
  const [damageBonus, setDamageBonus] = useState(
    initialConfig?.damageBonus !== undefined && initialConfig?.damageBonus !== null
      ? Number(initialConfig.damageBonus)
      : null
  );
  const [damageType, setDamageType] = useState(initialConfig?.damageType || '物理');
  const [zeroHr, setZeroHr] = useState(false);
  const [extraDamage, setExtraDamage] = useState(0);

  // 物語點（FP）重擲與羈絆激勵狀態（Core p.46）
  const [fpBonus, setFpBonus] = useState(0);
  const [usedBondName, setUsedBondName] = useState('');
  const [fpSpentCount, setFpSpentCount] = useState(0);
  const [fumbleClaimed, setFumbleClaimed] = useState(false);
  // 玩家手動按過「記下這一擲」之後就不再顯示那顆按鈕（改成一行「已記入履歷」）。
  // 用狀態而不是 disabled：`disabled` 會吃掉 title，也讓鍵盤使用者被跳過。
  const [manualRecorded, setManualRecorded] = useState(false);

  // 【孤注一擲】與【幸運七】檢定介入狀態
  const [useGambit, setUseGambit] = useState(initialConfig?.mode === 'gambit');
  const [luckyNumberState, setLuckyNumberState] = useState(() => {
    const num = Number(initialConfig?.luckyNumber);
    return Number.isFinite(num) && num > 0 ? num : 7;
  });
  const [luckySwappedForRoll, setLuckySwappedForRoll] = useState(false);

  useEffect(() => {
    if (isOpen && initialConfig) {
      if (initialConfig.die1) setDie1Type(initialConfig.die1);
      if (initialConfig.die2) setDie2Type(initialConfig.die2);
      setLockDice(Boolean(initialConfig.lockDice));
      setModifier(initialConfig.modifier !== undefined ? initialConfig.modifier : 0);
      setRollLabel(initialConfig.label || '');
      setDamageBonus(
        initialConfig.damageBonus !== undefined && initialConfig.damageBonus !== null
          ? Number(initialConfig.damageBonus)
          : null
      );
      setDamageType(initialConfig.damageType || '物理');
      setZeroHr(false);
      setExtraDamage(0);
      setFpBonus(0);
      setUsedBondName('');
      setFpSpentCount(0);
      setFumbleClaimed(false);
      setManualRecorded(false);
      setUseGambit(initialConfig.mode === 'gambit');
      const nextLucky = Number(initialConfig.luckyNumber);
      setLuckyNumberState(Number.isFinite(nextLucky) && nextLucky > 0 ? nextLucky : 7);
      setLuckySwappedForRoll(false);
      setRollResult(initialConfig.initialRollResult || null);
    } else if (isOpen && !initialConfig) {
      setRollLabel('');
      setLockDice(false);
      setDamageBonus(null);
      setDamageType('物理');
      setZeroHr(false);
      setExtraDamage(0);
      setFpBonus(0);
      setUsedBondName('');
      setFpSpentCount(0);
      setFumbleClaimed(false);
      setManualRecorded(false);
      setUseGambit(false);
      setLuckySwappedForRoll(false);
    }
  }, [isOpen, initialConfig]);

  // 由跑團面板傳入：回報這一擲，讓履歷接得住。
  // 判定與格式化在 `character-sheet/utils/rollRecord.js`——擲骰器只回報「發生了什麼」，
  // 不決定「值不值得記」。判定只寫一份，兩邊才不會分岔。
  const character = initialConfig?.character || null;
  const onRecordRoll = initialConfig?.onRecordRoll || null;
  const rollMode = useGambit ? 'gambit' : (initialConfig?.mode || 'normal');
  const currentLuckyNumber = initialConfig?.luckyNumber || 0;
  const onUpdateLuckyNumber = initialConfig?.onUpdateLuckyNumber || null;
  const hasGambit = getSkillLevel(character, '孤注一擲') > 0 || initialConfig?.mode === 'gambit';
  const hasLuckySeven = getSkillLevel(character, '幸運七') > 0 || currentLuckyNumber > 0;

  const handleRoll = () => {
    if (isRolling) return;
    setIsRolling(true);
    playDiceRollSound();
    const timers = rollTimersRef.current;
    clearInterval(timers.tick);
    clearTimeout(timers.done);
    const duration = rollAnimationMs(prefersReducedMotion());
    if (duration > 0) {
      setRollingFaces([randomFace(die1Type), randomFace(die2Type)]);
      timers.tick = setInterval(() => {
        setRollingFaces([randomFace(die1Type), randomFace(die2Type)]);
      }, ROLL_TICK_MS);
    }
    timers.done = setTimeout(() => {
      clearInterval(timers.tick);
      const r1 = Math.floor(Math.random() * die1Type) + 1;
      const r2 = Math.floor(Math.random() * die2Type) + 1;
      const outcome = computeRollOutcome(r1, r2, modifier, { mode: rollMode });

      setRollResult(outcome);
      setFpBonus(0);
      setUsedBondName('');
      setFumbleClaimed(false);
      setManualRecorded(false);
      setLuckySwappedForRoll(false);
      setIsRolling(false);

      if (rollStampFor(outcome)) playStampSound();
      if (outcome.isCritical) {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      }

      // 回報這一擲。`auto: true` 只表示「這是自動發生的那一種」——
      // 要不要真的寫進履歷由業務層的 `shouldAutoRecordRoll` 決定
      // （大成功／大失敗才寫）。擲骰器不判斷「值不值得記」。
      if (onRecordRoll) {
        onRecordRoll(outcome, { label: rollLabel, die1Type, die2Type, auto: true });
      }
    }, duration);
  };

  const onSpendFp = initialConfig?.onSpendFp || null;
  const onGainFp = initialConfig?.onGainFp || null;
  // 由跑團面板的「激勵」按鈕發起時，帶上那條羈絆的 id：
  // 擲完骰就把那一顆標出來，玩家不必在六條裡自己找。
  // （2026-10-30：面板那顆按鈕原本只扣 FP 不加值，現在把玩家送到這裡。）
  const presetBondId = initialConfig?.presetBondId || null;
  const presetBondName = presetBondId
    ? ((character?.bonds || []).find((b) => b.id === presetBondId)?.target || '')
    : '';
  const availableFp = character
    ? Math.max(0, (character.fabulaPoints ?? 3) - fpSpentCount)
    : 0;

  // 引用特質重擲 1 顆或 2 顆骰子（Core p.46：消耗 1 點物語點，大失敗不可重擲）
  const handleRerollWithTrait = (target) => {
    if (!rollResult || rollResult.isFumble || availableFp <= 0) return;
    if (onSpendFp) onSpendFp('引用特質重擲檢定');
    setFpSpentCount(prev => prev + 1);

    const nextR1 = (target === 'die1' || target === 'both')
      ? Math.floor(Math.random() * die1Type) + 1
      : (rollResult.rawDie1 ?? rollResult.die1);
    const nextR2 = (target === 'die2' || target === 'both')
      ? Math.floor(Math.random() * die2Type) + 1
      : (rollResult.rawDie2 ?? rollResult.die2);
    const outcome = computeRollOutcome(nextR1, nextR2, rollResult.modifier, { mode: rollMode });
    setRollResult(outcome);
    setLuckySwappedForRoll(false);
    if (rollStampFor(outcome)) playStampSound();
    if (outcome.isCritical) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    }

    // 重擲讓前一次的結果變成**歷史**而不是結果——不記這一筆，
    // 履歷上會永遠留著一個已經不成立的「大成功」（記錯比沒記更糟）。
    // `auto: false`：重擲是玩家主動花 FP 的戰術決定，一律留痕。
    if (onRecordRoll) {
      onRecordRoll(outcome, {
        label: rollLabel,
        die1Type,
        die2Type,
        auto: false,
        reroll: true
      });
      setManualRecorded(true);
    }
  };

  // 【幸運七】以幸運數字替換其中一顆骰值（Core p.191）
  const handleLuckySevenSwap = (dieTarget) => {
    if (!rollResult || luckySwappedForRoll || !hasLuckySeven) return;
    const activeLucky = Number.isFinite(luckyNumberState) && luckyNumberState > 0 ? luckyNumberState : 7;
    const { outcome, nextLuckyNumber } = swapDieWithLuckyNumber(rollResult, dieTarget, activeLucky);
    if (!outcome) return;
    setRollResult(outcome);
    setLuckyNumberState(nextLuckyNumber);
    setLuckySwappedForRoll(true);
    if (onUpdateLuckyNumber) {
      onUpdateLuckyNumber(nextLuckyNumber, { replacedDie: dieTarget, usedLucky: activeLucky });
    }
  };

  // 激勵情感羈絆（Core p.46：每次檢定限一次，消耗 1 點物語點，加上該羈絆的情感強度）
  const handleInvokeBond = (bond) => {
    if (!rollResult || fpBonus > 0 || availableFp <= 0) return;
    const strength = Math.max(1, (bond.feelings || []).length);
    if (onSpendFp) onSpendFp(`激勵羈絆【${bond.target}】(+${strength})`);
    setFpSpentCount(prev => prev + 1);
    setFpBonus(strength);
    setUsedBondName(bond.target);
  };

  // 領取大失敗獎勵（Core p.44：雙 1 大失敗時獲得 1 點物語點）
  const handleClaimFumbleFp = () => {
    if (!rollResult?.isFumble || fumbleClaimed || !onGainFp) return;
    onGainFp('大失敗獲得物語點');
    setFumbleClaimed(true);
  };

  const finalCheckTotal = rollResult ? rollResult.total + fpBonus : 0;
  const effectiveHr = rollResult ? (zeroHr ? 0 : rollResult.hr) : 0;
  const hasDamageCalc = damageBonus !== null && damageBonus !== undefined && !Number.isNaN(damageBonus);
  const totalDamage = hasDamageCalc
    ? Math.max(0, effectiveHr + Number(damageBonus) + extraDamage)
    : null;

  return (
    <JRPGModal
      isOpen={isOpen}
      onClose={onClose}
      title={
        rollLabel
          ? lockDice
            // 鎖定骰階時，標題不再重複那串屬性——它已經在下面的主體用大字寫著了
            ? 'FU 檢定擲骰'
            : `FU 檢定擲骰 · ${rollLabel}`
          : 'FU 雙屬性擲骰器'
      }
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        {/* 骰階：鎖定時改顯示大字摘要，不鎖定時才是兩組選擇器。
            `DEX(d6) + MIG(d10)` → `DEX d6 ＋ MIG d10`：括號在標題裡是為了塞得下，
            放到主體就該用可以直接唸出來的寫法。 */}
        {lockDice ? (
          <div className="bg-[#f4ebd9] p-4 rounded border border-[#d6c7ab] text-center space-y-1">
            <div className="text-2xl font-serif font-black text-[#3c2415] tracking-wide leading-tight">
              {(rollLabel || '').replace(/\(([^)]+)\)/g, ' $1').trim() || `d${die1Type} ＋ d${die2Type}`}
            </div>
          </div>
        ) : (
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#f4ebd9] p-3 rounded border border-[#d6c7ab] flex flex-col items-center gap-1.5">
            <span className="text-xs text-[#6b5a4b] font-medium">第一顆骰階</span>
            <div className="flex gap-1">
              {DICE_TIERS.map(d => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDie1Type(d)}
                  className={`px-2 py-1 rounded text-xs font-mono font-bold transition-colors ${
                    die1Type === d
                      ? 'bg-[#a63d40] text-[#fffdf9] shadow-sm'
                      : 'bg-[#fffdf9] border border-[#d6c7ab] text-[#6b5a4b] hover:text-[#2c221e]'
                  }`}
                >
                  d{d}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#f4ebd9] p-3 rounded border border-[#d6c7ab] flex flex-col items-center gap-1.5">
            <span className="text-xs text-[#6b5a4b] font-medium">第二顆骰階</span>
            <div className="flex gap-1">
              {DICE_TIERS.map(d => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDie2Type(d)}
                  className={`px-2 py-1 rounded text-xs font-mono font-bold transition-colors ${
                    die2Type === d
                      ? 'bg-[#a63d40] text-[#fffdf9] shadow-sm'
                      : 'bg-[#fffdf9] border border-[#d6c7ab] text-[#6b5a4b] hover:text-[#2c221e]'
                  }`}
                >
                  d{d}
                </button>
              ))}
            </div>
          </div>
        </div>
        )}

        {/* Modifier */}
        <div className="flex items-center justify-between bg-[#f4ebd9] p-3 rounded border border-[#d6c7ab] text-xs">
          <span className="text-[#2c221e] font-medium">檢定固定加值</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setModifier(prev => prev - 1)}
              className="px-2.5 py-0.5 rounded bg-[#fffdf9] border border-[#d6c7ab] text-[#2c221e] font-mono hover:bg-[#f4ebd9]"
            >
              -
            </button>
            <span className="font-mono font-bold text-[#3c2415] text-sm w-8 text-center">
              {modifier >= 0 ? `+${modifier}` : modifier}
            </span>
            <button
              type="button"
              onClick={() => setModifier(prev => prev + 1)}
              className="px-2.5 py-0.5 rounded bg-[#fffdf9] border border-[#d6c7ab] text-[#2c221e] font-mono hover:bg-[#f4ebd9]"
            >
              +
            </button>
          </div>
        </div>

        {/* 【孤注一擲】檢定前宣告（Bonus Collection p.7） */}
        {hasGambit && (
          <div className="flex items-center justify-between gap-2 bg-[#f4ebd9] p-3 rounded border border-[#d6c7ab] text-xs">
            <div className="min-w-0">
              <span className="font-bold text-[#3c2415] block">孤注一擲</span>
              <span className="text-t11 text-[#6b5a4b]">奇數視為 1、偶數點數翻倍（同時影響 HR）</span>
            </div>
            <button
              type="button"
              data-testid="dice-gambit-toggle"
              aria-pressed={useGambit}
              onClick={() => setUseGambit(prev => !prev)}
              className={`px-3 py-1 rounded border font-bold text-t11 shrink-0 transition-colors cursor-pointer ${
                useGambit
                  ? 'bg-[#a63d40] border-[#8c3235] text-[#fffdf9]'
                  : 'bg-[#fffdf9] border-[#d6c7ab] text-[#3c2415] hover:bg-[#e8dcc4]'
              }`}
            >
              {useGambit ? '已宣告' : '宣告'}
            </button>
          </div>
        )}

        {/* Roll Button */}
        <JRPGButton
          variant="primary"
          size="lg"
          className="w-full font-bold"
          icon={GiRollingDices}
          disabled={isRolling}
          onClick={handleRoll}
        >
          {isRolling ? '骰子旋轉中...' : `擲骰 【d${die1Type} + d${die2Type}】${modifier !== 0 ? (modifier > 0 ? ` + ${modifier}` : ` - ${Math.abs(modifier)}`) : ''}`}
        </JRPGButton>

        {/* 擲骰中：兩顆骰面亂跳（結果框先藏起來，停下時才出現，印章才會「蓋下去」） */}
        {isRolling && (
          <div data-testid="dice-rolling" aria-live="polite" className="p-4 rounded border border-[#d6c7ab] bg-[#f4ebd9] flex items-center justify-center gap-3">
            {[die1Type, die2Type].map((sides, i) => (
              <div key={i} className="min-w-[3.5rem] min-h-[3.5rem] px-1.5 py-1 rounded bg-[#fffdf9] border border-[#d6c7ab] flex flex-col items-center justify-center font-mono">
                <span className="text-t10 text-[#7c6a58]">d{sides}</span>
                <span className="text-2xl font-bold text-[#7c6a58] leading-tight tabular-nums">{rollingFaces[i]}</span>
              </div>
            ))}
          </div>
        )}

        {/* Results Box */}
        {rollResult && !isRolling && (
          <div data-testid="dice-result" className={`relative p-4 rounded border flex flex-col items-center gap-2.5 text-center transition-all ${
            rollResult.isCritical
              ? 'bg-[#f9f5eb] border-[#3c2415] shadow-md'
              : rollResult.isFumble
                ? 'bg-[#f9f5eb] border-[#8c2d36] shadow-md'
                : 'bg-[#f4ebd9] border border-[#d6c7ab]'
          }`}>
            {/* 2026-12-09：大成功／大失敗改為右上角的印章（原本是中英夾雜的一行字，違反純中文規範）。
                key 跟著骰值變：重擲或幸運七改變結果時，印章重新蓋一次。 */}
            {rollStampFor(rollResult) && (
              <InkStamp
                key={`${rollResult.die1}-${rollResult.die2}-${rollResult.isCritical}-${rollResult.isFumble}`}
                testId="dice-stamp"
                text={rollStampFor(rollResult).text}
                tone={rollStampFor(rollResult).tone}
                animate
                className="absolute -top-3 right-3"
              />
            )}

            {rollResult.isFumble && (
              <div className="flex flex-col items-center gap-1.5 pt-2">
                <div className="text-[#8c2d36] font-bold text-t12 flex items-center gap-1.5">
                  <GiHazardSign className="w-4 h-4 text-[#8c2d36]" /> 可領取 1 點物語點
                </div>
                {onGainFp && (
                  <button
                    type="button"
                    disabled={fumbleClaimed}
                    onClick={handleClaimFumbleFp}
                    className="px-3 py-1 rounded bg-[#a63d40] hover:bg-[#8c3235] disabled:opacity-50 text-[#fffdf9] font-bold text-xs flex items-center gap-1 transition-colors"
                  >
                    <GiSparkles className="w-3.5 h-3.5" />
                    <span>{fumbleClaimed ? '已入帳 +1 FP' : '領取大失敗獎勵 (+1 FP)'}</span>
                  </button>
                )}
              </div>
            )}

            {/* Dice Values */}
            <div className="flex items-center gap-3 my-1 flex-wrap justify-center">
              <div className="min-w-[3.5rem] px-1.5 min-h-[3.5rem] py-1 rounded bg-[#fffdf9] border border-[#d6c7ab] flex flex-col items-center justify-center font-mono">
                <span className="text-t10 text-[#7c6a58]">d{die1Type}</span>
                <span className="text-2xl font-bold text-[#2c221e] leading-tight">{rollResult.die1}</span>
                {rollResult.replacedDie === 1 ? (
                  <span className="text-t10 text-[#8c3235] leading-none">幸運替換</span>
                ) : (rollResult.mode === 'gambit' && rollResult.rawDie1 !== undefined && rollResult.rawDie1 !== rollResult.die1) ? (
                  <span className="text-t10 text-[#8c3235] leading-none">原 {rollResult.rawDie1}➔{rollResult.die1}</span>
                ) : null}
              </div>
              <span className="text-[#7c6a58] font-mono text-xl font-bold">+</span>
              <div className="min-w-[3.5rem] px-1.5 min-h-[3.5rem] py-1 rounded bg-[#fffdf9] border border-[#d6c7ab] flex flex-col items-center justify-center font-mono">
                <span className="text-t10 text-[#7c6a58]">d{die2Type}</span>
                <span className="text-2xl font-bold text-[#2c221e] leading-tight">{rollResult.die2}</span>
                {rollResult.replacedDie === 2 ? (
                  <span className="text-t10 text-[#8c3235] leading-none">幸運替換</span>
                ) : (rollResult.mode === 'gambit' && rollResult.rawDie2 !== undefined && rollResult.rawDie2 !== rollResult.die2) ? (
                  <span className="text-t10 text-[#8c3235] leading-none">原 {rollResult.rawDie2}➔{rollResult.die2}</span>
                ) : null}
              </div>
              {rollResult.modifier !== 0 && (
                <>
                  <span className="text-[#7c6a58] font-mono text-xl font-bold">+</span>
                  <div className="w-10 h-10 rounded bg-[#fffdf9] border border-[#d6c7ab] flex items-center justify-center font-mono text-[#3c2415] font-bold text-sm">
                    {rollResult.modifier > 0 ? `+${rollResult.modifier}` : rollResult.modifier}
                  </div>
                </>
              )}
              {fpBonus > 0 && (
                <>
                  <span className="text-[#7c6a58] text-xl font-bold">+</span>
                  <div
                    className="px-2 h-10 rounded bg-[#fffdf9] border border-[#a63d40] flex flex-col items-center justify-center text-[#8c3235] font-bold text-xs"
                    title={`激勵羈絆：${usedBondName}`}
                  >
                    <span>+{fpBonus}</span>
                    <span className="text-t10">羈絆</span>
                  </div>
                </>
              )}
            </div>

            {/* Total & High Roll */}
            <div className="flex items-center gap-6 pt-1.5 border-t border-[#d6c7ab] w-full justify-center text-xs font-mono">
              <div>
                <span className="text-[#6b5a4b]">檢定總值: </span>
                <strong className="text-lg text-[#3c2415] font-bold">{finalCheckTotal}</strong>
              </div>
              <div>
                <span className="text-[#6b5a4b]">高點 HR: </span>
                <strong className="text-lg text-[#3c2415] font-bold">{effectiveHr}</strong>
                {zeroHr && <span className="text-t10 text-[#8c3235] ml-1">(視為0)</span>}
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 flex-wrap">
              <CopyTextButton
                label="複製結果"
                size="sm"
                testId="roll-copy"
                toastLabel={rollLabel || '檢定結果'}
                getText={() =>
                  formatRollResultCopyText({
                    label: rollLabel,
                    die1Type,
                    die2Type,
                    die1: rollResult.die1,
                    die2: rollResult.die2,
                    modifier: rollResult.modifier,
                    fpBonus,
                    bondName: usedBondName,
                    total: finalCheckTotal,
                    hr: effectiveHr,
                    zeroHr,
                    isCritical: rollResult.isCritical,
                    isFumble: rollResult.isFumble,
                    damageBonus: hasDamageCalc ? Number(damageBonus) : null,
                    extraDamage,
                    totalDamage,
                    damageType,
                    characterName: character?.name || ''
                  })
                }
              />

            {/* 這一擲要不要留在履歷裡。大成功／大失敗自動記（那是回合的轉折），
                其餘留給玩家自己決定——App 不替他判斷哪一次重要。
                沒有 `onRecordRoll`（例如從書封開的純擲骰器）就整塊不出現。 */}
            {onRecordRoll && !rollResult.isCritical && !rollResult.isFumble && (
              manualRecorded ? (
                <p data-testid="roll-recorded" className="text-t12 text-[#6b5a4b]">
                  已記入履歷
                </p>
              ) : (
                <button
                  type="button"
                  data-testid="roll-record"
                  onClick={() => {
                    onRecordRoll(rollResult, {
                      label: rollLabel,
                      die1Type,
                      die2Type,
                      fpBonus,
                      bondName: usedBondName,
                      auto: false
                    });
                    setManualRecorded(true);
                  }}
                  className="px-3 py-1 rounded bg-[#f4ebd9] hover:bg-[#e8dcc4] border border-[#d6c7ab] text-[#3c2415] font-bold text-t11 flex items-center gap-1 transition-colors"
                  title="記下這一擲"
                >
                  <GiScrollQuill className="w-3.5 h-3.5 text-[#6b5a4b]" />
                  <span>記下這一擲</span>
                </button>
              )
            )}
            {onRecordRoll && (rollResult.isCritical || rollResult.isFumble) && (
              <p data-testid="roll-recorded-auto" className="text-t12 text-[#6b5a4b]">
                已自動記入履歷（{rollResult.isCritical ? '大成功' : '大失敗'}）
              </p>
            )}
            </div>

            {/* 【幸運七】以幸運數字替換骰值（Core p.191） */}
            {hasLuckySeven && (
              <div
                data-testid="dice-lucky-seven"
                className="w-full mt-1 p-2.5 rounded bg-[#fffdf9] border border-[#d6c7ab] space-y-1.5 text-left text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#3c2415]">
                    幸運七（目前幸運數字：<strong className="tabular-nums text-[#8c3235]">{luckyNumberState}</strong>）
                  </span>
                  <span className="text-t10 text-[#6b5a4b]">每場景限一次</span>
                </div>
                {luckySwappedForRoll ? (
                  <p data-testid="dice-lucky-seven-done" className="text-t12 text-[#6b5a4b]">
                    已替換第 {rollResult.replacedDie} 顆骰子（原值 {rollResult.originalReplacedValue} 成為新幸運數字）
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="dice-lucky-swap-1"
                      onClick={() => handleLuckySevenSwap(1)}
                      className="py-1 px-2 rounded bg-[#f4ebd9] hover:bg-[#e8dcc4] border border-[#d6c7ab] text-[#3c2415] font-bold text-t11 cursor-pointer transition-colors"
                    >
                      替換首顆 ({rollResult.die1} ➔ {luckyNumberState})
                    </button>
                    <button
                      type="button"
                      data-testid="dice-lucky-swap-2"
                      onClick={() => handleLuckySevenSwap(2)}
                      className="py-1 px-2 rounded bg-[#f4ebd9] hover:bg-[#e8dcc4] border border-[#d6c7ab] text-[#3c2415] font-bold text-t11 cursor-pointer transition-colors"
                    >
                      替換次顆 ({rollResult.die2} ➔ {luckyNumberState})
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 一鍵傷害結算區（武器／攻擊咒語自動帶入） */}
            {hasDamageCalc && (
              <div className="w-full mt-1 p-3 rounded bg-[#fffdf9] border border-[#d6c7ab] space-y-2 text-left">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-[#3c2415] flex items-center gap-1">
                    <GiCrossedSwords className="w-3.5 h-3.5 text-[#8c3235]" />
                    <span>命中傷害直算</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setZeroHr(prev => !prev)}
                    className={`px-2 py-0.5 rounded border text-t11 font-bold transition-colors ${
                      zeroHr
                        ? 'bg-[#a63d40] border-[#8c3235] text-[#fffdf9]'
                        : 'bg-[#f4ebd9] border-[#d6c7ab] text-[#6b5a4b] hover:text-[#2c221e]'
                    }`}
                    title="部分技能或多重目標攻擊要求將高點（HR）視為 0"
                  >
                    將 HR 視為 0
                  </button>
                </div>

                <div className="flex items-baseline justify-between gap-2 bg-[#f4ebd9] px-3 py-2 rounded border border-[#e8dcc4]">
                  <span className="text-xs text-[#6b5a4b] font-bold">
                    【{zeroHr ? 'HR(0)' : `HR(${rollResult.hr})`} + {damageBonus}
                    {extraDamage !== 0 ? (extraDamage > 0 ? ` + ${extraDamage}` : ` - ${Math.abs(extraDamage)}`) : ''}】
                  </span>
                  <span className="text-base font-black text-[#8c3235] flex items-center gap-1">
                    <span>= {totalDamage} 點</span>
                    <FUIcon name={damageType} className="text-sm" />
                    <span className="text-xs font-bold text-[#3c2415]">{damageType}傷害</span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-1.5 text-t11">
                  <span className="text-[#6b5a4b]">額外傷害修正（技能／弱點前）：</span>
                  <div className="flex items-center gap-1">
                    {[-5, -1, 1, 5].map(delta => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => setExtraDamage(prev => prev + delta)}
                        className="px-2 py-0.5 rounded bg-[#f4ebd9] hover:bg-[#e8dcc4] border border-[#d6c7ab] text-[#3c2415] font-bold"
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </button>
                    ))}
                    {extraDamage !== 0 && (
                      <button
                        type="button"
                        onClick={() => setExtraDamage(0)}
                        className="px-1.5 py-0.5 rounded text-[#8c3235] hover:underline"
                      >
                        重設
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 物語點（FP）戰術介入：引用特質重擲 ＆ 激勵羈絆（Core p.46） */}
            {character && !rollResult.isFumble && (
              <div className="w-full mt-1 p-3 rounded bg-[#fffdf9] border border-[#d6c7ab] space-y-2 text-left text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#3c2415] flex items-center gap-1">
                    <GiSparkles className="w-3.5 h-3.5 text-[#6b5a4b]" />
                    <span>物語點介入</span>
                  </span>
                  <span className="text-t11 font-bold text-[#6b5a4b]">
                    可用 FP：{availableFp}
                  </span>
                </div>

                {(character.identity || character.theme || character.origin) && (
                  <p className="text-t12 text-[#6b5a4b] leading-snug bg-[#fbf7ee] px-2 py-1 rounded border border-[#e8dcc4]">
                    可引用特質：{character.identity || '無身份'} · {character.theme || '無主題'}
                    {character.origin ? ` · ${character.origin}` : ''}
                  </p>
                )}

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    disabled={availableFp <= 0}
                    onClick={() => handleRerollWithTrait('die1')}
                    className="py-1 px-1.5 rounded bg-[#f4ebd9] hover:bg-[#e8dcc4] disabled:opacity-40 border border-[#d6c7ab] text-[#3c2415] font-bold text-t11 flex items-center justify-center gap-1 transition-colors"
                    title="消耗 1 FP 引用特質重擲第一顆骰子"
                  >
                    <GiCycle className="w-3 h-3 shrink-0" />
                    <span>重擲首顆({rollResult.die1})</span>
                  </button>
                  <button
                    type="button"
                    disabled={availableFp <= 0}
                    onClick={() => handleRerollWithTrait('die2')}
                    className="py-1 px-1.5 rounded bg-[#f4ebd9] hover:bg-[#e8dcc4] disabled:opacity-40 border border-[#d6c7ab] text-[#3c2415] font-bold text-t11 flex items-center justify-center gap-1 transition-colors"
                    title="消耗 1 FP 引用特質重擲第二顆骰子"
                  >
                    <GiCycle className="w-3 h-3 shrink-0" />
                    <span>重擲次顆({rollResult.die2})</span>
                  </button>
                  <button
                    type="button"
                    disabled={availableFp <= 0}
                    onClick={() => handleRerollWithTrait('both')}
                    className="py-1 px-1.5 rounded bg-[#a63d40] hover:bg-[#8c3235] disabled:opacity-40 text-[#fffdf9] font-bold text-t11 flex items-center justify-center gap-1 transition-colors"
                    title="消耗 1 FP 引用特質重擲兩顆骰子"
                  >
                    <GiCycle className="w-3 h-3 shrink-0" />
                    <span>雙骰重擲(-1FP)</span>
                  </button>
                </div>

                {(character.bonds || []).length > 0 && (
                  <div className="pt-1.5 border-t border-[#e8dcc4] space-y-1">
                    <span className="text-t11 font-bold text-[#6b5a4b] flex items-center gap-1">
                      <GiHeartShield className="w-3 h-3 text-[#8c3235]" />
                      <span>
                        {fpBonus > 0
                          ? `已激勵【${usedBondName}】獲得 +${fpBonus} 加值（每次檢定限一次）`
                          : presetBondName
                            ? `由面板發起：擲完骰後點【${presetBondName}】套用加值`
                            : '消耗 1 FP 激勵情感羈絆（加上情感數）：'}
                      </span>
                    </span>
                    {fpBonus === 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {(character.bonds || []).map((b, idx) => {
                          const strength = Math.max(1, (b.feelings || []).length);
                          return (
                            <button
                              key={b.id || idx}
                              type="button"
                              disabled={availableFp <= 0}
                              onClick={() => handleInvokeBond(b)}
                              style={b.id === presetBondId && fpBonus === 0
                                ? { outline: '2px solid #a63d40', outlineOffset: '1px' }
                                : undefined}
                              className="px-2 py-0.5 rounded bg-[#f4ebd9] hover:bg-[#e8dcc4] disabled:opacity-40 border border-[#d6c7ab] text-[#8c3235] font-bold text-t11 transition-colors"
                            >
                              {b.target} (+{strength})
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </JRPGModal>
  );
}
