/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：大模型平台配置（硅基流动 / 七牛云）。API Key 只从 backend/.env 读取，绝不返回给前端
 */

// 两家平台都兼容 OpenAI 接口格式，切换平台只改 baseURL / model / apiKey 三个值
const lyc_providers = {
  siliconflow: {
    lyc_id: 'siliconflow',
    lyc_label: '硅基流动',
    lyc_base_url: process.env.SILICONFLOW_BASE_URL || 'https://api.siliconflow.cn/v1',
    lyc_model: process.env.SILICONFLOW_MODEL || 'deepseek-ai/DeepSeek-V4-Flash',
    lyc_api_key: process.env.SILICONFLOW_API_KEY || ''
  },
  qiniu: {
    lyc_id: 'qiniu',
    lyc_label: '七牛云',
    lyc_base_url: process.env.QINIU_BASE_URL || 'https://api.qnaigc.com/v1',
    lyc_model: process.env.QINIU_MODEL || 'qiniu/conatus-free',
    lyc_api_key: process.env.QINIU_API_KEY || ''
  }
};

const lyc_default_provider = 'siliconflow';

// 按名称取平台配置，未知名称回退到默认平台
function lyc_get_provider(lyc_name) {
  const lyc_key = String(lyc_name || '').trim().toLowerCase();
  return lyc_providers[lyc_key] || lyc_providers[lyc_default_provider];
}

// 供前端下拉框使用的平台清单（不含 Key）
function lyc_list_providers() {
  return Object.keys(lyc_providers).map(function (lyc_key) {
    const lyc_item = lyc_providers[lyc_key];
    return {
      id: lyc_item.lyc_id,
      label: lyc_item.lyc_label,
      model: lyc_item.lyc_model,
      ready: Boolean(lyc_item.lyc_api_key)
    };
  });
}

module.exports = {
  lyc_get_provider,
  lyc_list_providers,
  lyc_default_provider
};
