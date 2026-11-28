/**
 * 規則索引通用表格的分組純函式（零副作用、不依賴 React）。
 *
 * 解決問題：
 * 在「魔法種子一覽（43 列＝20 顆種子）」與「元素源泉與祈喚（20 列＝5 種源泉）」等 3 欄以上表格中，
 * 若每一列都重複印出首欄名稱並畫上相同粗細的實線，讀者會誤以為有 43 個獨立項目，且視覺雜亂。
 *
 * 將連續同名首欄（col[0]）收攏為同一組後：
 * - 首欄可用 `rowSpan` 只顯示一次名稱；
 * - 不同項目之間用重實線＋整組交錯底色切分，同一項目內部子階段改用細虛線。
 */
export function groupCodexTableRows(columns, rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return { hasMultiRowGroups: false, groups: [] };
  }
  const canGroup = Array.isArray(columns) && columns.length >= 3;
  const groups = [];

  for (const row of rows) {
    const head = String(row?.[0] ?? '').trim();
    const prev = groups[groups.length - 1];
    if (canGroup && head && prev && prev.head === head) {
      prev.rows.push(row);
    } else {
      groups.push({ head, rows: [row] });
    }
  }

  const hasMultiRowGroups = groups.some((g) => g.rows.length > 1);
  return { hasMultiRowGroups, groups };
}
