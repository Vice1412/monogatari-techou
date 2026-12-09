import { useEffect, useState } from 'react';
import { cloud } from './cloudController';

/** React 元件取得聯機狀態（連到哪個團、同步狀態、團員名單…），狀態一變就重畫。 */
export const useCloud = () => {
  const [state, setState] = useState(() => cloud.getState());
  useEffect(() => cloud.subscribe(setState), []);
  return state;
};
