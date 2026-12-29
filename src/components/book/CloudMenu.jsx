import React, { useEffect, useState } from 'react';
import {
  GiThreeFriends,
  GiVisoredHelm,
  GiScrollQuill,
  GiLaurelCrown,
  GiCrossedSwords,
  GiScrollUnfurled,
} from 'react-icons/gi';
import { Copy, Check, RotateCcw, ChevronDown, ChevronUp, Play } from 'lucide-react';
import GameIcon from '../ui/GameIcon';
import JRPGModal from '../ui/JRPGModal';
import { JRPGInput } from '../ui/JRPGInput';
import JRPGButton from '../ui/JRPGButton';
import { cloud } from '../../data/cloudController';
import { useCloud } from '../../data/useCloud';
import { STORAGE_KEYS } from '../../data/keys';
import { readJSON } from '../../data/store';
import {
  CLOUD_TEXT,
  cloudStatusText,
  describeCloudError,
  buildInviteLink,
  readInviteFromUrl,
  buildPartyView,
} from '../../utils/cloudMenu';

/**
 * 聯機按鈕與旅團／隊伍名冊面板（2026-12-29 升級為克制手帳風 JRPG 隊伍視圖）。
 *
 * 為什麼不用乾癟的成員表格：
 *   跑團玩家打開聯機要看的不是「名單」，而是「誰演哪個角色、有沒有認領、我下一步要按哪裡」。
 *   將隊伍卡、認領空位、認領碼、GM 改派與直達跑團／戰鬥收進同一張視圖，才真正打通操作動線。
 *
 * `initialDialog`／`initialState`／`initialInviteCode`／`initialHasOwnedChar`／
 * `initialPartyRoster`／`initialOwnerMap` 僅供 SSR 測試注入；生產端不傳。
 */
export default function CloudMenu({
  buttonClassName = '',
  buttonStyle,
  iconStyle,
  hideLabelBelow = '',
  openRequest = null,
  onNavigate = null,
  initialDialog = null,
  initialState = null,
  initialInviteCode = null,
  initialHasOwnedChar = null,
  initialPartyRoster = null,
  initialOwnerMap = null,
}) {
  const live = useCloud();
  const state = initialState || live;
  const [dialog, setDialog] = useState(initialDialog);
  const [inviteCode, setInviteCode] = useState(initialInviteCode);
  const [copiedKey, setCopiedKey] = useState(null);

  const isConnected = Boolean(state.campaignId);
  const isGm = state.role === 'gm';

  // 打開邀請連結（?join=XXXX）就直接跳出加入視窗，邀請碼已填好；讀完把參數拿掉。
  const [prefillCode] = useState(() => (typeof window !== 'undefined' ? readInviteFromUrl(window.location.search) : null));
  useEffect(() => {
    if (!prefillCode || state.campaignId) return;
    setDialog('join');
    try {
      const url = window.location.href.replace(/([?&])join=[^&#]*&?/, '$1').replace(/[?&](#|$)/, '$1');
      window.history.replaceState(null, '', url);
    } catch (e) { /* 改不了網址不影響加入 */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 讓首頁「加入團」按鈕能直接叫開這個面板。
  useEffect(() => {
    if (!openRequest || !openRequest.seq) return;
    setDialog(openRequest.dialog || 'hub');
  }, [openRequest?.seq, openRequest?.dialog]);

  // 打開已連線面板時順便補拉團員名單與（GM）邀請碼。
  useEffect(() => {
    if (dialog !== 'hub' || !isConnected || initialState) return;
    cloud.refreshMembers();
    if (isGm) {
      cloud.getInviteCode().then((c) => setInviteCode(c)).catch(() => setInviteCode(null));
    }
  }, [dialog, isConnected, isGm, initialState]);

  const copy = async (text, key = 'generic') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      cloud.notify(CLOUD_TEXT.copied);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    } catch (e) { /* 瀏覽器不給複製就算了 */ }
  };

  const navigateAndClose = (target) => {
    setDialog(null);
    if (onNavigate) onNavigate(target);
  };

  const labelClass = { sm: 'hidden sm:inline', lg: 'hidden lg:inline' }[hideLabelBelow] || '';
  const statusText = cloudStatusText(state);
  const statusDotClass = {
    synced: 'bg-signal-ok',
    syncing: 'bg-signal-ip',
    offline: 'bg-signal-accent',
  }[state.status] || 'bg-[#8a7a63]';

  const triggerLabel = isConnected
    ? CLOUD_TEXT.buttonInCampaign(state.campaignName)
    : CLOUD_TEXT.button;

  const defaultPillClass = isConnected
    ? 'inline-flex items-center gap-1.5 rounded-full border border-signal-ok/40 bg-[#e1eee7] px-3 py-1.5 text-t12 font-bold text-[#245c45] transition-colors hover:border-signal-ok cursor-pointer max-w-[200px]'
    : 'inline-flex items-center gap-1.5 rounded-full border border-[#8c3235]/35 bg-warm-panel px-3 py-1.5 text-t12 font-bold text-[#76252d] transition-colors hover:bg-warm-shade cursor-pointer whitespace-nowrap';

  const roster = initialPartyRoster !== null
    ? initialPartyRoster
    : (dialog === 'hub' && isConnected ? readJSON(STORAGE_KEYS.characterRoster, []) : []);

  const ownerOf = initialOwnerMap !== null
    ? (id) => (Object.prototype.hasOwnProperty.call(initialOwnerMap, id) ? initialOwnerMap[id] : null)
    : cloud.ownerOf;

  return (
    <>
      <div className="relative inline-block" data-testid="cloud-menu">
        <button
          type="button"
          onClick={() => setDialog('hub')}
          data-testid="cloud-menu-toggle"
          title={isConnected ? `${state.campaignName}（${CLOUD_TEXT.role[state.role] || '成員'}）` : CLOUD_TEXT.hubTitle}
          className={buttonClassName || defaultPillClass}
          style={buttonStyle}
        >
          {isConnected ? (
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 rounded-full ${statusDotClass}`}
            />
          ) : (
            <GiThreeFriends className="h-4 w-4 shrink-0" style={iconStyle} aria-hidden="true" />
          )}
          <span className={`${labelClass} truncate`}>{triggerLabel}</span>
          {isConnected && statusText && state.status !== 'synced' && (
            <span className="hidden sm:inline text-t12 font-normal opacity-80 whitespace-nowrap" data-testid="cloud-menu-badge">
              {statusText}
            </span>
          )}
        </button>
      </div>

      {dialog === 'hub' && !isConnected && (
        <HubDisconnectedDialog
          onClose={() => setDialog(null)}
          onJoin={() => setDialog('join')}
          onCreate={() => setDialog('create')}
        />
      )}

      {dialog === 'hub' && isConnected && (
        <HubConnectedDialog
          state={state}
          roster={roster}
          ownerOf={ownerOf}
          inviteCode={inviteCode}
          copiedKey={copiedKey}
          initialHasOwnedChar={initialHasOwnedChar}
          onClose={() => setDialog(null)}
          onCopy={copy}
          onRotate={async () => {
            try { setInviteCode(await cloud.rotateInviteCode()); } catch (e) { cloud.notify(CLOUD_TEXT.errNetwork); }
          }}
          onReclaim={() => setDialog('reclaim')}
          onLeave={() => setDialog('leave')}
          onNavigate={onNavigate ? navigateAndClose : null}
        />
      )}

      {dialog === 'create' && (
        <CreateDialog
          onClose={() => setDialog(null)}
          onBack={() => setDialog('hub')}
          copy={copy}
        />
      )}

      {dialog === 'join' && (
        <JoinDialog
          onClose={() => setDialog(null)}
          onBack={() => setDialog('hub')}
          initialCode={prefillCode || ''}
        />
      )}

      {dialog === 'reclaim' && (
        <ReclaimDialog
          onClose={() => setDialog(null)}
          onBack={() => setDialog('hub')}
        />
      )}

      {dialog === 'leave' && (
        <LeaveDialog
          onClose={() => setDialog(null)}
          onBack={() => setDialog('hub')}
          isGm={isGm}
        />
      )}
    </>
  );
}

const Note = ({ children }) => <p className="text-t12 text-[#6b5a4b] leading-relaxed">※ {children}</p>;
const ErrorLine = ({ text }) => (text ? <p className="text-t12 font-bold text-[#a63d40]" role="alert">{text}</p> : null);

function HubDisconnectedDialog({ onClose, onJoin, onCreate }) {
  return (
    <JRPGModal isOpen onClose={onClose} title={CLOUD_TEXT.hubTitle} maxWidth="max-w-md">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" data-testid="cloud-hub-idle">
        <button
          type="button"
          onClick={onJoin}
          data-testid="cloud-hub-join"
          className="flex flex-col items-start gap-2 rounded border-2 border-[#d6c7ab] bg-[#fffdf9] p-4 text-left transition-colors hover:border-[#8c3235] hover:bg-[#f4ebd9] cursor-pointer"
        >
          <GiVisoredHelm className="h-6 w-6 text-[#8c3235]" aria-hidden="true" />
          <span className="font-serif text-t16 font-bold text-[#2c221e]">{CLOUD_TEXT.hubJoin}</span>
          <span className="text-t12 text-[#6b5a4b]">{CLOUD_TEXT.hubJoinHint}</span>
        </button>

        <button
          type="button"
          onClick={onCreate}
          data-testid="cloud-hub-create"
          className="flex flex-col items-start gap-2 rounded border-2 border-[#d6c7ab] bg-[#fffdf9] p-4 text-left transition-colors hover:border-[#8c3235] hover:bg-[#f4ebd9] cursor-pointer"
        >
          <GiScrollQuill className="h-6 w-6 text-[#8c3235]" aria-hidden="true" />
          <span className="font-serif text-t16 font-bold text-[#2c221e]">{CLOUD_TEXT.hubCreate}</span>
          <span className="text-t12 text-[#6b5a4b]">{CLOUD_TEXT.hubCreateHint}</span>
        </button>
      </div>
    </JRPGModal>
  );
}

/** 隊伍卡上的小頭像：有圖用圖、沒圖用職業圖示、GM 沒拿卡戴冠。 */
function PartyPortrait({ char, isGm }) {
  const hasImg = char && char.avatar && (char.avatar.startsWith('http') || char.avatar.startsWith('data:'));
  if (hasImg) {
    return (
      <img
        src={char.avatar}
        alt=""
        aria-hidden="true"
        className="h-11 w-11 shrink-0 rounded border border-[#d6c7ab] object-cover object-top bg-[#f4ebd9]"
      />
    );
  }
  if (char) {
    return (
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-[#d6c7ab] bg-[#f4ebd9] text-[#76252d]">
        <GameIcon name={char.avatar || char.primaryClass || 'GiVisoredHelm'} className="h-6 w-6" aria-hidden="true" />
      </span>
    );
  }
  if (isGm) {
    return (
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-[#8c3235]/40 bg-[#f4ebd9] text-[#8c3235]">
        <GiLaurelCrown className="h-6 w-6" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-dashed border-[#d6c7ab] bg-[#fbf7ee] text-[#6b5a4b]">
      <GiVisoredHelm className="h-5 w-5 opacity-70" aria-hidden="true" />
    </span>
  );
}

function HubConnectedDialog({
  state,
  roster,
  ownerOf,
  inviteCode,
  copiedKey,
  initialHasOwnedChar,
  onClose,
  onCopy,
  onRotate,
  onReclaim,
  onLeave,
  onNavigate,
}) {
  const isGm = state.role === 'gm';
  const statusText = cloudStatusText(state);
  const statusDot = {
    synced: 'bg-signal-ok',
    syncing: 'bg-signal-ip',
    offline: 'bg-signal-accent',
  }[state.status] || 'bg-[#8a7a63]';

  const [busyId, setBusyId] = useState(null);
  const [openClaimCharId, setOpenClaimCharId] = useState(null);
  const [claimCodes, setClaimCodes] = useState({});

  const party = buildPartyView({
    members: state.members,
    roster,
    ownerOf,
    deviceId: state.deviceId,
  });

  // 尊重測試注入的 initialHasOwnedChar；生產端直接看 party 結果
  const myRow = party.rows.find((r) => r.isSelf);
  const myPrimaryChar = myRow?.characters[0] || null;
  const ownsAnyChar = initialHasOwnedChar !== null
    ? initialHasOwnedChar
    : Boolean(myPrimaryChar);

  const runAction = async (id, fn) => {
    setBusyId(id);
    try { await fn(); } catch (e) { cloud.notify(describeCloudError(e)); } finally { setBusyId(null); }
  };

  const toggleClaimCode = async (charId) => {
    if (openClaimCharId === charId) { setOpenClaimCharId(null); return; }
    setOpenClaimCharId(charId);
    if (!claimCodes[charId]) {
      try {
        const code = await cloud.getClaimCode(charId);
        setClaimCodes((prev) => ({ ...prev, [charId]: code }));
      } catch (e) {
        cloud.notify(CLOUD_TEXT.errNetwork);
      }
    }
  };

  return (
    <JRPGModal isOpen onClose={onClose} title={state.campaignName || '目前的團'} maxWidth="max-w-2xl">
      <div className="space-y-4" data-testid="cloud-hub-connected">
        {/* 頂部旅團抬頭列：身分・同步狀態・（GM）精簡邀請條 */}
        <div className="flex flex-col gap-2.5 rounded border border-[#d6c7ab] bg-[#f4ebd9]/70 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-[#fffdf9] border border-[#d6c7ab] px-2 py-0.5 text-t12 font-bold text-[#76252d]">
              {CLOUD_TEXT.role[state.role] || '成員'}
            </span>
            {statusText && (
              <span className="inline-flex items-center gap-1.5 text-t12 font-bold text-[#3c2415]" data-testid="cloud-hub-status">
                <span aria-hidden="true" className={`h-2 w-2 rounded-full ${statusDot}`} />
                <span>{statusText}</span>
              </span>
            )}
            {party.playerCount > 0 && (
              <span className="text-t12 text-[#6b5a4b]" data-testid="cloud-hub-ready-summary">
                · {CLOUD_TEXT.readySummary(party.readyPlayerCount, party.playerCount)}
              </span>
            )}
          </div>

          {isGm && (
            <div className="flex flex-wrap items-center gap-1.5" data-testid="cloud-hub-invite-box">
              <span className="rounded border border-[#d6c7ab] bg-[#fffdf9] px-2 py-1 font-mono text-t12 font-bold text-[#2c221e]" data-testid="cloud-hub-invite-code">
                {CLOUD_TEXT.menuInvite(inviteCode)}
              </span>
              <button
                type="button"
                disabled={!inviteCode}
                onClick={() => inviteCode && onCopy(inviteCode, 'code')}
                className="inline-flex items-center gap-1 rounded border border-[#d6c7ab] bg-[#fffdf9] px-2 py-1 text-t12 font-bold text-[#2c221e] hover:bg-[#f9f5eb] disabled:opacity-40 cursor-pointer"
              >
                {copiedKey === 'code' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{CLOUD_TEXT.menuCopyCode}</span>
              </button>
              <button
                type="button"
                disabled={!inviteCode}
                onClick={() => inviteCode && onCopy(buildInviteLink(window.location.href, inviteCode), 'link')}
                className="rounded border border-[#d6c7ab] bg-[#fffdf9] px-2 py-1 text-t12 font-bold text-[#2c221e] hover:bg-[#f9f5eb] disabled:opacity-40 cursor-pointer"
              >
                {CLOUD_TEXT.menuCopyLink}
              </button>
              <button
                type="button"
                onClick={onRotate}
                title={CLOUD_TEXT.menuRotate}
                className="inline-flex items-center gap-1 rounded px-2 py-1 text-t12 font-bold text-[#6b5a4b] hover:bg-[#f9f5eb] hover:text-[#2c221e] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{CLOUD_TEXT.menuRotate}</span>
              </button>
            </div>
          )}
        </div>

        {/* 主體：隊伍陣容卡片 */}
        <div className="space-y-2" data-testid="cloud-hub-members">
          <div className="flex items-center justify-between">
            <h4 className="flex items-center gap-1.5 font-serif text-t14 font-bold text-[#3c2415]">
              <GiThreeFriends className="h-4 w-4 text-[#8c3235]" aria-hidden="true" />
              <span>{CLOUD_TEXT.membersTitle}{party.rows.length > 0 ? `（${party.rows.length}）` : ''}</span>
            </h4>
          </div>

          {party.rows.length === 0 ? (
            <p className="rounded border border-dashed border-[#d6c7ab] bg-[#fffdf9] px-4 py-6 text-center text-t12 text-[#6b5a4b]">
              {CLOUD_TEXT.membersEmpty}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {party.rows.map((row) => {
                const primaryChar = row.characters[0] || null;
                const extraCount = Math.max(0, row.characters.length - 1);
                const charLabel = primaryChar
                  ? `${primaryChar.name}${primaryChar.level ? ` · Lv ${primaryChar.level}` : ''}${primaryChar.classText ? ` ${primaryChar.classText}` : ''}${extraCount > 0 ? ` +${extraCount}` : ''}`
                  : (row.role === 'gm' ? CLOUD_TEXT.gmRoleHint : CLOUD_TEXT.playerClaimHint);

                return (
                  <div
                    key={row.device}
                    data-testid={`party-row-${row.device}`}
                    className={`flex flex-col gap-2 rounded border p-3 transition-colors ${
                      row.isSelf
                        ? 'border-[#8c3235]/50 bg-[#fffdf9]'
                        : 'border-[#d6c7ab] bg-[#fffdf9]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PartyPortrait char={primaryChar} isGm={row.role === 'gm'} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="truncate text-t14 font-bold text-[#2c221e]">{row.displayName}</span>
                          {row.isSelf && (
                            <span className="rounded bg-[#a63d40] px-1.5 py-0.5 text-t10 font-bold text-[#fffdf9]">
                              {CLOUD_TEXT.youBadge}
                            </span>
                          )}
                          <span className="rounded bg-[#f4ebd9] px-1.5 py-0.5 text-t10 font-bold text-[#6b5a4b]">
                            {CLOUD_TEXT.role[row.role]}
                          </span>
                        </div>
                        <p className={`mt-0.5 truncate text-t12 ${primaryChar ? 'text-[#3c2415] font-medium' : 'text-[#6b5a4b]'}`}>
                          {charLabel}
                        </p>
                      </div>
                    </div>

                    {/* 卡片內直達操作（無動作時不畫多餘底線） */}
                    {primaryChar && (onNavigate || row.isSelf || isGm) && (
                      <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-[#e8dcc4] pt-2">
                        {onNavigate && (
                          <button
                            type="button"
                            onClick={() => onNavigate({ chapter: 'character', view: 'play', charId: primaryChar.id })}
                            data-testid={`party-open-${primaryChar.id}`}
                            className="inline-flex items-center gap-1 rounded border border-[#d6c7ab] bg-[#fbf7ee] px-2 py-1 text-t12 font-bold text-[#3c2415] hover:bg-[#f4ebd9] cursor-pointer"
                          >
                            <Play className="h-3 w-3" aria-hidden="true" />
                            <span>{row.isSelf ? CLOUD_TEXT.goPlay : CLOUD_TEXT.goViewChar}</span>
                          </button>
                        )}

                        {row.isSelf && (
                          <button
                            type="button"
                            aria-expanded={openClaimCharId === primaryChar.id}
                            onClick={() => toggleClaimCode(primaryChar.id)}
                            data-testid={`party-claimcode-toggle-${primaryChar.id}`}
                            className="rounded border border-[#d6c7ab] bg-[#fffdf9] px-2 py-1 text-t12 font-bold text-[#6b5a4b] hover:bg-[#f4ebd9] cursor-pointer"
                          >
                            {CLOUD_TEXT.claimCodeToggle}
                          </button>
                        )}

                        {isGm && (
                          <select
                            value=""
                            disabled={busyId === primaryChar.id}
                            aria-label={CLOUD_TEXT.assign}
                            onChange={(e) => {
                              const v = e.target.value;
                              if (v !== '') runAction(primaryChar.id, () => cloud.assignCharacter(primaryChar.id, v === '-' ? '' : v));
                            }}
                            className="rounded border border-[#d6c7ab] bg-[#fffdf9] px-1.5 py-1 text-t12 text-[#3c2415]"
                          >
                            <option value="">{CLOUD_TEXT.assign}</option>
                            {party.rows.map((m) => (
                              <option key={m.device} value={m.device}>{m.displayName}</option>
                            ))}
                            <option value="-">{CLOUD_TEXT.unassignOption}</option>
                          </select>
                        )}
                      </div>
                    )}

                    {row.isSelf && primaryChar && openClaimCharId === primaryChar.id && (
                      <p className="rounded bg-[#f9f5eb] px-2.5 py-1.5 text-t12 text-[#6b5a4b]" data-testid={`party-claimcode-${primaryChar.id}`}>
                        <span className="font-mono font-bold text-[#2c221e]">
                          {CLOUD_TEXT.claimCodeLine(claimCodes[primaryChar.id] || '……')}
                        </span>{' '}
                        <span>{CLOUD_TEXT.claimCodeHint}</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 玩家尚未認領角色的極短提示 */}
        {!isGm && !ownsAnyChar && (
          <p className="rounded border border-[#e8dcc4] bg-[#f9f5eb] px-3 py-2 text-t12 font-bold text-[#76252d]" data-testid="cloud-hub-claim-hint">
            ※ {party.claimable.length > 0 ? '下方有待認領角色，點「認領」即可入隊' : '到角色卡認領你的角色'}
          </p>
        )}

        {/* 待認領角色（空著的隊伍槽位）：玩家原地一鍵認領／GM 直接指派 */}
        {party.claimable.length > 0 && (
          <div className="space-y-2" data-testid="cloud-hub-claimable">
            <h4 className="flex items-center gap-1.5 font-serif text-t14 font-bold text-[#6b5a4b]">
              <GiScrollUnfurled className="h-4 w-4 text-[#8c3235]" aria-hidden="true" />
              <span>{CLOUD_TEXT.claimableTitle}（{party.claimable.length}）</span>
            </h4>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {party.claimable.map((ch) => (
                <div
                  key={ch.id}
                  data-testid={`claimable-card-${ch.id}`}
                  className="flex items-center justify-between gap-2 rounded border border-dashed border-[#d6c7ab] bg-[#fbf7ee] p-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PartyPortrait char={ch} isGm={false} />
                    <div className="min-w-0">
                      <p className="truncate text-t14 font-bold text-[#2c221e]">{ch.name}</p>
                      <p className="truncate text-t12 text-[#6b5a4b]">
                        {ch.level ? `Lv ${ch.level}` : CLOUD_TEXT.unassignedSlot}
                        {ch.classText ? ` · ${ch.classText}` : ''}
                      </p>
                    </div>
                  </div>
                  {isGm ? (
                    <select
                      value=""
                      disabled={busyId === ch.id}
                      aria-label={CLOUD_TEXT.assignPlaceholder}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v) runAction(ch.id, () => cloud.assignCharacter(ch.id, v));
                      }}
                      className="shrink-0 rounded border border-[#d6c7ab] bg-[#fffdf9] px-1.5 py-1 text-t12 text-[#3c2415]"
                    >
                      <option value="">{CLOUD_TEXT.assignPlaceholder}</option>
                      {party.rows.map((m) => (
                        <option key={m.device} value={m.device}>{m.displayName}</option>
                      ))}
                    </select>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === ch.id}
                      onClick={() => runAction(ch.id, () => cloud.claimCharacter(ch.id))}
                      data-testid={`hub-claim-${ch.id}`}
                      className="shrink-0 rounded bg-[#a63d40] px-3 py-1.5 text-t12 font-bold text-[#fffdf9] hover:bg-[#8c3235] disabled:opacity-50 cursor-pointer"
                    >
                      {CLOUD_TEXT.claim}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 底部操作列：清楚出路 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e8dcc4] pt-3">
          <div className="flex items-center gap-2 flex-wrap">
            {!isGm && (
              <button
                type="button"
                onClick={onReclaim}
                data-testid="cloud-hub-reclaim"
                className="rounded border border-[#d6c7ab] bg-[#fffdf9] px-2.5 py-1.5 text-t12 font-bold text-[#3c2415] hover:bg-[#f4ebd9] cursor-pointer"
              >
                {CLOUD_TEXT.menuReclaim}
              </button>
            )}
            <button
              type="button"
              onClick={onLeave}
              data-testid="cloud-hub-leave"
              className="rounded px-2.5 py-1.5 text-t12 font-bold text-[#a63d40] hover:bg-[#f9f5eb] cursor-pointer"
            >
              {CLOUD_TEXT.menuLeave}
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onNavigate && isGm && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate({ chapter: 'character' })}
                  className="inline-flex items-center gap-1.5 rounded border border-[#d6c7ab] bg-[#fffdf9] px-3 py-1.5 text-t12 font-bold text-[#3c2415] hover:bg-[#f4ebd9] cursor-pointer"
                >
                  <GiVisoredHelm className="h-4 w-4 text-[#8c3235]" aria-hidden="true" />
                  <span>{CLOUD_TEXT.goRoster}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ chapter: 'combat' })}
                  className="inline-flex items-center gap-1.5 rounded bg-[#a63d40] px-3 py-1.5 text-t12 font-bold text-[#fffdf9] hover:bg-[#8c3235] cursor-pointer"
                >
                  <GiCrossedSwords className="h-4 w-4" aria-hidden="true" />
                  <span>{CLOUD_TEXT.goCombat}</span>
                </button>
              </>
            )}
            {onNavigate && !isGm && (
              <button
                type="button"
                onClick={() => (myPrimaryChar
                  ? onNavigate({ chapter: 'character', view: 'play', charId: myPrimaryChar.id })
                  : onNavigate({ chapter: 'character' }))}
                className="inline-flex items-center gap-1.5 rounded bg-[#a63d40] px-3 py-1.5 text-t12 font-bold text-[#fffdf9] hover:bg-[#8c3235] cursor-pointer"
              >
                <GiVisoredHelm className="h-4 w-4" aria-hidden="true" />
                <span>{myPrimaryChar ? CLOUD_TEXT.goMyChar : CLOUD_TEXT.goRoster}</span>
              </button>
            )}
            {!onNavigate && (
              <JRPGButton variant="secondary" size="sm" onClick={onClose}>
                {CLOUD_TEXT.ok}
              </JRPGButton>
            )}
          </div>
        </div>
      </div>
    </JRPGModal>
  );
}

function CreateDialog({ onClose, onBack, copy }) {
  const [name, setName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [gmKey, setGmKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [doneCode, setDoneCode] = useState(null);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      setDoneCode(await cloud.createCampaign({ name: name.trim(), gmKey: gmKey.trim(), displayName: displayName.trim() }));
    } catch (e) {
      if (e && e.status === 403) setShowKey(true);
      setError(describeCloudError(e, 'create'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <JRPGModal isOpen onClose={onClose} title={CLOUD_TEXT.createTitle} maxWidth="max-w-md">
      <div className="space-y-3" data-testid="cloud-create-dialog">
        {doneCode ? (
          <>
            <p className="text-t14 font-bold text-[#2c221e]" data-testid="cloud-create-done">
              {CLOUD_TEXT.createDone(doneCode)}
            </p>
            <div className="flex justify-end gap-2">
              <JRPGButton variant="secondary" onClick={() => copy(buildInviteLink(window.location.href, doneCode), 'done')}>
                {CLOUD_TEXT.menuCopyLink}
              </JRPGButton>
              <JRPGButton onClick={onClose}>{CLOUD_TEXT.ok}</JRPGButton>
            </div>
          </>
        ) : (
          <>
            <JRPGInput
              label={CLOUD_TEXT.createName}
              value={name}
              onChange={(e) => setName(e.target.value)}
              data-testid="cloud-create-name"
            />
            <JRPGInput
              label={CLOUD_TEXT.createDisplayName}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={CLOUD_TEXT.createDisplayPlaceholder}
              data-testid="cloud-create-display"
            />

            <div>
              <button
                type="button"
                aria-expanded={showKey}
                onClick={() => setShowKey((v) => !v)}
                data-testid="cloud-create-key-toggle"
                className="inline-flex items-center gap-1 text-t12 font-bold text-[#6b5a4b] hover:text-[#2c221e] cursor-pointer"
              >
                {showKey ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                <span>{CLOUD_TEXT.createGmKeyToggle}</span>
              </button>
              {showKey && (
                <div className="mt-2">
                  <JRPGInput
                    label={CLOUD_TEXT.createGmKey}
                    value={gmKey}
                    onChange={(e) => setGmKey(e.target.value)}
                    placeholder={CLOUD_TEXT.createGmKeyHint}
                    data-testid="cloud-create-key"
                  />
                </div>
              )}
            </div>

            <Note>{CLOUD_TEXT.createNote}</Note>
            <ErrorLine text={error} />
            <div className="flex justify-end gap-2">
              <JRPGButton variant="secondary" onClick={onBack}>{CLOUD_TEXT.back}</JRPGButton>
              <JRPGButton
                onClick={submit}
                disabled={busy || !name.trim()}
                data-testid="cloud-create-submit"
              >
                {CLOUD_TEXT.createSubmit}
              </JRPGButton>
            </div>
          </>
        )}
      </div>
    </JRPGModal>
  );
}

function JoinDialog({ onClose, onBack, initialCode }) {
  const [code, setCode] = useState(initialCode);
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await cloud.joinCampaign({ inviteCode: code.trim(), displayName: displayName.trim() });
      onClose();
    } catch (e) {
      setError(describeCloudError(e, 'join'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <JRPGModal isOpen onClose={onClose} title={CLOUD_TEXT.joinTitle} maxWidth="max-w-md">
      <div className="space-y-3" data-testid="cloud-join-dialog">
        <JRPGInput
          label={CLOUD_TEXT.joinCode}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          data-testid="cloud-join-code"
        />
        <JRPGInput
          label={CLOUD_TEXT.joinDisplayName}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder={CLOUD_TEXT.joinDisplayPlaceholder}
          data-testid="cloud-join-display"
        />
        <Note>{CLOUD_TEXT.joinNote}</Note>
        <ErrorLine text={error} />
        <div className="flex justify-end gap-2">
          <JRPGButton variant="secondary" onClick={onBack}>{CLOUD_TEXT.back}</JRPGButton>
          <JRPGButton
            onClick={submit}
            disabled={busy || !code.trim()}
            data-testid="cloud-join-submit"
          >
            {CLOUD_TEXT.joinSubmit}
          </JRPGButton>
        </div>
      </div>
    </JRPGModal>
  );
}

function ReclaimDialog({ onClose, onBack }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await cloud.reclaimCharacter(code.trim());
      onClose();
    } catch (e) {
      setError(describeCloudError(e, 'reclaim'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <JRPGModal isOpen onClose={onClose} title={CLOUD_TEXT.reclaimTitle} maxWidth="max-w-md">
      <div className="space-y-3" data-testid="cloud-reclaim-dialog">
        <JRPGInput
          label={CLOUD_TEXT.reclaimCode}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          data-testid="cloud-reclaim-code"
        />
        <ErrorLine text={error} />
        <div className="flex justify-end gap-2">
          <JRPGButton variant="secondary" onClick={onBack}>{CLOUD_TEXT.back}</JRPGButton>
          <JRPGButton
            onClick={submit}
            disabled={busy || !code.trim()}
            data-testid="cloud-reclaim-submit"
          >
            {CLOUD_TEXT.reclaimSubmit}
          </JRPGButton>
        </div>
      </div>
    </JRPGModal>
  );
}

function LeaveDialog({ onClose, onBack, isGm }) {
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      await cloud.leaveCampaign({ removeMembership: !isGm });
    } finally {
      setBusy(false);
      onClose();
    }
  };
  return (
    <JRPGModal isOpen onClose={onClose} title={CLOUD_TEXT.menuLeave} maxWidth="max-w-md">
      <div className="space-y-3" data-testid="cloud-leave-dialog">
        <p className="text-t14 text-[#2c221e] leading-relaxed">
          {isGm ? CLOUD_TEXT.leaveConfirmGm : CLOUD_TEXT.leaveConfirmPlayer}
        </p>
        <div className="flex justify-end gap-2">
          <JRPGButton variant="secondary" onClick={onBack}>{CLOUD_TEXT.cancel}</JRPGButton>
          <JRPGButton onClick={submit} disabled={busy} data-testid="cloud-leave-submit">
            {CLOUD_TEXT.leaveSubmit}
          </JRPGButton>
        </div>
      </div>
    </JRPGModal>
  );
}
