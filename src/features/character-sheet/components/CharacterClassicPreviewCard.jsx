import React from 'react';
import GameIcon from '../../../components/ui/GameIcon';
import { ATTRIBUTE_COLORS } from '../data/sourcebookConfig';
import { getCharacterLevel } from '../utils/characterEngine';
import { getCharacterTheme } from '../utils/characterThemes';

/**
 * 玩家角色卡「古典雙線即時預覽卡」：
 * 借鏡 NPC 助手的雙層羊皮紙圖鑑卡美學，供 CharacterEditor 右側可開關預覽抽屜使用。
 */
export default function CharacterClassicPreviewCard({
  character,
  stats,
  theme,
  mainHandLabel = '未設定',
  offHandLabel = '無盾牌',
  armorLabel = '無防具',
  accessoryLabel = '不佩戴飾品',
  mainWeaponEval = null,
}) {
  if (!character || !stats) return null;

  const level = getCharacterLevel(character);
  const attrs = character.attributes || {};
  const classSummary = (character.classes || [])
    .filter(c => c && c.className)
    .map(c => `${c.className} ${c.level || 0}`)
    .join(' | ');

  const learnedSkills = (character.classes || []).flatMap(cls =>
    (cls.skills || [])
      .filter(sk => (sk.sl || 0) > 0)
      .map(sk => ({
        className: cls.className,
        name: sk.name || sk.id,
        sl: sk.sl,
      }))
  );

  const t = theme || getCharacterTheme();
  const { accent, accentDark, border, cardBg, subpanelBg, textDark, textMuted } = t;

  const dieText = (v) => (v ? `d${v}` : '—');

  return (
    <div
      data-testid="pc-classic-preview-card"
      className="border-[6px] border-double p-1 w-full transition-colors"
      style={{ backgroundColor: '#fbf7ee', borderColor: accentDark, color: textDark }}
    >
      <div className="border p-4 space-y-3.5" style={{ backgroundColor: cardBg, borderColor: border }}>
        {/* 標頭：名稱、等級、職業與身分 */}
        <div className="flex items-start justify-between gap-3 border-b-4 pb-3" style={{ borderColor: accentDark }}>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-2">
              <h3 className="text-t20 font-black tracking-wider truncate" style={{ color: textDark }}>
                {character.name || '新冒險者'}
              </h3>
              <span className="text-t14 font-black shrink-0" style={{ color: accent }}>
                Lv. {level}
              </span>
            </div>
            <div
              className="mt-1.5 inline-block text-t11 font-bold px-2 py-0.5 border"
              style={{ backgroundColor: subpanelBg, borderColor: border, color: textDark }}
            >
              {classSummary || '尚未選擇職業'}
            </div>
            <div className="mt-1.5 text-t11 leading-relaxed" style={{ color: textMuted }}>
              {[
                character.identity ? `身分：${character.identity}` : null,
                character.theme ? `主題：${character.theme}` : null,
                character.origin ? `起源：${character.origin}` : null,
              ].filter(Boolean).join(' ｜ ') || '尚未填寫身世背景'}
            </div>
          </div>

          <div
            className="w-16 h-16 shrink-0 border-2 overflow-hidden flex items-center justify-center"
            style={{ borderColor: border, backgroundColor: subpanelBg }}
          >
            {character.avatar && (character.avatar.startsWith('http') || character.avatar.startsWith('data:')) ? (
              <img src={character.avatar} alt={character.name || '冒險者'} className="w-full h-full object-cover" />
            ) : (
              <GameIcon
                name={character.avatar || character.classes?.[0]?.className || 'sword'}
                size={32}
                style={{ color: accent }}
              />
            )}
          </div>
        </div>

        {/* 官方雙列屬性與資源條（與 NPC 角色卡完全同款） */}
        <div className="space-y-1.5">
          {/* 第一列：屬性骰四格 */}
          <div
            className="grid grid-cols-4 border divide-x"
            style={{ borderColor: accentDark, backgroundColor: subpanelBg }}
          >
            {[
              { label: 'DEX', val: dieText(attrs.dex), colorClass: ATTRIBUTE_COLORS.dex },
              { label: 'INS', val: dieText(attrs.ins), colorClass: ATTRIBUTE_COLORS.ins },
              { label: 'MIG', val: dieText(attrs.mig), colorClass: ATTRIBUTE_COLORS.mig },
              { label: 'WLP', val: dieText(attrs.wlp), colorClass: ATTRIBUTE_COLORS.wlp },
            ].map(item => (
              <div
                key={item.label}
                className="px-1.5 py-1.5 flex items-baseline justify-center gap-1 whitespace-nowrap"
                style={{ borderColor: border }}
              >
                <span className="text-t10 font-black tracking-wide" style={{ color: textDark }}>{item.label}</span>
                <span className={`text-t14 font-black leading-tight ${item.colorClass}`}>{item.val}</span>
              </div>
            ))}
          </div>

          {/* 第二列：HP／危機／MP／IP */}
          <div
            className="flex items-stretch border overflow-hidden"
            style={{ borderColor: accentDark, backgroundColor: cardBg }}
          >
            <div className="px-2 py-1.5 flex items-center justify-center text-t10 font-black whitespace-nowrap" style={{ color: textDark }}>
              HP
            </div>
            <div
              className="flex-1 px-2 py-1.5 bg-[#a63d40] text-[#fffdf9] flex items-center justify-center gap-1 text-t14 font-black whitespace-nowrap"
              title={`危機生命值（≤ ${stats.crisisThreshold}）`}
            >
              <span>{stats.maxHp}</span>
              <span className="fu-icon text-t10 leading-none">w</span>
              <span>{stats.crisisThreshold}</span>
            </div>
            <div className="px-2 py-1.5 flex items-center justify-center text-t10 font-black whitespace-nowrap" style={{ color: textDark }}>
              MP
            </div>
            <div className="px-2.5 py-1.5 bg-[#3c2415] text-[#fffdf9] flex items-center justify-center text-t14 font-black whitespace-nowrap">
              {stats.maxMp}
            </div>
            <div
              className="px-2.5 py-1.5 flex items-baseline justify-center gap-1 whitespace-nowrap border-l"
              style={{ borderColor: border, backgroundColor: subpanelBg }}
            >
              <span className="text-t10 font-black" style={{ color: textMuted }}>IP</span>
              <span className="text-t14 font-black" style={{ color: textDark }}>{stats.maxIp}</span>
            </div>
          </div>

          {/* 第三列：DEF / M.DEF / 先攻 */}
          <div
            className="grid grid-cols-3 border divide-x"
            style={{ borderColor: border, backgroundColor: subpanelBg }}
          >
            <div className="px-2 py-1 flex items-baseline justify-center gap-1 whitespace-nowrap" style={{ borderColor: border }}>
              <span className="text-t10 font-black text-[#3c2415]">DEF</span>
              <span className="text-t14 font-black text-[#2c221e]">{stats.def}</span>
            </div>
            <div className="px-2 py-1 flex items-baseline justify-center gap-1 whitespace-nowrap" style={{ borderColor: border }}>
              <span className="text-t10 font-black text-[#3c2415]">M.DEF</span>
              <span className="text-t14 font-black text-[#2c221e]">{stats.mdef}</span>
            </div>
            <div className="px-2 py-1 flex items-baseline justify-center gap-1 whitespace-nowrap" style={{ borderColor: border }}>
              <span className="text-t10 font-black text-[#6b5a4b]">先攻</span>
              <span className="text-t14 font-black text-[#2c221e]">{stats.init >= 0 ? `+${stats.init}` : stats.init}</span>
            </div>
          </div>
        </div>

        {/* 裝備配置摘要 */}
        <div className="space-y-1.5 text-t12">
          <div className="font-black border-b pb-0.5 flex items-center justify-between" style={{ color: accentDark, borderColor: border }}>
            <span>裝備配置</span>
            <span className="text-t11 font-mono" style={{ color: textMuted }}>
              {character.zenit ?? 0}z
            </span>
          </div>
          <div className="bg-[#f9f5eb] border border-[#e8dcc4] border-l-2 p-2 rounded" style={{ borderLeftColor: accent }}>
            <div className="font-bold" style={{ color: textDark }}>主手：{mainHandLabel}</div>
            {mainWeaponEval && (
              <div className="text-t11 mt-0.5" style={{ color: textMuted }}>
                {mainWeaponEval.accuracyLabel} ✦ {mainWeaponEval.damageFormula}
              </div>
            )}
          </div>
          <div className="bg-[#f9f5eb] border border-[#e8dcc4] p-2 rounded text-t11 space-y-0.5" style={{ color: textMuted }}>
            <div><strong style={{ color: textDark }}>副手：</strong>{offHandLabel}</div>
            <div><strong style={{ color: textDark }}>防具：</strong>{armorLabel}</div>
            <div><strong style={{ color: textDark }}>飾品：</strong>{accessoryLabel}</div>
          </div>
        </div>

        {/* 職業技能摘要 */}
        <div className="space-y-1.5 text-t12">
          <div className="font-black border-b pb-0.5" style={{ color: accentDark, borderColor: border }}>
            已習得技能（共 {learnedSkills.length} 項）
          </div>
          {learnedSkills.length === 0 ? (
            <div className="text-t11 italic py-1" style={{ color: textMuted }}>
              尚未分配職業技能點數。
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {learnedSkills.slice(0, 12).map((sk, idx) => (
                <span
                  key={`${sk.className}-${sk.name}-${idx}`}
                  className="text-t11 px-2 py-0.5 rounded border bg-[#f9f5eb]"
                  style={{ borderColor: border, color: textDark }}
                >
                  {sk.name} <strong style={{ color: accent }}>SL {sk.sl}</strong>
                </span>
              ))}
              {learnedSkills.length > 12 && (
                <span className="text-t11 px-1.5 py-0.5" style={{ color: textMuted }}>
                  ……等 {learnedSkills.length} 項
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
