/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-10 | 模型：DeepSeek-V4.1-Flash */
/* lyc_0817 · 2026-12-10 13:40:00 · DeepSeek-V4.1-Flash · 管理员维护 —— 管理员已固定为 root，本脚本不再给任何手机号提权。
 * 只做两件事：按给定密码重建/重置 root 账号（role=admin），并把其余账号强制降回普通用户。
 * 用法：node grant-admin.js [新密码]   省略时生成随机口令
 */
const lyc_crypto = require('node:crypto');
const {pool: lyc_pool} = require('./db');

/* 注意：与 shop.js 保持一致——盐以「十六进制字符串」本身参与 scrypt，不能先转成 Buffer，否则哈希对不上 */
const lyc_scrypt = (lyc_pwd, lyc_salt) => new Promise((lyc_res, lyc_rej) =>
  lyc_crypto.scrypt(lyc_pwd, lyc_salt, 64, (lyc_e, lyc_k) => lyc_e ? lyc_rej(lyc_e) : lyc_res(lyc_k)));

(async () => {
  const lyc_pwd = process.argv[2] || lyc_crypto.randomBytes(18).toString('base64url');
  if (/^1[3-9]\d{9}$/.test(lyc_pwd)) throw Error('管理员已固定为 root，不再支持传入手机号提权；如需改密码请直接传入新的密码字符串。');
  if (lyc_pwd.length < 6 || lyc_pwd.length > 64) throw Error('密码需 6 至 64 位');

  const lyc_salt = lyc_crypto.randomBytes(16).toString('hex');
  const lyc_hash = (await lyc_scrypt(lyc_pwd, lyc_salt)).toString('hex');
  await lyc_pool.execute(
    "INSERT INTO liang_shop_user(phone,salt,password_hash,role) VALUES('root',?,?,'admin') "
    + "ON DUPLICATE KEY UPDATE salt=VALUES(salt), password_hash=VALUES(password_hash), role='admin'",
    [lyc_salt, lyc_hash]);

  const [lyc_r] = await lyc_pool.execute("UPDATE liang_shop_user SET role='user' WHERE phone<>'root'");
  const [[lyc_c]] = await lyc_pool.query("SELECT COUNT(*) AS n FROM liang_shop_user WHERE role='admin'");
  console.log('root 管理员已就绪，当前密码：' + lyc_pwd + '；管理员数量：' + lyc_c.n + '；已降级其他账号 ' + lyc_r.affectedRows + ' 个');
})().catch(lyc_e => { console.error(lyc_e.message); process.exitCode = 1; }).finally(() => lyc_pool.end());
