/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-19 | 大模型：DeepSeek-V4.1-Flash
 * 说明：科技新闻控制器（MVC 中的 Controller）
 */
const lyc_news_model = require('../models/lyc_news_model');
const lyc_response = require('../utils/lyc_response');

// GET /api/news 返回全部科技新闻（按发布时间倒序）
async function lyc_list_news(lyc_req, lyc_res) {
  try {
    const lyc_rows = await lyc_news_model.lyc_get_all_news();
    console.log(`[lyc_news] 查询成功，共 ${lyc_rows.length} 条`);
    return lyc_res.json(lyc_response.lyc_success({ total: lyc_rows.length, list: lyc_rows }, '新闻列表获取成功'));
  } catch (lyc_err) {
    console.error('[lyc_news] 查询失败：', lyc_err.message);
    return lyc_res.json(lyc_response.lyc_fail(2001, `新闻数据查询失败：${lyc_err.message}`));
  }
}

module.exports = { lyc_list_news };
