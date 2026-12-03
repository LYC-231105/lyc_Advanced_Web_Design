/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：大模型调用模型层（MVC 中的 Model），统一按 OpenAI 兼容格式请求 /chat/completions
 */
const lyc_llm = require('../config/lyc_llm');

// 单次请求最大等待时间，避免前端一直“正在思考”
const lyc_timeout = 60000;

// 把平台返回的 HTTP 状态码翻译成可读中文，便于前端提示
const lyc_status_hint = {
  401: 'API Key 无效或已失效，请检查 backend/.env 中的 Key',
  402: '账户余额不足，请先到平台领取免费额度',
  403: '没有访问该模型的权限，请检查模型名与实名认证状态',
  404: '模型名或 BaseURL 写错，注意 BaseURL 末尾要带 /v1',
  429: '请求太频繁被限流，请稍后再试'
};

/**
 * 请求大模型
 * @param {Object} lyc_options { provider, messages, temperature, max_tokens }
 * @returns {Promise<Object>} { content, model, usage }
 */
async function lyc_chat_completion(lyc_options) {
  const lyc_provider = lyc_llm.lyc_get_provider(lyc_options.provider);

  if (!lyc_provider.lyc_api_key) {
    const lyc_err = new Error(`平台「${lyc_provider.lyc_label}」尚未配置 API Key，请在 backend/.env 中补充`);
    lyc_err.lyc_code = 4001;
    throw lyc_err;
  }

  const lyc_controller = new AbortController();
  const lyc_timer = setTimeout(function () {
    lyc_controller.abort();
  }, lyc_timeout);

  let lyc_response;
  try {
    lyc_response = await fetch(lyc_provider.lyc_base_url + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + lyc_provider.lyc_api_key
      },
      body: JSON.stringify({
        model: lyc_provider.lyc_model,
        messages: lyc_options.messages,
        temperature: typeof lyc_options.temperature === 'number' ? lyc_options.temperature : 0.7,
        max_tokens: typeof lyc_options.max_tokens === 'number' ? lyc_options.max_tokens : 1024
      }),
      signal: lyc_controller.signal
    });
  } catch (lyc_err) {
    const lyc_msg = lyc_err.name === 'AbortError' ? '请求大模型超时（60 秒），请检查网络后重试' : `无法连接大模型平台：${lyc_err.message}`;
    const lyc_error = new Error(lyc_msg);
    lyc_error.lyc_code = 4002;
    throw lyc_error;
  } finally {
    clearTimeout(lyc_timer);
  }

  const lyc_text = await lyc_response.text();
  let lyc_json = null;
  try {
    lyc_json = JSON.parse(lyc_text);
  } catch (lyc_err) {
    lyc_json = null;
  }

  if (!lyc_response.ok) {
    const lyc_reason =
      (lyc_json && lyc_json.message) ||
      (lyc_json && lyc_json.error && lyc_json.error.message) ||
      lyc_text.slice(0, 200);
    const lyc_hint = lyc_status_hint[lyc_response.status] || `平台返回 ${lyc_response.status}`;
    const lyc_error = new Error(`${lyc_provider.lyc_label}调用失败：${lyc_hint}（${lyc_reason}）`);
    lyc_error.lyc_code = 4003;
    lyc_error.lyc_status = lyc_response.status;
    throw lyc_error;
  }

  const lyc_choice = (lyc_json && lyc_json.choices && lyc_json.choices[0]) || null;
  const lyc_content = lyc_choice && lyc_choice.message ? lyc_choice.message.content : '';

  if (!lyc_content) {
    const lyc_error = new Error('大模型返回了空内容，请重试或换一个平台');
    lyc_error.lyc_code = 4004;
    throw lyc_error;
  }

  return {
    content: lyc_content,
    model: (lyc_json && lyc_json.model) || lyc_provider.lyc_model,
    provider: lyc_provider.lyc_label,
    usage: (lyc_json && lyc_json.usage) || null
  };
}

module.exports = { lyc_chat_completion };
