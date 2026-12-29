import React, { useEffect, useState } from 'react';
import { GiThreeFriends } from 'react-icons/gi';
import MenuButton from '../ui/MenuButton';
import JRPGModal from '../ui/JRPGModal';
import { JRPGInput } from '../ui/JRPGInput';
import JRPGButton from '../ui/JRPGButton';
import { cloud } from '../../data/cloudController';
import { useCloud } from '../../data/useCloud';
import {
  CLOUD_TEXT, cloudStatusText, buildCloudMenuItems, describeCloudError, buildInviteLink, readInviteFromUrl,
} from '../../utils/cloudMenu';

/**
 * 右上角「聯機 ▾」（2026-12-09，用字經使用者確認）：建團、加入、取回角色卡、離開。
 * 封面與章節標頭共用這一份，緊挨著「存檔」。
 * `initialDialog`／`initialState` 只給 SSR 測試注入；生產端不傳，行為不變。
 */
export default function CloudMenu({
  buttonClassName, buttonStyle, iconStyle, hideLabelBelow = '', initialDialog = null, initialState = null,
}) {
  const live = useCloud();
  const state = initialState || live;
  const [dialog, setDialog] = useState(initialDialog);
  const [inviteCode, setInviteCode] = useState(null);

  // 打開邀請連結（?join=XXXX）就直接跳出加入視窗，邀請碼已填好；讀完把參數拿掉，重新整理不會再跳。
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

  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); cloud.notify(CLOUD_TEXT.copied); } catch (e) { /* 瀏覽器不給複製就算了 */ }
  };

  const items = buildCloudMenuItems({
    state,
    inviteCode,
    on: {
      create: () => setDialog('create'),
      join: () => setDialog('join'),
      reclaim: () => setDialog('reclaim'),
      copyInvite: () => inviteCode && copy(inviteCode),
      copyLink: () => inviteCode && copy(buildInviteLink(window.location.href, inviteCode)),
      rotate: async () => { try { setInviteCode(await cloud.rotateInviteCode()); } catch (e) { cloud.notify(CLOUD_TEXT.errNetwork); } },
      leave: () => setDialog('leave'),
    },
  });

  return (
    <>
      <MenuButton
        testId="cloud-menu"
        label={state.campaignId ? CLOUD_TEXT.buttonInCampaign(state.campaignName) : CLOUD_TEXT.button}
        badge={cloudStatusText(state)}
        icon={GiThreeFriends}
        items={items}
        title={state.campaignId ? `${state.campaignName}（${state.role === 'gm' ? 'GM' : '玩家'}）` : '聯機跑團'}
        onOpenChange={async (open) => {
          if (open && state.role === 'gm') {
            try { setInviteCode(await cloud.getInviteCode()); } catch (e) { setInviteCode(null); }
          }
        }}
        buttonClassName={buttonClassName}
        buttonStyle={buttonStyle}
        iconStyle={iconStyle}
        hideLabelBelow={hideLabelBelow}
      />
      {dialog === 'create' && <CreateDialog onClose={() => setDialog(null)} copy={copy} />}
      {dialog === 'join' && <JoinDialog onClose={() => setDialog(null)} initialCode={prefillCode || ''} />}
      {dialog === 'reclaim' && <ReclaimDialog onClose={() => setDialog(null)} />}
      {dialog === 'leave' && <LeaveDialog onClose={() => setDialog(null)} isGm={state.role === 'gm'} />}
    </>
  );
}

const Note = ({ children }) => <p className="text-t12 text-[#6b5a4b] leading-relaxed">※ {children}</p>;
const ErrorLine = ({ text }) => (text ? <p className="text-t12 font-bold text-[#a63d40]" role="alert">{text}</p> : null);

function CreateDialog({ onClose, copy }) {
  const [name, setName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [gmKey, setGmKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [doneCode, setDoneCode] = useState(null);

  const submit = async () => {
    setBusy(true); setError('');
    try {
      setDoneCode(await cloud.createCampaign({ name: name.trim(), gmKey: gmKey.trim(), displayName: displayName.trim() }));
    } catch (e) {
      setError(describeCloudError(e, 'create'));
    } finally { setBusy(false); }
  };

  return (
    <JRPGModal isOpen onClose={onClose} title={CLOUD_TEXT.createTitle} maxWidth="max-w-md">
      <div className="space-y-3" data-testid="cloud-create-dialog">
        {doneCode ? (
          <>
            <p className="text-t14 font-bold text-[#2c221e]" data-testid="cloud-create-done">{CLOUD_TEXT.createDone(doneCode)}</p>
            <div className="flex gap-2 justify-end">
              <JRPGButton variant="secondary" onClick={() => copy(buildInviteLink(window.location.href, doneCode))}>{CLOUD_TEXT.menuCopyLink}</JRPGButton>
              <JRPGButton onClick={onClose}>{CLOUD_TEXT.ok}</JRPGButton>
            </div>
          </>
        ) : (
          <>
            <JRPGInput label={CLOUD_TEXT.createName} value={name} onChange={(e) => setName(e.target.value)} data-testid="cloud-create-name" />
            <JRPGInput label={CLOUD_TEXT.createDisplayName} value={displayName} onChange={(e) => setDisplayName(e.target.value)} data-testid="cloud-create-display" />
            <JRPGInput label={CLOUD_TEXT.createGmKey} value={gmKey} onChange={(e) => setGmKey(e.target.value)} placeholder={CLOUD_TEXT.createGmKeyHint} data-testid="cloud-create-key" />
            <Note>{CLOUD_TEXT.createNote}</Note>
            <ErrorLine text={error} />
            <div className="flex gap-2 justify-end">
              <JRPGButton variant="secondary" onClick={onClose}>{CLOUD_TEXT.cancel}</JRPGButton>
              <JRPGButton onClick={submit} disabled={busy || !name.trim() || !gmKey.trim()} data-testid="cloud-create-submit">{CLOUD_TEXT.createSubmit}</JRPGButton>
            </div>
          </>
        )}
      </div>
    </JRPGModal>
  );
}

function JoinDialog({ onClose, initialCode }) {
  const [code, setCode] = useState(initialCode);
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setBusy(true); setError('');
    try {
      await cloud.joinCampaign({ inviteCode: code.trim(), displayName: displayName.trim() });
      onClose();
    } catch (e) {
      setError(describeCloudError(e, 'join'));
    } finally { setBusy(false); }
  };

  return (
    <JRPGModal isOpen onClose={onClose} title={CLOUD_TEXT.joinTitle} maxWidth="max-w-md">
      <div className="space-y-3" data-testid="cloud-join-dialog">
        <JRPGInput label={CLOUD_TEXT.joinCode} value={code} onChange={(e) => setCode(e.target.value)} placeholder="輸入 GM 給的邀請碼" data-testid="cloud-join-code" />
        <JRPGInput label={CLOUD_TEXT.joinDisplayName} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="例如：小明（給隊友辨認用）" data-testid="cloud-join-display" />
        <Note>{CLOUD_TEXT.joinNote}</Note>
        <ErrorLine text={error} />
        <div className="flex gap-2 justify-end">
          <JRPGButton variant="secondary" onClick={onClose}>{CLOUD_TEXT.cancel}</JRPGButton>
          <JRPGButton onClick={submit} disabled={busy || !code.trim()} data-testid="cloud-join-submit">{CLOUD_TEXT.joinSubmit}</JRPGButton>
        </div>
      </div>
    </JRPGModal>
  );
}

function ReclaimDialog({ onClose }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setBusy(true); setError('');
    try {
      await cloud.reclaimCharacter(code.trim());
      onClose();
    } catch (e) {
      setError(describeCloudError(e, 'reclaim'));
    } finally { setBusy(false); }
  };

  return (
    <JRPGModal isOpen onClose={onClose} title={CLOUD_TEXT.reclaimTitle} maxWidth="max-w-md">
      <div className="space-y-3" data-testid="cloud-reclaim-dialog">
        <JRPGInput label={CLOUD_TEXT.reclaimCode} value={code} onChange={(e) => setCode(e.target.value)} data-testid="cloud-reclaim-code" />
        <ErrorLine text={error} />
        <div className="flex gap-2 justify-end">
          <JRPGButton variant="secondary" onClick={onClose}>{CLOUD_TEXT.cancel}</JRPGButton>
          <JRPGButton onClick={submit} disabled={busy || !code.trim()} data-testid="cloud-reclaim-submit">{CLOUD_TEXT.reclaimSubmit}</JRPGButton>
        </div>
      </div>
    </JRPGModal>
  );
}

function LeaveDialog({ onClose, isGm }) {
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try { await cloud.leaveCampaign({ removeMembership: !isGm }); } finally { setBusy(false); onClose(); }
  };
  return (
    <JRPGModal isOpen onClose={onClose} title={CLOUD_TEXT.menuLeave} maxWidth="max-w-md">
      <div className="space-y-3" data-testid="cloud-leave-dialog">
        <p className="text-t14 text-[#2c221e] leading-relaxed">{isGm ? CLOUD_TEXT.leaveConfirmGm : CLOUD_TEXT.leaveConfirmPlayer}</p>
        <div className="flex gap-2 justify-end">
          <JRPGButton variant="secondary" onClick={onClose}>{CLOUD_TEXT.cancel}</JRPGButton>
          <JRPGButton onClick={submit} disabled={busy} data-testid="cloud-leave-submit">{CLOUD_TEXT.leaveSubmit}</JRPGButton>
        </div>
      </div>
    </JRPGModal>
  );
}
