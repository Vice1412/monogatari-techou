import React, { useEffect, useState } from 'react';
import { cloud } from '../../../data/cloudController';
import { useCloud } from '../../../data/useCloud';
import { CLOUD_TEXT, ownerTag, describeCloudError } from '../../../utils/cloudMenu';

/**
 * 名冊卡片上的聯機列（2026-12-09，用字經使用者確認）：
 * 「我的」＋認領碼／「可認領」＋認領按鈕／「某某的」；GM 另有「改派給…」。
 * 沒連團、或這張卡還沒同步上去時整列不出現。
 */
export default function RosterCloudBar({ charId }) {
  const state = useCloud();
  const tag = state.campaignId
    ? ownerTag({ owner: cloud.ownerOf(charId), deviceId: state.deviceId, members: state.members })
    : null;
  const [claimCode, setClaimCode] = useState(null);
  const [showClaimCode, setShowClaimCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const isMine = tag && tag.kind === 'mine';

  useEffect(() => {
    let alive = true;
    setClaimCode(null);
    setShowClaimCode(false);
    if (isMine) cloud.getClaimCode(charId).then((c) => { if (alive) setClaimCode(c); }).catch(() => {});
    return () => { alive = false; };
  }, [charId, isMine, state.shadowAt]);

  if (!tag) return null;

  const run = async (fn) => {
    setBusy(true);
    try { await fn(); } catch (e) { cloud.notify(describeCloudError(e)); } finally { setBusy(false); }
  };
  const tone = {
    mine: 'bg-[#f4ebd9] border-[#8c3235] text-[#8c3235]',
    claimable: 'bg-[#fffdf9] border-[#d6c7ab] text-[#6b5a4b]',
    other: 'bg-[#f4ebd9]/60 border-[#e8dcc4] text-[#6b5a4b]',
  }[tag.kind];

  return (
    <div className="flex flex-col gap-1" data-testid={`roster-cloud-${charId}`}>
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className={`text-t10 font-bold px-1.5 py-0.5 rounded border ${tone}`} data-testid={`roster-owner-${charId}`}>{tag.label}</span>
        {tag.kind === 'claimable' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => cloud.claimCharacter(charId))}
            className="text-t12 font-bold px-2 py-0.5 rounded border border-[#8c3235] text-[#8c3235] hover:bg-[#f4ebd9] disabled:opacity-50 cursor-pointer"
            data-testid={`roster-claim-${charId}`}
          >
            {CLOUD_TEXT.claim}
          </button>
        )}
        {isMine && claimCode && (
          <button
            type="button"
            aria-expanded={showClaimCode}
            onClick={() => setShowClaimCode((v) => !v)}
            data-testid={`roster-claimcode-toggle-${charId}`}
            className="text-t12 font-bold px-1.5 py-0.5 rounded border border-[#e8dcc4] bg-[#fffdf9] text-[#6b5a4b] hover:bg-[#f4ebd9] cursor-pointer"
          >
            {CLOUD_TEXT.claimCodeToggle}
          </button>
        )}
        {state.role === 'gm' && state.members.length > 0 && (
          <select
            value=""
            disabled={busy}
            onChange={(e) => { const v = e.target.value; if (v !== '') run(() => cloud.assignCharacter(charId, v === '-' ? '' : v)); }}
            className="text-t12 rounded border border-[#d6c7ab] bg-[#fffdf9] text-[#3c2415] px-1 py-0.5"
            data-testid={`roster-assign-${charId}`}
            aria-label={CLOUD_TEXT.assign}
          >
            <option value="">{CLOUD_TEXT.assign}</option>
            {state.members.map((m) => (
              <option key={m.device} value={m.device}>{m.display_name || CLOUD_TEXT.unnamedMember}</option>
            ))}
            <option value="-">{CLOUD_TEXT.tagClaimable}</option>
          </select>
        )}
      </div>
      {isMine && claimCode && showClaimCode && (
        <p className="text-t12 text-[#6b5a4b] leading-snug" data-testid={`roster-claimcode-${charId}`}>
          <span className="font-mono font-bold text-[#2c221e]">{CLOUD_TEXT.claimCodeLine(claimCode)}</span>{' '}
          <span>{CLOUD_TEXT.claimCodeHint}</span>
        </p>
      )}
    </div>
  );
}
