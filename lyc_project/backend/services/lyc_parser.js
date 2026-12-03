/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：知识库文件解析服务，支持 txt / md / doc / docx / ppt / pptx / pdf
 */
const lyc_mammoth = require('mammoth');
const lyc_pdf = require('pdf-parse');
const lyc_word = require('word-extractor');
const lyc_jszip = require('jszip');
const lyc_text = require('../utils/lyc_text');

const lyc_supported = ['txt', 'md', 'doc', 'docx', 'ppt', 'pptx', 'pdf'];

const lyc_ext_label = {
  txt: 'TXT 文本',
  md: 'Markdown',
  doc: 'Word 97-2003',
  docx: 'Word 文档',
  ppt: 'PowerPoint 97-2003',
  pptx: 'PowerPoint 演示文稿',
  pdf: 'PDF'
};

// 解析 PDF：pdf-parse 输出每页文本，再用换行拼回
async function lyc_parse_pdf(lyc_buffer) {
  const lyc_result = await lyc_pdf(lyc_buffer);
  return lyc_result.text || '';
}

// 解析 docx：mammoth 提取纯文本，保留段落换行
async function lyc_parse_docx(lyc_buffer) {
  const lyc_result = await lyc_mammoth.extractRawText({ buffer: lyc_buffer });
  return lyc_result.value || '';
}

// 解析 doc（97-2003 二进制格式）：word-extractor 纯 JS 解析，无需外部程序
async function lyc_parse_doc(lyc_buffer) {
  const lyc_extractor = new lyc_word();
  const lyc_doc = await lyc_extractor.extract(lyc_buffer);
  return lyc_doc.getBody() || '';
}

function lyc_decode_xml(lyc_raw) {
  return lyc_raw
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

// 解析 pptx：解压后读取 ppt/slides/slideN.xml 里的 <a:t> 文本节点
async function lyc_parse_pptx(lyc_buffer) {
  const lyc_zip = await lyc_jszip.loadAsync(lyc_buffer);
  const lyc_slide_names = Object.keys(lyc_zip.files)
    .filter(function (lyc_name) {
      return /^ppt\/slides\/slide\d+\.xml$/.test(lyc_name);
    })
    .sort(function (lyc_a, lyc_b) {
      return Number(lyc_a.match(/\d+/)[0]) - Number(lyc_b.match(/\d+/)[0]);
    });

  const lyc_parts = [];

  for (let lyc_i = 0; lyc_i < lyc_slide_names.length; lyc_i++) {
    const lyc_xml = await lyc_zip.files[lyc_slide_names[lyc_i]].async('string');
    const lyc_matches = lyc_xml.match(/<a:t>[\s\S]*?<\/a:t>/g) || [];
    const lyc_lines = lyc_matches.map(function (lyc_node) {
      return lyc_decode_xml(lyc_node.replace(/<\/?a:t>/g, ''));
    });
    if (lyc_lines.length) {
      lyc_parts.push(`第 ${lyc_i + 1} 页\n` + lyc_lines.join('\n'));
    }
  }

  return lyc_parts.join('\n\n');
}

// 解析 ppt（97-2003 二进制格式）：按 UTF-16LE 抽取可读文本片段
function lyc_parse_ppt(lyc_buffer) {
  const lyc_utf16 = lyc_buffer.toString('utf16le');
  const lyc_runs = lyc_utf16.match(/[\u4e00-\u9fa5A-Za-z0-9，。、；：！？（）《》%\-—.,:!? ]{4,}/g) || [];

  const lyc_seen = new Set();
  const lyc_lines = [];

  lyc_runs.forEach(function (lyc_run) {
    const lyc_line = lyc_run.trim();
    // 过滤二进制噪声：要求至少包含 2 个中文字符或 3 个连续英文字母
    const lyc_has_cjk = (lyc_line.match(/[\u4e00-\u9fa5]/g) || []).length >= 2;
    const lyc_has_word = /[A-Za-z]{3,}/.test(lyc_line);
    if ((lyc_has_cjk || lyc_has_word) && !lyc_seen.has(lyc_line)) {
      lyc_seen.add(lyc_line);
      lyc_lines.push(lyc_line);
    }
  });

  return lyc_lines.join('\n');
}

/**
 * 按扩展名解析文件内容
 * @param {Buffer} lyc_buffer 文件二进制
 * @param {string} lyc_ext 扩展名（不含点，小写）
 */
async function lyc_parse_file(lyc_buffer, lyc_ext) {
  const lyc_name = String(lyc_ext || '').toLowerCase();

  if (lyc_supported.indexOf(lyc_name) === -1) {
    const lyc_err = new Error(`暂不支持 .${lyc_name} 格式，可上传 ${lyc_supported.map(function (item) { return '.' + item; }).join(' / ')}`);
    lyc_err.lyc_code = 5001;
    throw lyc_err;
  }

  let lyc_raw = '';

  try {
    if (lyc_name === 'txt' || lyc_name === 'md') {
      lyc_raw = lyc_buffer.toString('utf8').replace(/^\uFEFF/, '');
    } else if (lyc_name === 'docx') {
      lyc_raw = await lyc_parse_docx(lyc_buffer);
    } else if (lyc_name === 'doc') {
      lyc_raw = await lyc_parse_doc(lyc_buffer);
    } else if (lyc_name === 'pptx') {
      lyc_raw = await lyc_parse_pptx(lyc_buffer);
    } else if (lyc_name === 'ppt') {
      lyc_raw = lyc_parse_ppt(lyc_buffer);
    } else if (lyc_name === 'pdf') {
      lyc_raw = await lyc_parse_pdf(lyc_buffer);
    }
  } catch (lyc_err) {
    const lyc_error = new Error(`文件解析失败（.${lyc_name}）：${lyc_err.message}`);
    lyc_error.lyc_code = 5002;
    throw lyc_error;
  }

  const lyc_clean = lyc_text.lyc_normalize_text(lyc_raw);

  if (!lyc_clean) {
    const lyc_error = new Error(`没有从 .${lyc_name} 文件中解析出文字，可能是扫描件或空文件`);
    lyc_error.lyc_code = 5003;
    throw lyc_error;
  }

  return lyc_clean;
}

module.exports = {
  lyc_parse_file,
  lyc_supported,
  lyc_ext_label
};
