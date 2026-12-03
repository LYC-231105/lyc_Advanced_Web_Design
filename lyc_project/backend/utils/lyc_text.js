/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：知识库文本处理工具 —— 文本清洗、分片、中文二元分词与关键词打分检索
 */

const lyc_chunk_size = 300;
const lyc_chunk_overlap = 60;

// 统一换行、压缩空白，避免分片里出现大量空行
function lyc_normalize_text(lyc_text) {
  return String(lyc_text || '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

// 按段落尽量对齐地切分，超长段落再强制按长度切
function lyc_split_text(lyc_text) {
  const lyc_clean = lyc_normalize_text(lyc_text);

  if (!lyc_clean) {
    return [];
  }

  const lyc_paragraphs = lyc_clean.split('\n');
  const lyc_chunks = [];
  let lyc_buffer = '';

  function lyc_flush() {
    if (lyc_buffer.trim()) {
      lyc_chunks.push(lyc_buffer.trim());
    }
    lyc_buffer = '';
  }

  lyc_paragraphs.forEach(function (lyc_paragraph) {
    const lyc_line = lyc_paragraph.trim();

    if (!lyc_line) {
      return;
    }

    // 单段过长：先冲掉已有内容，再把长段按窗口切分
    if (lyc_line.length > lyc_chunk_size) {
      lyc_flush();
      let lyc_start = 0;
      while (lyc_start < lyc_line.length) {
        lyc_chunks.push(lyc_line.slice(lyc_start, lyc_start + lyc_chunk_size).trim());
        lyc_start += lyc_chunk_size - lyc_chunk_overlap;
      }
      return;
    }

    if ((lyc_buffer + '\n' + lyc_line).length > lyc_chunk_size) {
      lyc_flush();
    }

    lyc_buffer = lyc_buffer ? lyc_buffer + '\n' + lyc_line : lyc_line;
  });

  lyc_flush();

  return lyc_chunks.filter(function (lyc_item) {
    return lyc_item.length > 0;
  });
}

// 中文取二字组合，英文数字按单词，作为检索关键词
function lyc_tokenize(lyc_text) {
  const lyc_lower = String(lyc_text || '').toLowerCase();
  const lyc_tokens = [];
  const lyc_stop = '的了和是在有就都而及与着或一个我们你们他们这那为对以于';

  const lyc_latin = lyc_lower.match(/[a-z0-9_]{2,}/g) || [];
  lyc_latin.forEach(function (lyc_word) {
    lyc_tokens.push(lyc_word);
  });

  const lyc_cjk_runs = lyc_lower.match(/[\u4e00-\u9fa5]{2,}/g) || [];
  lyc_cjk_runs.forEach(function (lyc_run) {
    for (let lyc_i = 0; lyc_i < lyc_run.length - 1; lyc_i++) {
      const lyc_bigram = lyc_run.slice(lyc_i, lyc_i + 2);
      if (lyc_stop.indexOf(lyc_bigram) === -1) {
        lyc_tokens.push(lyc_bigram);
      }
    }
    // 单字关键词补一份，避免两字组合切不准
    for (let lyc_j = 0; lyc_j < lyc_run.length; lyc_j++) {
      if (lyc_stop.indexOf(lyc_run[lyc_j]) === -1) {
        lyc_tokens.push(lyc_run[lyc_j]);
      }
    }
  });

  return lyc_tokens;
}

/**
 * 关键词打分检索（简化版 BM25 思路）
 * @param {string} lyc_question 用户问题
 * @param {Array} lyc_chunks [{ id, file_id, seq, content, file_name }]
 * @param {number} lyc_top_k 返回条数
 */
function lyc_rank_chunks(lyc_question, lyc_chunks, lyc_top_k) {
  const lyc_query_tokens = lyc_tokenize(lyc_question);

  if (!lyc_query_tokens.length || !lyc_chunks.length) {
    return [];
  }

  const lyc_doc_tokens = lyc_chunks.map(function (lyc_chunk) {
    const lyc_map = new Map();
    lyc_tokenize(lyc_chunk.content).forEach(function (lyc_token) {
      lyc_map.set(lyc_token, (lyc_map.get(lyc_token) || 0) + 1);
    });
    return lyc_map;
  });

  const lyc_total = lyc_chunks.length;
  const lyc_scored = [];

  lyc_chunks.forEach(function (lyc_chunk, lyc_index) {
    const lyc_map = lyc_doc_tokens[lyc_index];
    let lyc_score = 0;
    let lyc_hit = 0;

    lyc_query_tokens.forEach(function (lyc_token) {
      const lyc_tf = lyc_map.get(lyc_token) || 0;
      if (!lyc_tf) {
        return;
      }
      let lyc_df = 0;
      lyc_doc_tokens.forEach(function (lyc_other) {
        if (lyc_other.has(lyc_token)) {
          lyc_df++;
        }
      });
      const lyc_idf = Math.log(1 + lyc_total / (1 + lyc_df));
      lyc_score += (1 + Math.log(lyc_tf)) * lyc_idf;
      lyc_hit++;
    });

    if (lyc_score > 0) {
      lyc_scored.push({
        chunk: lyc_chunk,
        score: lyc_score,
        hit: lyc_hit
      });
    }
  });

  lyc_scored.sort(function (lyc_a, lyc_b) {
    return lyc_b.score - lyc_a.score;
  });

  const lyc_picked = (lyc_scored.length ? lyc_scored : []).slice(0, lyc_top_k || 3);

  return lyc_picked.map(function (lyc_item) {
    return Object.assign({}, lyc_item.chunk, {
      score: Number(lyc_item.score.toFixed(3)),
      hit: lyc_item.hit
    });
  });
}

module.exports = {
  lyc_normalize_text,
  lyc_split_text,
  lyc_tokenize,
  lyc_rank_chunks
};
