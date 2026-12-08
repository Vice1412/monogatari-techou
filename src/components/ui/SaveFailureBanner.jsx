import React, { useEffect, useState } from 'react';
import { GiHazardSign } from 'react-icons/gi';
import { getFailingSaveKeys, subscribeSaveStatus } from '../../data/store';

/**
 * 存檔失敗紅色橫條（第一階段 #9）。
 *
 * 全站只掛一份（App.jsx）。資料來源是 store.js 的存檔狀態：任何鍵寫入失敗就出現，
 * 同一個鍵之後寫入成功就自動消失——不提供「關閉」，因為問題沒解決前關掉等於再騙玩家一次。
 * `initialFailingKeys` 只給 SSR 測試注入；生產端不傳，行為不變。
 */
export default function SaveFailureBanner({ onBackup, initialFailingKeys = null }) {
  const [failing, setFailing] = useState(() => initialFailingKeys ?? getFailingSaveKeys());

  useEffect(() => subscribeSaveStatus(setFailing), []);

  if (!failing || failing.length === 0) return null;

  return (
    <div
      role="alert"
      data-testid="save-failure-banner"
      className="fixed bottom-0 inset-x-0 z-[60] bg-[#8c2d36] text-[#fffdf9] px-3 sm:px-6 py-2.5 flex items-center gap-3 flex-wrap"
    >
      <GiHazardSign className="w-5 h-5 shrink-0" aria-hidden="true" />
      <p className="flex-1 min-w-0 text-t14 font-bold leading-snug">
        存檔失敗：瀏覽器的儲存空間已滿，剛才的變更沒有存下來。請先下載全站備份，再刪掉不用的角色或換一張小一點的立繪。
      </p>
      {onBackup && (
        <button
          type="button"
          data-testid="save-failure-backup"
          onClick={onBackup}
          className="shrink-0 px-3 py-1.5 rounded border border-[#fffdf9] bg-[#fffdf9] text-[#8c2d36] text-t12 font-bold hover:bg-[#f4ebd9]"
        >
          下載全站備份
        </button>
      )}
    </div>
  );
}
