/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：大模型聊天控制器（MVC 中的 Controller），/api/chat 负责转发对话、/api/chat/providers 返回平台清单
 */
const lyc_chat_model = require('../models/lyc_chat_model');
const lyc_llm = require('../config/lyc_llm');
const lyc_response = require('../utils/lyc_response');

const lyc_roles = ['system', 'user', 'assistant'];

// 校验前端传来的 messages 数组，防止空内容与异常字段
function lyc_check_messages(lyc_messages) {
  if (!Array.isArray(lyc_messages) || lyc_messages.length === 0) {
    return 'messages 必须是非空数组';
  }

  if (lyc_messages.length > 40) {
    return '对话轮数过多，请先清空对话';
  }

  let lyc_total = 0;

  for (let lyc_i = 0; lyc_i < lyc_messages.length; lyc_i++) {
    const lyc_item = lyc_messages[lyc_i];

    if (!lyc_item || lyc_roles.indexOf(lyc_item.role) === -1) {
      return `第 ${lyc_i + 1} 条消息的 role 只能是 system / user / assistant`;
    }

    if (typeof lyc_item.content !== 'string' || lyc_item.content.trim() === '') {
      return `第 ${lyc_i + 1} 条消息的 content 不能为空`;
    }

    if (lyc_item.content.length > 4000) {
      return `第 ${lyc_i + 1} 条消息过长，单条不超过 4000 字`;
    }

    lyc_total += lyc_item.content.length;
  }

  if (lyc_total > 20000) {
    return '本轮对话总长度过长，请清空对话后重试';
  }

  return '';
}

// POST /api/chat 接收完整对话历史，转发给大模型后原样返回回答
async function lyc_chat(lyc_req, lyc_res) {
  const lyc_body = lyc_req.body || {};
  const lyc_error_msg = lyc_check_messages(lyc_body.messages);

  if (lyc_error_msg) {
    return lyc_res.json(lyc_response.lyc_fail(4000, lyc_error_msg));
  }

  try {
    const lyc_result = await lyc_chat_model.lyc_chat_completion({
      provider: lyc_body.provider,
      messages: lyc_body.messages,
      temperature: lyc_body.temperature,
      max_tokens: lyc_body.max_tokens
    });

    console.log(`[lyc_chat] ${lyc_result.provider} / ${lyc_result.model} 调用成功`);

    return lyc_res.json(
      lyc_response.lyc_success(
        {
          reply: lyc_result.content,
          model: lyc_result.model,
          provider: lyc_result.provider,
          usage: lyc_result.usage
        },
        '大模型回答成功'
      )
    );
  } catch (lyc_err) {
    console.error('[lyc_chat] 调用失败：', lyc_err.message);
    return lyc_res.json(lyc_response.lyc_fail(lyc_err.lyc_code || 4002, lyc_err.message));
  }
}

// GET /api/chat/providers 返回可选平台（不含 Key），供前端下拉框渲染
function lyc_get_providers(lyc_req, lyc_res) {
  return lyc_res.json(
    lyc_response.lyc_success(
      {
        default_provider: lyc_llm.lyc_default_provider,
        list: lyc_llm.lyc_list_providers()
      },
      '平台清单获取成功'
    )
  );
}

module.exports = { lyc_chat, lyc_get_providers };
