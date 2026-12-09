import React, { useState } from 'react';
import { GiSaveArrow } from 'react-icons/gi';
import MenuButton from '../ui/MenuButton';
import { buildSaveMenuItems, readRosterForBackup, readNpcLibraryForBackup } from '../../utils/backupFiles';

/**
 * 右上角「存檔 ▾」（2026-12-09，使用者確認用字）。
 * 取代原本散在封面、章節標頭、角色名冊、NPC 工坊的四組備份／還原按鈕。
 * 封面與章節標頭共用這一份，所以兩處的選項永遠一樣。
 */
export default function SaveMenu({
  onRestore,
  onBackupAll,
  buttonClassName,
  buttonStyle,
  iconStyle,
  hideLabelBelow = '',
  defaultOpen = false
}) {
  const readCounts = () => ({
    rosterCount: readRosterForBackup().length,
    npcCount: readNpcLibraryForBackup().length
  });
  const [counts, setCounts] = useState(readCounts);

  return (
    <MenuButton
      testId="save-menu"
      label="存檔"
      icon={GiSaveArrow}
      title="備份或還原你的資料"
      items={buildSaveMenuItems({ ...counts, onRestore, onBackupAll })}
      onOpenChange={(open) => { if (open) setCounts(readCounts()); }}
      buttonClassName={buttonClassName}
      buttonStyle={buttonStyle}
      iconStyle={iconStyle}
      hideLabelBelow={hideLabelBelow}
      defaultOpen={defaultOpen}
    />
  );
}
