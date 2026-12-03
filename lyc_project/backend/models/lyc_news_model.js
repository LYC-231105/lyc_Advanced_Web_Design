/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-19 | 大模型：DeepSeek-V4.1-Flash
 * 说明：科技新闻数据模型（MVC 中的 Model）
 */
const { lyc_pool } = require('../config/lyc_db');

// 查询全部新闻，按发布时间倒序
async function lyc_get_all_news() {
  const lyc_sql = `
    SELECT
      id,
      title,
      summary,
      content,
      source,
      DATE_FORMAT(publish_time, '%Y-%m-%d %H:%i') AS publish_time,
      cover_img
    FROM lyc_news
    ORDER BY publish_time DESC, id DESC
  `;
  const [lyc_rows] = await lyc_pool.query(lyc_sql);
  return lyc_rows;
}

module.exports = { lyc_get_all_news };
