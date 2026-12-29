import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { GiScrollUnfurled } from 'react-icons/gi';
import EmptyState from '../../../components/ui/EmptyState';
import JRPGBadge from '../../../components/ui/JRPGBadge';
import CopyTextButton from '../../../components/ui/CopyTextButton';
import { formatCombatLogEntryForViewer, formatCombatLogTextForViewer } from '../utils/combatLogText';

/**
 * 戰鬥紀錄（戰鬥輪次第 2 階段）：套用傷害、治療後逐筆記下，最新的在最上面。
 * 紀錄本身是結構化資料，這裡只負責組成文字；「複製成文字」照時間順序一行一筆，可直接貼 Discord。
 */
export default function CombatLogPanel({
  log = [],
  initialExpanded = true,
  onClear = null,
  isGmView = true,
  combatants = [],
  battleRules = {},
}) {
  const [expanded, setExpanded] = useState(Boolean(initialExpanded));
  const entries = Array.isArray(log) ? log : [];
  const viewerOpts = { isGmView, combatants, battleRules };

  return (
    <div data-testid="combat-log-panel" className="bg-cool-card rounded border border-cool-line p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="flex items-center gap-2 text-left"
        >
          <GiScrollUnfurled className="w-4 h-4 text-ink-2" />
          <h3 className="font-serif font-bold text-sm text-ink">戰鬥紀錄</h3>
          <JRPGBadge variant="slate" size="xs">{entries.length}</JRPGBadge>
          {expanded ? <ChevronUp className="w-4 h-4 text-ink-3" /> : <ChevronDown className="w-4 h-4 text-ink-3" />}
        </button>
        {entries.length > 0 && (
          <div className="flex items-center gap-1.5">
            <CopyTextButton
              getText={() => formatCombatLogTextForViewer(entries, viewerOpts)}
              label="複製成文字"
              testId="combat-log-copy"
            />
            {onClear && (
              <button
                type="button"
                data-testid="combat-log-clear"
                onClick={() => {
                  // 清空也走戰場的復原堆疊，按錯可用「復原上一步」救回。
                  if (window.confirm('要清空全部戰鬥紀錄嗎？')) onClear();
                }}
                className="px-2 py-0.5 rounded border border-cool-line text-t11 font-bold text-ink-2 hover:text-signal-hp hover:border-signal-hp transition-colors duration-120"
              >
                清空紀錄
              </button>
            )}
          </div>
        )}
      </div>

      {expanded && (
        entries.length === 0 ? (
          <EmptyState
            kind="combat-log"
            icon={GiScrollUnfurled}
            title="還沒有紀錄。"
            teach="套用傷害或治療後會記在這裡。"
          />
        ) : (
          <ol data-testid="combat-log-list" className="max-h-56 overflow-y-auto space-y-1 pt-1 border-t border-cool-line/70 tabular-nums">
            {[...entries].reverse().map((entry, i) => (
              <li key={`${entry.at || ''}_${i}`} className="text-t12 text-ink leading-snug">
                {formatCombatLogEntryForViewer(entry, viewerOpts)}
              </li>
            ))}
          </ol>
        )
      )}
    </div>
  );
}
