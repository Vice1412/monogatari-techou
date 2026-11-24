/**
 * 職業選擇器（ClassPickerModal）的手冊篩選純邏輯。
 *
 * 為什麼拆成純函式：
 * 舊寫法把「彈窗內清單篩選」直接綁成「逐本開關 character.enabledSourcebooks」，
 * 導致兩個體驗缺陷：
 *   1. 預設五本書全亮時，點「全部」仍是全開 → 完全沒反應；
 *   2. 想只看其中一本書時，點那本書反而把它關掉，被迫把另外四本一個一個按掉；
 *   3. 關掉某本書時，該書已配點的草稿會從 `availableClasses` 消失而被吃掉。
 *
 * 改為「視圖層單選篩選＋全開狀態同步」：
 *   - 預設顯示全部開放手冊（只有「全部」鈕亮起，避免六顆全亮的誤導）；
 *   - 點任一本允許的手冊 → 一次點擊直接只看該手冊；
 *   - 再點同一本或點「全部」→ 回到全部開放手冊；
 *   - 切換篩選不更動已選職業草稿，跨手冊配點一次確定全部寫入。
 */

export const ALL_BOOK_FILTER = 'all';

/**
 * 判斷某個職業條目是否符合當前手冊篩選。
 *
 * @param {string} itemBookKey - 職業所屬手冊 key（例如 'core'、'highFantasy'、'playtest'）
 * @param {string} bookFilter - ALL_BOOK_FILTER 或單一手冊 key
 * @returns {boolean}
 */
export const matchesBookFilter = (itemBookKey, bookFilter = ALL_BOOK_FILTER) => {
  if (!bookFilter || bookFilter === ALL_BOOK_FILTER) return true;
  return itemBookKey === bookFilter;
};

/**
 * 計算上排手冊篩選按鈕的亮起狀態。
 *
 * @param {object} params
 * @param {string[]} params.enabledBooks - 角色目前啟用的手冊 key
 * @param {string[]} params.allowedBooks - 本團規則允許的手冊 key
 * @param {string} params.bookFilter - 彈窗當前篩選值（'all' 或某本手冊 key）
 * @param {string[]} params.bookKeys - 上排展示的非公測手冊清單
 * @returns {{
 *   allowedManualBooks: string[],
 *   allAllowedEnabled: boolean,
 *   isAllActive: boolean,
 *   activeBookKeys: string[]
 * }}
 */
export const resolveBookFilterDisplay = ({
  enabledBooks = [],
  allowedBooks = [],
  bookFilter = ALL_BOOK_FILTER,
  bookKeys = []
}) => {
  const allowedSet = new Set(allowedBooks);
  const enabledSet = new Set(enabledBooks);
  const allowedManualBooks = bookKeys.filter((k) => allowedSet.has(k));
  const allAllowedEnabled =
    allowedManualBooks.length > 0 &&
    allowedManualBooks.every((k) => enabledSet.has(k));

  if (bookFilter && bookFilter !== ALL_BOOK_FILTER) {
    return {
      allowedManualBooks,
      allAllowedEnabled,
      isAllActive: false,
      activeBookKeys: [bookFilter]
    };
  }

  // 未指定單本篩選（'all'）：
  // - 若全部允許的手冊都已開啟 → 只亮「全部」，讓單本書按鈕保持未選中，一眼看出點哪本就能單獨篩選；
  // - 若外層只啟用了部分手冊（例如舊存檔只開 core）→ 亮起已啟用的那幾本，「全部」不亮（點「全部」可一鍵全開）。
  if (allAllowedEnabled) {
    return {
      allowedManualBooks,
      allAllowedEnabled,
      isAllActive: true,
      activeBookKeys: []
    };
  }

  return {
    allowedManualBooks,
    allAllowedEnabled,
    isAllActive: false,
    activeBookKeys: bookKeys.filter((k) => enabledSet.has(k))
  };
};

/**
 * 決定使用者點擊上排手冊篩選按鈕後的下一個狀態。
 *
 * @param {object} params
 * @param {string} params.currentFilter - 當前 bookFilter
 * @param {string} params.clickedKey - ALL_BOOK_FILTER 或單本手冊 key
 * @param {string[]} params.enabledBooks - 角色目前啟用的手冊 key
 * @param {string[]} params.allowedBooks - 本團規則允許的手冊 key
 * @param {string[]} params.bookKeys - 上排展示的非公測手冊清單
 * @returns {{
 *   nextFilter: string,
 *   nextEnabledBooks: string[] | null,
 *   blockedBookKey: string | null
 * }}
 */
export const decideBookFilterClick = ({
  currentFilter = ALL_BOOK_FILTER,
  clickedKey,
  enabledBooks = [],
  allowedBooks = [],
  bookKeys = []
}) => {
  const allowedSet = new Set(allowedBooks);
  const enabledSet = new Set(enabledBooks);
  const allowedManualBooks = bookKeys.filter((k) => allowedSet.has(k));
  const allAllowedEnabled =
    allowedManualBooks.length > 0 &&
    allowedManualBooks.every((k) => enabledSet.has(k));

  if (clickedKey === ALL_BOOK_FILTER) {
    return {
      nextFilter: ALL_BOOK_FILTER,
      nextEnabledBooks: allAllowedEnabled ? null : [...allowedManualBooks],
      blockedBookKey: null
    };
  }

  // 本團未開放的手冊直接擋下，交給呼叫端跳提示
  if (!allowedSet.has(clickedKey)) {
    return {
      nextFilter: currentFilter,
      nextEnabledBooks: null,
      blockedBookKey: clickedKey
    };
  }

  // 再點一次已經單獨選中的同一本書 → 回到「全部」（若外層未全開，順手把允許手冊全開）
  if (currentFilter === clickedKey) {
    return {
      nextFilter: ALL_BOOK_FILTER,
      nextEnabledBooks: allAllowedEnabled ? null : [...allowedManualBooks],
      blockedBookKey: null
    };
  }

  // 單獨篩選此手冊；若該手冊外層尚未啟用，同步開啟它以免清單空白
  const needEnable = !enabledSet.has(clickedKey);
  const nextEnabledBooks = needEnable
    ? [...enabledBooks, clickedKey]
    : null;

  return {
    nextFilter: clickedKey,
    nextEnabledBooks,
    blockedBookKey: null
  };
};
