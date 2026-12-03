/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：语音识别控制器（MVC 中的 Controller）—— 接收音频，调用七牛 ASR 输出文字
 */
const lyc_asr_model = require('../models/lyc_asr_model');
const lyc_response = require('../utils/lyc_response');

const lyc_audio_exts = ['wav', 'mp3', 'm4a', 'aac', 'flac', 'ogg', 'opus', 'webm'];

function lyc_get_ext(lyc_name) {
  const lyc_index = String(lyc_name || '').lastIndexOf('.');
  return lyc_index === -1 ? '' : lyc_name.slice(lyc_index + 1).toLowerCase();
}

// POST /api/asr 上传音频并返回识别文字
async function lyc_transcribe(lyc_req, lyc_res) {
  if (!lyc_req.file) {
    return lyc_res.json(lyc_response.lyc_fail(7000, '没有收到音频，请选择文件或先录音'));
  }

  const lyc_name = Buffer.from(lyc_req.file.originalname, 'latin1').toString('utf8');
  const lyc_ext = lyc_get_ext(lyc_name);

  if (lyc_audio_exts.indexOf(lyc_ext) === -1) {
    return lyc_res.json(
      lyc_response.lyc_fail(7006, `不支持的音频格式 .${lyc_ext}，请上传 ${lyc_audio_exts.map(function (lyc_item) { return '.' + lyc_item; }).join(' / ')}`)
    );
  }

  try {
    // 课程要求：控制台输出发送给大模型的数据（音频为二进制，只输出元信息）
    console.log('[lyc_asr] 发送给大模型的数据：', {
      model: process.env.QINIU_ASR_MODEL,
      file: lyc_name,
      ext: lyc_ext,
      mime: lyc_req.file.mimetype,
      size: lyc_req.file.size
    });

    const lyc_result = await lyc_asr_model.lyc_transcribe({
      buffer: lyc_req.file.buffer,
      mime: lyc_req.file.mimetype,
      filename: lyc_name
    });

    // 课程要求：控制台输出接收自大模型的数据
    console.log('[lyc_asr] 接收自大模型的数据：', JSON.stringify(lyc_result, null, 2));

    return lyc_res.json(
      lyc_response.lyc_success(
        {
          text: lyc_result.text,
          model: lyc_result.model,
          usage: lyc_result.usage
        },
        '语音识别成功'
      )
    );
  } catch (lyc_err) {
    console.error('[lyc_asr] 识别失败：', lyc_err.message);
    return lyc_res.json(lyc_response.lyc_fail(lyc_err.lyc_code || 7002, lyc_err.message));
  }
}

module.exports = { lyc_transcribe };
