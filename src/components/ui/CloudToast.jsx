import React, { useEffect, useState } from 'react';
import { useCloud } from '../../data/useCloud';
import { describeCloudEvent } from '../../utils/cloudMenu';

/**
 * 聯機提示條（2026-12-09）。全站只掛一份（App.jsx）。
 * 改動被伺服器退回、別人剛改了同一張卡、複製成功之類的一句話，四秒後自己消失。
 * `initialEvent` 只給 SSR 測試注入；生產端不傳，行為不變。
 */
export default function CloudToast({ initialEvent = null }) {
  const { lastEvent } = useCloud();
  const ev = initialEvent || lastEvent;
  const [hiddenAt, setHiddenAt] = useState(null);
  const stamp = ev ? ev.at || 0 : 0;

  useEffect(() => {
    if (!ev || initialEvent) return undefined;
    const t = setTimeout(() => setHiddenAt(stamp), 4000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp]);

  const text = describeCloudEvent(ev);
  if (!text || hiddenAt === stamp) return null;
  return (
    <div
      role="status"
      data-testid="cloud-toast"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[55] max-w-[92vw] rounded border border-[#d6c7ab] bg-[#fffdf9] px-4 py-2 text-t14 font-bold text-[#2c221e]"
    >
      {text}
    </div>
  );
}
