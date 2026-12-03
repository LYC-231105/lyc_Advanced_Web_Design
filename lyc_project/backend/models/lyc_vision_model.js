/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：图像识别模型层，复用硅基流动的 API Key 与视觉模型（OpenAI 兼容的多模态消息格式）
 */

// 视觉模型推理较慢，给 90 秒
const lyc_timeout = 90000;

/**
 * 描述一张图片
 * @param {Object} lyc_options { buffer, mime, prompt }
 * @returns {Promise<Object>} { content, model, usage }
 */
async function lyc_describe_image(lyc_options) {
  const lyc_api_key = process.env.SILICONFLOW_API_KEY || '';
  const lyc_base_url = process.env.SILICONFLOW_BASE_URL || 'https://api.siliconflow.cn/v1';
  const lyc_model = process.env.SILICONFLOW_VISION_MODEL || 'Qwen/Qwen3-VL-8B-Instruct';

  if (!lyc_api_key) {
    const lyc_err = new Error('尚未配置 SILICONFLOW_API_KEY，请在 backend/.env 中补充');
    lyc_err.lyc_code = 6001;
    throw lyc_err;
  }

  const lyc_data_url = `data:${lyc_options.mime};base64,${lyc_options.buffer.toString('base64')}`;

  const lyc_payload = {
    model: lyc_model,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: lyc_options.prompt || '请用中文详细描述这张图片：主体内容、场景氛围、可见的文字与细节，控制在 200 字以内。'
          },
          {
            type: 'image_url',
            image_url: { url: lyc_data_url }
          }
        ]
      }
    ],
    temperature: 0.3,
    max_tokens: 600
  };

  const lyc_controller = new AbortController();
  const lyc_timer = setTimeout(function () {
    lyc_controller.abort();
  }, lyc_timeout);

  let lyc_response;
  try {
    lyc_response = await fetch(lyc_base_url + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + lyc_api_key
      },
      body: JSON.stringify(lyc_payload),
      signal: lyc_controller.signal
    });
  } catch (lyc_err) {
    const lyc_error = new Error(
      lyc_err.name === 'AbortError' ? '图像识别超时（90 秒），请换一张小一点的图片重试' : `无法连接视觉模型：${lyc_err.message}`
    );
    lyc_error.lyc_code = 6002;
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
    const lyc_error = new Error(`视觉模型调用失败（HTTP ${lyc_response.status}）：${lyc_reason}`);
    lyc_error.lyc_code = 6003;
    throw lyc_error;
  }

  const lyc_choice = (lyc_json && lyc_json.choices && lyc_json.choices[0]) || null;
  const lyc_content = lyc_choice && lyc_choice.message ? lyc_choice.message.content : '';

  if (!lyc_content) {
    const lyc_error = new Error('视觉模型返回了空内容，请重试');
    lyc_error.lyc_code = 6004;
    throw lyc_error;
  }

  return {
    content: lyc_content,
    model: (lyc_json && lyc_json.model) || lyc_model,
    usage: (lyc_json && lyc_json.usage) || null
  };
}

module.exports = { lyc_describe_image };
