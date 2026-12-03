/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：知识库控制器（MVC 中的 Controller）—— 上传解析、文件管理、基于知识库的问答（RAG）
 */
const lyc_kb_model = require('../models/lyc_kb_model');
const lyc_chat_model = require('../models/lyc_chat_model');
const lyc_parser = require('../services/lyc_parser');
const lyc_text = require('../utils/lyc_text');
const lyc_response = require('../utils/lyc_response');

const lyc_max_chars = 120000;

// multer 取到的中文文件名是 latin1，需要转回 utf8
function lyc_fix_name(lyc_name) {
  const lyc_raw = String(lyc_name || '');
  if (/[\u4e00-\u9fa5]/.test(lyc_raw)) {
    return lyc_raw;
  }
  return Buffer.from(lyc_raw, 'latin1').toString('utf8');
}

function lyc_get_ext(lyc_name) {
  const lyc_index = lyc_name.lastIndexOf('.');
  return lyc_index === -1 ? '' : lyc_name.slice(lyc_index + 1).toLowerCase();
}

// POST /api/kb/upload 上传单个文件并解析入库
async function lyc_upload(lyc_req, lyc_res) {
  if (!lyc_req.file) {
    return lyc_res.json(lyc_response.lyc_fail(5000, '没有收到文件，请选择一个文档后再上传'));
  }

  const lyc_name = lyc_fix_name(lyc_req.file.originalname);
  const lyc_ext = lyc_get_ext(lyc_name);

  try {
    const lyc_exists = await lyc_kb_model.lyc_find_file_by_name(lyc_name);

    if (lyc_exists) {
      return lyc_res.json(lyc_response.lyc_fail(5004, `知识库中已经有同名文件「${lyc_name}」，请先删除或改名`));
    }

    const lyc_content = await lyc_parser.lyc_parse_file(lyc_req.file.buffer, lyc_ext);

    if (lyc_content.length > lyc_max_chars) {
      return lyc_res.json(lyc_response.lyc_fail(5005, '解析出的文字超过 12 万字，请拆分文件后再上传'));
    }

    const lyc_chunks = lyc_text.lyc_split_text(lyc_content);
    const lyc_saved = await lyc_kb_model.lyc_save_file(
      {
        name: lyc_name,
        ext: lyc_ext,
        size: lyc_req.file.size,
        char_count: lyc_content.length,
        chunk_count: lyc_chunks.length
      },
      lyc_chunks
    );

    console.log(`[lyc_kb] 上传成功：${lyc_name}（${lyc_ext}）字符 ${lyc_content.length}，分片 ${lyc_chunks.length}`);

    return lyc_res.json(
      lyc_response.lyc_success(
        {
          id: lyc_saved.id,
          name: lyc_name,
          ext: lyc_ext,
          format: lyc_parser.lyc_ext_label[lyc_ext] || lyc_ext,
          char_count: lyc_content.length,
          chunk_count: lyc_saved.chunk_count
        },
        '文件已解析并加入知识库'
      )
    );
  } catch (lyc_err) {
    console.error('[lyc_kb] 上传失败：', lyc_err.message);
    return lyc_res.json(lyc_response.lyc_fail(lyc_err.lyc_code || 5002, lyc_err.message));
  }
}

// GET /api/kb/files 知识库文件清单
async function lyc_list_files(lyc_req, lyc_res) {
  try {
    const lyc_files = await lyc_kb_model.lyc_list_files();
    const lyc_count = await lyc_kb_model.lyc_count_files();

    console.log(`[lyc_kb] 文件清单：${lyc_files.length} 个文件`);

    return lyc_res.json(
      lyc_response.lyc_success(
        {
          total: lyc_files.length,
          chunks: Number(lyc_count.lyc_chunks) || 0,
          supported: lyc_parser.lyc_supported,
          list: lyc_files
        },
        '知识库文件获取成功'
      )
    );
  } catch (lyc_err) {
    console.error('[lyc_kb] 文件清单查询失败：', lyc_err.message);
    return lyc_res.json(lyc_response.lyc_fail(5006, `知识库文件查询失败：${lyc_err.message}`));
  }
}

// DELETE /api/kb/files/:id 删除文件及其分片
async function lyc_remove_file(lyc_req, lyc_res) {
  const lyc_id = Number(lyc_req.params.id);

  if (!lyc_id) {
    return lyc_res.json(lyc_response.lyc_fail(5007, '文件 id 不合法'));
  }

  try {
    const lyc_deleted = await lyc_kb_model.lyc_delete_file(lyc_id);

    if (!lyc_deleted) {
      return lyc_res.json(lyc_response.lyc_fail(5008, `没有找到 id=${lyc_id} 的知识库文件`));
    }

    console.log(`[lyc_kb] 已删除：${lyc_deleted.name}`);

    return lyc_res.json(lyc_response.lyc_success({ id: lyc_id, name: lyc_deleted.name }, '文件已从知识库删除'));
  } catch (lyc_err) {
    console.error('[lyc_kb] 删除失败：', lyc_err.message);
    return lyc_res.json(lyc_response.lyc_fail(5009, `删除失败：${lyc_err.message}`));
  }
}

/**
 * POST /api/kb/ask 基于知识库的问答
 * 流程：取全部片段 → 关键词打分取前 3 → 拼系统提示词 → 调大模型 → 返回回答与引用来源
 */
async function lyc_ask(lyc_req, lyc_res) {
  const lyc_body = lyc_req.body || {};
  const lyc_question = String(lyc_body.question || '').trim();

  if (!lyc_question) {
    return lyc_res.json(lyc_response.lyc_fail(5010, '请先输入问题'));
  }

  if (lyc_question.length > 500) {
    return lyc_res.json(lyc_response.lyc_fail(5011, '问题太长，请控制在 500 字以内'));
  }

  try {
    const lyc_all_chunks = await lyc_kb_model.lyc_get_all_chunks();

    if (!lyc_all_chunks.length) {
      return lyc_res.json(lyc_response.lyc_fail(5012, '知识库还是空的，请先上传文档'));
    }

    const lyc_hits = lyc_text.lyc_rank_chunks(lyc_question, lyc_all_chunks, 3);

    console.log(`[lyc_kb] 检索：问题「${lyc_question}」命中 ${lyc_hits.length} 段`);

    // 命中为空：不调用大模型，直接给出可读提示
    if (!lyc_hits.length) {
      return lyc_res.json(
        lyc_response.lyc_success({ reply: '知识库中没有找到相关内容，请换一种问法，或先上传相关文档。', sources: [], model: '', provider: '' }, '知识库未命中')
      );
    }

    const lyc_context = lyc_hits
      .map(function (lyc_hit, lyc_index) {
        return `[${lyc_index + 1}] 来源：《${lyc_hit.file_name}》第 ${lyc_hit.seq} 段\n${lyc_hit.content}`;
      })
      .join('\n\n');

    const lyc_messages = [
      {
        role: 'system',
        content:
          '你是「lyc 知识库」的问答助手。只依据【知识片段】回答问题，不要编造片段之外的信息。' +
          '如果片段中确实没有答案，请直接回答“知识库中没有找到相关内容”。回答使用中文，简洁清晰，可分点作答。'
      },
      {
        role: 'user',
        content: `【知识片段】\n${lyc_context}\n\n【问题】${lyc_question}`
      }
    ];

    // 课程要求：把发送给大模型的数据输出到控制台
    console.log('[lyc_kb] 发送给大模型的数据：', JSON.stringify({ provider: lyc_body.provider || 'siliconflow', messages: lyc_messages }, null, 2));

    const lyc_result = await lyc_chat_model.lyc_chat_completion({
      provider: lyc_body.provider,
      messages: lyc_messages,
      temperature: 0.2,
      max_tokens: 800
    });

    // 课程要求：把接收自大模型的数据输出到控制台
    console.log('[lyc_kb] 接收自大模型的数据：', JSON.stringify(lyc_result, null, 2));

    return lyc_res.json(
      lyc_response.lyc_success(
        {
          reply: lyc_result.content,
          model: lyc_result.model,
          provider: lyc_result.provider,
          sources: lyc_hits.map(function (lyc_hit) {
            return {
              file_id: lyc_hit.file_id,
              file_name: lyc_hit.file_name,
              seq: lyc_hit.seq,
              score: lyc_hit.score,
              snippet: lyc_hit.content.slice(0, 90)
            };
          })
        },
        '知识库问答成功'
      )
    );
  } catch (lyc_err) {
    console.error('[lyc_kb] 问答失败：', lyc_err.message);
    return lyc_res.json(lyc_response.lyc_fail(lyc_err.lyc_code || 5013, lyc_err.message));
  }
}

module.exports = {
  lyc_upload,
  lyc_list_files,
  lyc_remove_file,
  lyc_ask
};
