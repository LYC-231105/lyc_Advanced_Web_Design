/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：一次性初始化脚本 —— 生成 2 个知识库示例文件（docx + txt），解析后写入 lyc_kb_file / lyc_kb_chunk
 * 执行：node scripts/lyc_seed_kb.js
 */
const lyc_fs = require('fs');
const lyc_path = require('path');
const lyc_jszip = require('jszip');

// 脚本独立运行，需要自己加载 .env
require('dotenv').config({ path: lyc_path.join(__dirname, '..', '.env') });

const lyc_parser = require('../services/lyc_parser');
const lyc_text = require('../utils/lyc_text');
const lyc_kb_model = require('../models/lyc_kb_model');

const lyc_out_dir = lyc_path.join(__dirname, '..', 'knowledge_base');

const lyc_docx_paragraphs = [
  '中华美食街 · 客服知识库',
  '一、营业时间',
  '周一至周五 10:00 至 22:00；周六、周日及法定节假日 09:30 至 22:30。',
  '最晚点餐时间为打烊前 30 分钟，即平日 21:30、节假日 22:00。',
  '春节除夕当天只营业到 18:00，年初一至初三 11:00 开始营业。',
  '二、招牌菜',
  '老灶牛肉面 32 元，选用黄牛腱子肉，每天现炖 4 小时，可选宽面或细面。',
  '秘制酱鸭 58 元，整只卤制，建议两人分享，可免费斩件。',
  '现炸酥肉 28 元，现点现炸，出餐约 12 分钟，可搭配椒盐或酸甜酱。',
  '手工酸辣粉 18 元，可选微辣、中辣、特辣，默认中辣。',
  '桂花糖芋苗 12 元，甜品，仅堂食供应，不参与外卖满减。',
  '时令小炒每日不同，以店内黑板菜单为准，均价 26 元至 38 元。',
  '三、配送范围',
  '以美食街为中心 5 公里内提供外卖配送，超出范围可到店自取。',
  '起送金额 25 元，配送费 3 元，单笔满 88 元免配送费。',
  '配送时间为每天 11:00 至 21:00，高峰期可能延迟 20 分钟左右。',
  '雨雪天气配送时间会延长，骑手到达前会电话联系。',
  '外卖餐品使用可降解餐盒，汤类单独密封，收到后请尽快食用。',
  '四、退换与售后',
  '餐品出现质量问题，请在收到餐品 30 分钟内联系客服，可全额退款或重做。',
  '因个人口味偏好提出的退换，门店不予受理，请下单前确认辣度与配料。',
  '漏送、错送请在 2 小时内反馈，核实后补送或退款。',
  '五、门店与预约',
  '门店地址：美食街 3 号楼 1 层 108 号，地铁 2 号线美食街站 B 口步行 200 米。',
  '店内共 26 桌，其中包间 4 个，包间需提前一天电话预约。',
  '支持微信、支付宝、银行卡与现金支付，暂不支持境外信用卡。',
  '消费满 200 元可开具电子发票，请提供抬头与税号。',
  '六、留言与回复',
  '非营业时间咨询会转为留言，客服会在次日 10:00 前通过电话或短信回复。',
  '投诉建议可发送至客服邮箱 service@zhmsj.example.com，三个工作日内答复。'
];

function lyc_escape_xml(lyc_raw) {
  return String(lyc_raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// 用 JSZip 拼一个最小可用的 docx（Word 能打开，mammoth 能解析）
async function lyc_build_docx(lyc_lines) {
  const lyc_zip = new lyc_jszip();

  lyc_zip.file(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '</Types>'
  );

  lyc_zip.file(
    '_rels/.rels',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '</Relationships>'
  );

  const lyc_body = lyc_lines
    .map(function (lyc_line) {
      return `<w:p><w:r><w:t xml:space="preserve">${lyc_escape_xml(lyc_line)}</w:t></w:r></w:p>`;
    })
    .join('');

  lyc_zip.file(
    'word/document.xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      `<w:body>${lyc_body}</w:body></w:document>`
  );

  return lyc_zip.generateAsync({ type: 'nodebuffer' });
}

const lyc_txt_content = [
  '科技资讯与图文展示平台 · 使用说明',
  '',
  '一、平台页面',
  'index.html 首页，展示姓名 lyc、学号 24001010817、项目类别与全部页面入口，右侧为 Canvas 粒子动画。',
  'news.html 科技新闻，从 MySQL 表 lyc_news 读取 8 条新闻，按发布时间倒序，左图右文排版。',
  'gallery.html 图文列表，从 lyc_gallery 读取 8 条图文，封面比例 4:3，图片失败显示占位色块。',
  'database.html 数据库连接测试，输入用户名和密码调用 /api/db-test，成功绿色、失败红色。',
  'chat.html AI 聊天，支持硅基流动与七牛云切换，保留多轮对话，等待时显示正在思考。',
  'service.html 在线客服，使用客服人设，只回答营业时间、招牌菜、配送范围三类问题。',
  'kb.html 知识库问答，上传文档后基于知识库检索回答，可查看引用来源并删除文件。',
  'vision.html 图像识别，上传图片后由视觉模型返回中文描述。',
  '',
  '二、接口说明',
  'GET /api/health 健康检查，返回服务名与端口 8817。',
  'POST /api/chat 转发对话到大模型，请求体包含 provider 与 messages。',
  'GET /api/kb/files 返回知识库文件清单与分片总数。',
  'POST /api/kb/upload 上传 doc、docx、ppt、pptx、pdf、txt 文件并解析入库。',
  'DELETE /api/kb/files/:id 删除知识库文件及其全部片段。',
  'POST /api/kb/ask 基于知识库检索并回答，返回 reply 与 sources。',
  'POST /api/vision 上传图片，返回视觉模型生成的图片描述。',
  '',
  '三、目录与规范',
  '前端在 frontend 目录，只使用原生 HTML、CSS、JavaScript，不引入任何框架与 CDN。',
  '后端在 backend 目录，采用 Node.js、Express 与 MVC 分层，控制器在 controllers，模型在 models。',
  'CSS 类名、JS 变量与函数、数据库表名统一以 lyc_ 开头。',
  '数据库凭据与大模型 Key 只写在 backend/.env，前端代码中不允许出现。',
  '',
  '四、数据库表',
  'lyc_news 科技新闻表，字段包含标题、摘要、正文、来源、发布时间与封面图。',
  'lyc_gallery 图文表，字段包含标题、描述、图片地址、分类与创建时间。',
  'lyc_kb_file 知识库文件表，记录文件名、扩展名、大小、字符数与分片数。',
  'lyc_kb_chunk 知识库分片表，记录文件 id、序号与分片文本，用于关键词检索。',
  '',
  '五、常见问题',
  '问：为什么 API Key 不能写在前端？答：网页代码公开，Key 会被任何人看到并盗用。',
  '问：知识库支持哪些格式？答：doc、docx、ppt、pptx、pdf、txt，单文件不超过 10MB。',
  '问：回答没有引用知识库内容怎么办？答：先确认问题关键词与文档内容一致，再尝试换一种问法。',
  '问：修改 .env 后为什么没有生效？答：环境变量在启动时读取，需要重启后端服务。'
].join('\n');

async function lyc_import(lyc_file_name, lyc_buffer, lyc_ext) {
  const lyc_exists = await lyc_kb_model.lyc_find_file_by_name(lyc_file_name);

  // 重复执行时先删旧数据，保证脚本可重复运行
  if (lyc_exists) {
    await lyc_kb_model.lyc_delete_file(lyc_exists.id);
    console.log(`已存在，先删除旧数据：${lyc_file_name}`);
  }

  const lyc_content = await lyc_parser.lyc_parse_file(lyc_buffer, lyc_ext);
  const lyc_chunks = lyc_text.lyc_split_text(lyc_content);
  const lyc_saved = await lyc_kb_model.lyc_save_file(
    {
      name: lyc_file_name,
      ext: lyc_ext,
      size: lyc_buffer.length,
      char_count: lyc_content.length,
      chunk_count: lyc_chunks.length
    },
    lyc_chunks
  );

  console.log(`已导入：${lyc_file_name}（${lyc_ext}）字符 ${lyc_content.length}，分片 ${lyc_saved.chunk_count}`);
}

(async () => {
  if (!lyc_fs.existsSync(lyc_out_dir)) {
    lyc_fs.mkdirSync(lyc_out_dir, { recursive: true });
  }

  const lyc_docx_buffer = await lyc_build_docx(lyc_docx_paragraphs);
  const lyc_docx_file = lyc_path.join(lyc_out_dir, '中华美食街客服知识库.docx');
  lyc_fs.writeFileSync(lyc_docx_file, lyc_docx_buffer);

  const lyc_txt_file = lyc_path.join(lyc_out_dir, '平台使用说明.txt');
  lyc_fs.writeFileSync(lyc_txt_file, lyc_txt_content, 'utf8');

  await lyc_import('中华美食街客服知识库.docx', lyc_docx_buffer, 'docx');
  await lyc_import('平台使用说明.txt', Buffer.from(lyc_txt_content, 'utf8'), 'txt');

  const lyc_stat = await lyc_kb_model.lyc_count_files();
  console.log(`知识库文件 ${lyc_stat.lyc_total} 个，分片 ${lyc_stat.lyc_chunks} 段`);
  process.exit(0);
})().catch((lyc_err) => {
  console.error('初始化失败：', lyc_err.message);
  process.exit(1);
});
