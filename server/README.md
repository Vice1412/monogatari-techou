# 聯機後端（server/）

讓同一個團的 GM 與玩家，在任何裝置上隨時打開都看到同一份資料。
前端仍在 GitHub Pages；這裡是放在自架主機上的 [PocketBase](https://pocketbase.io)（單一執行檔的資料庫＋即時推送＋權限規則，MIT 授權）。

> 狀態（2026-12-09）：後端已可運作並通過權限測試；**前端尚未接線**，目前網站行為不變。

## 權限模型（伺服器強制）

| 誰 | 能做什麼 |
|---|---|
| GM（建團的人） | 改團內全部資料；看/重設邀請碼；踢人；改派角色卡擁有者 |
| 玩家 | 看團內全部資料；**只能改自己認領的角色卡**，以及**自己角色在戰鬥中的數值**（回合、站位、別人的角色仍歸 GM）；認領無主卡；退團 |
| 路人（沒加入） | 什麼都看不到 |

- **身份**：沒有帳號密碼。每台裝置第一次打開時自動建立一個隨機帳號（`devices`），存在瀏覽器裡。
- **加入**：憑 GM 給的邀請碼。
- **換裝置**：①GM 把卡改派給新裝置，或 ②玩家在舊裝置查「認領碼」，到新裝置輸入取回（用過即換新碼）。
- **同時修改**：角色卡與團共用資料都有版本號 `rev`。更新時要送上手上的 `rev`，跟伺服器不同就回 409，前端應重新載入再改——不會出現「後寫的人悄悄蓋掉先寫的」。

## 資料結構

| 集合 | 內容 |
|---|---|
| `devices` | 裝置帳號 |
| `campaigns` | 團（`invite_code` 為隱藏欄位，只能經 GM 專用路由取得） |
| `members` | 誰在哪個團、`gm` / `player` |
| `characters` | 角色卡，一張一筆；`char_id` 對應前端原有的 `char_xxx`；`data` 是整張卡的 JSON |
| `campaign_docs` | 團共用資料，`kind` = `npcLibrary` / `activeCombat` / `fateClocks` / `encounterGroups`，僅 GM 可寫 |

音效開關、配色、NPC 草稿等個人偏好**不上雲**，仍只存本機。

## 自訂 API（`pb_hooks/techou.pb.js`）

| 方法與路徑 | 用途 | 誰能用 |
|---|---|---|
| `POST /api/techou/campaigns` `{name, gm_key, display_name}` | 建團，回傳邀請碼 | 持有 GM 金鑰者 |
| `POST /api/techou/join` `{invite_code, display_name}` | 加入團 | 任何裝置 |
| `GET /api/techou/campaigns/{id}/invite` | 查邀請碼 | GM |
| `POST /api/techou/campaigns/{id}/invite/rotate` | 換新邀請碼（舊的立即失效） | GM |
| `POST /api/techou/characters/{id}/claim` | 認領無主卡 | 成員 |
| `GET /api/techou/characters/{id}/claim-code` | 查認領碼 | 擁有者、GM |
| `POST /api/techou/reclaim` `{campaign, claim_code}` | 新裝置取回卡 | 已加入的成員 |
| `POST /api/techou/combat/self` `{campaign, combatant}` | 換掉自己角色在戰鬥中的數值；回合與站位等欄位沿用伺服器值（清單在 `pb_hooks/utils.js`，與前端 `src/data/combatSelfEdit.js` 須一致） | 該角色的擁有者、GM |

一般讀寫走 PocketBase 標準 API（`/api/collections/<集合>/records`），即時更新走 `/api/realtime`（SSE），兩者都受同一套權限規則約束。

## 部署

```bash
cp .env.example .env      # 填 TECHOU_GM_KEY（隨機長字串）等
docker compose up -d --build
```

- 只綁 `127.0.0.1`，對外經 Cloudflare Tunnel。
- 管理後台 `/_/` 的超級使用者限定本機 IP 登入（`superuser ips 127.0.0.1 10.197.97.1`）；要進後台請用 SSH 轉發。
- 每日 04:00 UTC 自動完整備份，保留 14 份，在 `pb_data/backups/`。
- 已開啟限流；真實來源 IP 取自 `CF-Connecting-IP`。

## 測試

對一個**空的、可丟棄的**實例執行（會建立測試資料）：

```bash
TECHOU_URL=http://127.0.0.1:8097 TECHOU_GM_KEY=<金鑰> node server/tests/permissions.test.mjs
```

58 項，涵蓋：建團/加入/可見範圍/建卡/改卡/版本衝突/即時推送範圍/認領/換裝置/團共用資料/退團踢人/限流/玩家改自己戰鬥數值。

`sync-e2e.mjs`：前端同步引擎對真實後端的端到端驗證（GM 與玩家兩台裝置、真正的即時推送），20 項。需 `node --experimental-eventsource`（Node 22）。
曾做刻意破壞驗證（放寬改卡規則、拿掉 rev 檢查）確認測試會變紅。
