/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：语音识别模型层，调用七牛云的 OpenAI 兼容接口 /audio/transcriptions，
 *       使用 Qwen-Audio-3.0-ASR-Flash 把语音转成文字
 */

const lyc_timeout = 60000;

/**
 * 语音转文字
 * @param {Object} lyc_options { buffer, mime, filename }
 * @returns {Promise<Object>} { text, model, usage }
 */
async function lyc_transcribe(lyc_options) {
  const lyc_api_key = process.env.QINIU_API_KEY || '';
  const lyc_base_url = process.env.QINIU_BASE_URL || 'https://api.qnaigc.com/v1';
  const lyc_model = process.env.QINIU_ASR_MODEL || 'qwen-audio-3.0-asr-flash';

  if (!lyc_api_key) {
    const lyc_err = new Error('尚未配置 QINIU_API_KEY，请在 backend/.env 中补充');
    lyc_err.lyc_code = 7001;
    throw lyc_err;
  }

  const lyc_form = new FormData();
  lyc_form.append('file', new Blob([lyc_options.buffer], { type: lyc_options.mime }), lyc_options.filename);
  lyc_form.append('model', lyc_model);

  const lyc_controller = new AbortController();
  const lyc_timer = setTimeout(function () {
    lyc_controller.abort();
  }, lyc_timeout);

  let lyc_response;
  try {
    lyc_response = await fetch(lyc_base_url + '/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + lyc_api_key },
      body: lyc_form,
      signal: lyc_controller.signal
    });
  } catch (lyc_err) {
    const lyc_error = new Error(lyc_err.name === 'AbortError' ? '语音识别超时（60 秒），请缩短音频后重试' : `无法连接七牛语音服务：${lyc_err.message}`);
    lyc_error.lyc_code = 7002;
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
      (lyc_json && lyc_json.error && lyc_json.error.message) ||
      (lyc_json && lyc_json.message) ||
      lyc_text.slice(0, 200);

    // 静音或没有识别到词时平台返回 ASR_RESPONSE_HAVE_NO_WORDS
    if (String(lyc_reason).indexOf('ASR_RESPONSE_HAVE_NO_WORDS') !== -1) {
      const lyc_error = new Error('没有识别到语音内容，请确认录音不是静音后重试');
      lyc_error.lyc_code = 7005;
      throw lyc_error;
    }

    const lyc_error = new Error(`语音识别失败（HTTP ${lyc_response.status}）：${lyc_reason}`);
    lyc_error.lyc_code = 7003;
    throw lyc_error;
  }

  const lyc_result_text = (lyc_json && lyc_json.text) || '';

  if (!lyc_result_text.trim()) {
    const lyc_error = new Error('识别结果为空，请换一段语音或检查音频格式');
    lyc_error.lyc_code = 7004;
    throw lyc_error;
  }

  return {
    text: lyc_result_text,
    model: lyc_model,
    usage: (lyc_json && lyc_json.usage) || null
  };
}

module.exports = { lyc_transcribe };
