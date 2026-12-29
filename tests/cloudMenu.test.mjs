/**
 * 聯機介面護欄（2026-12-09）：選單項目、提示條文字、名冊標籤、邀請連結、彈窗渲染。
 * 文字是使用者「照預覽」確認過的；這裡守的是「誰看到什麼」別被改壞。
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CLOUD_TEXT, cloudStatusText, buildCloudMenuItems, describeCloudEvent, describeCloudError,
  ownerTag, buildInviteLink, readInviteFromUrl,
} from '../src/utils/cloudMenu.js';
import { STORAGE_KEYS } from '../src/data/keys.js';
import CloudMenu from '../src/components/book/CloudMenu.jsx';
import CloudToast from '../src/components/ui/CloudToast.jsx';

let pass = 0; let fail = 0;
const check = (name, ok, info = '') => { if (ok) { pass += 1; console.log(`PASS ${name}`); } else { fail += 1; console.log(`FAIL ${name} ${info}`); } };
const noop = () => {};
const on = { create: noop, join: noop, reclaim: noop, copyInvite: noop, copyLink: noop, rotate: noop, leave: noop };
const keys = (items) => items.filter((i) => !i.divider).map((i) => i.key).join(',');

// A. 選單：沒連團／GM／玩家各看到什麼
check('A1 沒連團：建團、加入', keys(buildCloudMenuItems({ state: { campaignId: null }, on })) === 'create,join');
check('A2 GM：房間資訊、邀請碼、複製連結、重設、離開', keys(buildCloudMenuItems({ state: { campaignId: 'c', role: 'gm' }, inviteCode: 'ABCD', on })) === 'info,invite,link,rotate,leave');
check('A3 玩家：房間資訊、取回、離開（看不到邀請碼）', keys(buildCloudMenuItems({ state: { campaignId: 'c', role: 'player' }, on })) === 'info,reclaim,leave');
check('A4 GM 邀請碼還沒拿到時複製鈕停用', buildCloudMenuItems({ state: { campaignId: 'c', role: 'gm' }, inviteCode: null, on }).find((i) => i.key === 'link').disabled === true);
check('A5 GM 選單顯示房間身分與邀請碼', (() => {
  const items = buildCloudMenuItems({ state: { campaignId: 'c', campaignName: '測試團', role: 'gm' }, inviteCode: 'K7QX', on });
  return items[0].key === 'info' && items[0].label === '測試團' && items[0].desc === '身分：GM' && items.find((i) => i.key === 'invite')?.label === '邀請碼：K7QX';
})());

// B. 狀態小字
check('B1 沒連團不顯示狀態', cloudStatusText({ campaignId: null, status: 'synced' }) === '');
check('B2 離線字樣', cloudStatusText({ campaignId: 'c', status: 'offline' }) === '離線（連上後補傳）');

// C. 提示條
const R = STORAGE_KEYS.characterRoster; const C = STORAGE_KEYS.activeCombat;
check('C1 改別人的卡被退回', describeCloudEvent({ type: 'rejected', key: R, status: 403 }) === '這張卡不是你的，改動已退回');
check('C2 卡太大', describeCloudEvent({ type: 'rejected', key: R, status: 400 }).startsWith('這張卡太大'));
check('C3 戰鬥（B 裁定）', describeCloudEvent({ type: 'rejected', key: C }) === '戰鬥輪次只能改你自己角色的數值，其他改動已退回');
check('C4 角色卡衝突', describeCloudEvent({ type: 'conflict', key: R }) === '別人剛改了這張卡，已換成最新內容');
check('C5 其他資料衝突不說成「這張卡」', !describeCloudEvent({ type: 'conflict', key: C }).includes('這張卡'));
check('C6 狀態事件不出提示', describeCloudEvent({ type: 'status' }) === null);
check('C7 一般通知照字顯示', describeCloudEvent({ type: 'notice', text: CLOUD_TEXT.copied }) === '已複製');

// D. 錯誤字
check('D1 邀請碼錯', describeCloudError({ status: 404 }, 'join') === '邀請碼不對');
check('D2 GM 金鑰錯', describeCloudError({ status: 403 }, 'create') === 'GM 金鑰不對');
check('D3 斷線', describeCloudError(new TypeError('fetch failed'), 'join') === '連不上伺服器，請稍後再試');

// E. 名冊標籤
const members = [{ device: 'd1', display_name: '小莫' }, { device: 'd2', display_name: '' }];
check('E1 還沒同步上去不顯示', ownerTag({ owner: null, deviceId: 'd1', members }) === null);
check('E2 無主＝可認領', ownerTag({ owner: '', deviceId: 'd1', members }).kind === 'claimable');
check('E3 自己的＝我的', ownerTag({ owner: 'd1', deviceId: 'd1', members }).label === '我的');
check('E4 別人的顯示稱呼', ownerTag({ owner: 'd1', deviceId: 'd9', members }).label === '小莫的');
check('E5 沒填稱呼的團員', ownerTag({ owner: 'd2', deviceId: 'd1', members }).label === '其他玩家的');

// F. 邀請連結
const link = buildInviteLink('https://vice1412.github.io/monogatari-techou/?x=1#/sheet', 'K7QX');
check('F1 連結去掉舊參數與 hash', link === 'https://vice1412.github.io/monogatari-techou/?join=K7QX', link);
check('F2 讀得回邀請碼', readInviteFromUrl('?join=K7QX') === 'K7QX' && readInviteFromUrl('?a=1&join=AB%2BC') === 'AB+C');
check('F3 沒有就 null', readInviteFromUrl('?a=1') === null);

// G. 渲染：彈窗與提示條
const html = (el) => renderToStaticMarkup(el);
const idle = { campaignId: null, status: 'idle', members: [] };
const create = html(React.createElement(CloudMenu, { initialState: idle, initialDialog: 'create' }));
check('G1 建團彈窗有三個欄位與說明', ['團名', '你的稱呼', 'GM 金鑰', '初始內容'].every((t) => create.includes(t)));
const join = html(React.createElement(CloudMenu, { initialState: idle, initialDialog: 'join' }));
check('G2 加入彈窗說明原資料會收起來', join.includes('離開團時放回'));
const leaveP = html(React.createElement(CloudMenu, { initialState: { campaignId: 'c', role: 'player', status: 'synced', members: [] }, initialDialog: 'leave' }));
check('G3 玩家離開確認', leaveP.includes('畫面會換回加入前的資料'));
const btn = html(React.createElement(CloudMenu, { initialState: { campaignId: 'c', campaignName: '星落之城', role: 'gm', status: 'synced', members: [] } }));
check('G4 按鈕顯示團名與狀態', btn.includes('聯機：星落之城') && btn.includes('已同步'));
check('G5 提示條', html(React.createElement(CloudToast, { initialEvent: { type: 'rejected', key: R, status: 403, at: 1 } })).includes('這張卡不是你的'));

console.log(`\ncloudMenu: ${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
