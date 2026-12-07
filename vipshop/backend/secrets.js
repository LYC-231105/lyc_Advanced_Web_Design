/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 本机私有配置 —— 开发机从用户目录载入密钥，提交包通过 backend/.env 独立配置。 */
if(process.env.VIPSHOP_PRIVATE_CONFIG === '1') {
  const lyc_path = require('node:path');
  const lyc_file = lyc_path.join(process.env.LOCALAPPDATA,'lyc-vipshop-ai','backend','.env');
  const lyc_result = require('dotenv').config({path:lyc_file});
  if(lyc_result.error) throw Error('无法读取当前 Windows 用户的商城配置');
}
