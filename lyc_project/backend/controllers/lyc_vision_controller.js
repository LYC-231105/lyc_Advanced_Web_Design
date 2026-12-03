/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：图像识别控制器（MVC 中的 Controller）—— 接收上传图片，调用视觉模型返回描述
 */
const lyc_vision_model = require('../models/lyc_vision_model');
const lyc_response = require('../utils/lyc_response');

const lyc_image_types = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/bmp'];

// POST /api/vision 上传图片并返回图片描述
async function lyc_describe(lyc_req, lyc_res) {
  if (!lyc_req.file) {
    return lyc_res.json(lyc_response.lyc_fail(6000, '没有收到图片，请先选择一张图片'));
  }

  if (lyc_image_types.indexOf(lyc_req.file.mimetype) === -1) {
    return lyc_res.json(lyc_response.lyc_fail(6005, `不支持的图片格式：${lyc_req.file.mimetype}，请上传 png / jpg / webp / gif`));
  }

  const lyc_prompt = String((lyc_req.body && lyc_req.body.prompt) || '').trim();

  try {
    // 课程要求：把发送给大模型的数据输出到控制台（base64 太长，只输出长度）
    console.log('[lyc_vision] 发送给大模型的数据：', {
      model: process.env.SILICONFLOW_VISION_MODEL,
      image: {
        name: Buffer.from(lyc_req.file.originalname, 'latin1').toString('utf8'),
        mime: lyc_req.file.mimetype,
        size: lyc_req.file.size,
        base64_length: lyc_req.file.buffer.toString('base64').length
      },
      prompt: lyc_prompt || '（默认描述提示词）'
    });

    const lyc_result = await lyc_vision_model.lyc_describe_image({
      buffer: lyc_req.file.buffer,
      mime: lyc_req.file.mimetype,
      prompt: lyc_prompt
    });

    // 课程要求：把接收自大模型的数据输出到控制台
    console.log('[lyc_vision] 接收自大模型的数据：', JSON.stringify(lyc_result, null, 2));

    return lyc_res.json(
      lyc_response.lyc_success(
        {
          description: lyc_result.content,
          model: lyc_result.model,
          usage: lyc_result.usage
        },
        '图像识别成功'
      )
    );
  } catch (lyc_err) {
    console.error('[lyc_vision] 识别失败：', lyc_err.message);
    return lyc_res.json(lyc_response.lyc_fail(lyc_err.lyc_code || 6002, lyc_err.message));
  }
}

module.exports = { lyc_describe };
