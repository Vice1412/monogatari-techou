// 《物語手帳》聯機後端：hook 共用工具（由各 handler 內 require 載入）

// 去掉容易看錯的 0/O/1/I/L
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

module.exports = {
  newCode: (len) => $security.randomStringWithAlphabet(len, ALPHABET),

  isMember: (app, campaignId, deviceId) => {
    try {
      app.findFirstRecordByFilter('members', 'campaign = {:c} && device = {:d}', { c: campaignId, d: deviceId });
      return true;
    } catch (err) {
      return false;
    }
  },
};
