/**
 * 備份檔的內容與檔名（2026-12-09 從 App／CharacterSheet／NPCWorkshop 三處收攏）。
 *
 * 三種備份原本各寫在自己的頁面裡；改成右上角一個「存檔」選單後，
 * 下載動作改由選單發出，所以內容組裝集中到這裡，只寫一份。
 * 檔案格式與檔名**刻意與舊版逐字相同**，舊備份檔與「匯入角色」照樣讀得回來。
 */
import { STORAGE_KEYS } from '../data/keys';
import { readJSON } from '../data/store';

const today = () => new Date().toISOString().split('T')[0];

/** 全站備份：四類資料（NPC 檔案庫、角色名冊、進行中的戰鬥、命刻）＋遭遇組；不含音效、配色等偏好。 */
export const buildFullBackup = (read = readJSON) => ({
  version: '1.0.0',
  exportedAt: new Date().toISOString(),
  npcLibrary: read(STORAGE_KEYS.npcLibrary, []),
  characterRoster: read(STORAGE_KEYS.characterRoster, []),
  activeCombat: read(STORAGE_KEYS.activeCombat, {}),
  fateClocks: read(STORAGE_KEYS.fateClocks, []),
  encounterGroups: read(STORAGE_KEYS.encounterGroups, [])
});

export const readRosterForBackup = (read = readJSON) => {
  const v = read(STORAGE_KEYS.characterRoster, []);
  return Array.isArray(v) ? v : [];
};

export const readNpcLibraryForBackup = (read = readJSON) => {
  const v = read(STORAGE_KEYS.npcLibrary, []);
  return Array.isArray(v) ? v : [];
};

export const BACKUP_FILENAMES = {
  full: () => `monogatari_techou_full_backup_${today()}.json`,
  roster: () => `fu_characters_backup_${today()}.json`,
  npcLibrary: () => `monogatari_techou_npc_library_backup_${today()}.json`
};

/** 觸發瀏覽器下載一個 JSON 檔。 */
export const downloadJSON = (data, filename) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

export const downloadFullBackup = () => downloadJSON(buildFullBackup(), BACKUP_FILENAMES.full());
export const downloadRosterBackup = () => downloadJSON(readRosterForBackup(), BACKUP_FILENAMES.roster());
export const downloadNpcLibraryBackup = () => downloadJSON(readNpcLibraryForBackup(), BACKUP_FILENAMES.npcLibrary());

/**
 * 「存檔」選單的項目（純資料，方便測試）。
 * counts 在選單打開的當下讀取，所以剛建好的角色／NPC 立刻反映。
 */
export const buildSaveMenuItems = ({ rosterCount, npcCount, onRestore, onBackupAll = downloadFullBackup }) => [
  {
    key: 'all',
    testId: 'save-menu-all',
    label: '備份全部',
    desc: '角色、NPC、戰鬥、命刻存成一個檔案',
    onSelect: onBackupAll
  },
  {
    key: 'roster',
    testId: 'save-menu-roster',
    label: '只備份角色',
    desc: rosterCount > 0 ? '所有角色存成一個檔案，可用「匯入角色」讀回' : '還沒有角色',
    disabled: rosterCount === 0,
    onSelect: downloadRosterBackup
  },
  {
    key: 'npc',
    testId: 'save-menu-npc',
    label: '只備份 NPC',
    desc: npcCount > 0 ? '所有 NPC 存成一個檔案' : '還沒有 NPC',
    disabled: npcCount === 0,
    onSelect: downloadNpcLibraryBackup
  },
  { divider: true, key: 'div' },
  {
    key: 'restore',
    testId: 'save-menu-restore',
    label: '從備份還原',
    desc: '會覆蓋目前的資料，覆蓋前會先問你',
    tone: 'danger',
    file: { accept: '.json', onChange: onRestore }
  }
];
