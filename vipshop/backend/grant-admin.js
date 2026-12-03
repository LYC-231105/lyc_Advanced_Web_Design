/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 仅数据库运维者可在本机提升已注册账号，不提供公开管理员密码。 */
const {pool}=require('./db');
(async()=>{const phone=process.argv[2];if(!/^1[3-9]\d{9}$/.test(phone||''))throw Error('请传入已注册账号的手机号');
 const [r]=await pool.execute("UPDATE liang_shop_user SET role='admin' WHERE phone=?",[phone]);if(!r.affectedRows)throw Error('账号不存在，请先注册');console.log('管理员权限已开通');
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>pool.end());
