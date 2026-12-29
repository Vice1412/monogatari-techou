/**
 * 跑團畫面頂部選單項目（2026-12-29 P1 整併）。
 * 抽成純資料是為了測得到：項目順序、用字、哪個項目呼叫哪個範圍，
 * 都藏在 onClick 裡的話 SSR 看不到。
 */

/** 「結束…」：三種時間點結束，清掉只持續到那時候的效果。scope 值沿用 handleResetScope 的既有代號。 */
export const END_SCOPE_ENTRIES = [
  { scope: 'scene', label: '場景結束', desc: '清掉只持續到這個場景的效果' },
  { scope: 'rest', label: '休息結束', desc: '清掉只持續到這次休息的效果' },
  { scope: 'chapter', label: '章節結束', desc: '清掉只持續到這個章節的效果' }
];

export const buildEndScopeItems = (onResetScope) => END_SCOPE_ENTRIES.map((e) => ({
  key: e.scope,
  testId: `reset-scope-${e.scope}`,
  label: e.label,
  desc: e.desc,
  onSelect: () => onResetScope(e.scope)
}));

/**
 * 「更多 ▾」：管理動作＋（若有傳 onResetScope）三種「結束」重置範圍。
 * 沒有履歷入口（onOpenLog 未傳）時不列「履歷」；唯讀模式（onEdit 為 null）時不列「編輯」與重置項。
 */
export const buildMoreItems = ({ onEdit, onOpenLog = null, onPreview, onResetScope = null }) => [
  ...(onEdit ? [{ key: 'edit', testId: 'hud-more-edit', label: '編輯', onSelect: onEdit }] : []),
  ...(onOpenLog ? [{ key: 'log', testId: 'hud-more-log', label: '履歷', onSelect: onOpenLog }] : []),
  { key: 'preview', testId: 'hud-more-preview', label: '預覽與列印', onSelect: onPreview },
  ...(onResetScope
    ? [{ divider: true, key: 'd-end' }, ...buildEndScopeItems(onResetScope)]
    : [])
];
