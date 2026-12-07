/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 仅数据库运维者可在本机提升已注册账号，不提供公开管理员密码。 */
const {pool: lyc_pool}=require('./db');
(async()=>{const lyc_phone=process.argv[2];if(!/^1[3-9]\d{9}$/.test(lyc_phone||''))throw Error('请传入已注册账号的手机号');
 const [lyc_r]=await lyc_pool.execute("UPDATE liang_shop_user SET role='admin' WHERE phone=?",[lyc_phone]);if(!lyc_r.affectedRows)throw Error('账号不存在，请先注册');console.log('管理员权限已开通');
})().catch(lyc_e=>{console.error(lyc_e.message);process.exitCode=1;}).finally(()=>lyc_pool.end());
