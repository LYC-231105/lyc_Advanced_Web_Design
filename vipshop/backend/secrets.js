/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 本机私有配置 —— 开发机从用户目录载入密钥，提交包通过 backend/.env 独立配置。 */
if(process.env.VIPSHOP_PRIVATE_CONFIG === '1') {
  const path = require('node:path');
  const file = path.join(process.env.LOCALAPPDATA,'lyc-vipshop-ai','backend','.env');
  const result = require('dotenv').config({path:file});
  if(result.error) throw Error('无法读取当前 Windows 用户的商城配置');
}
