/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-19 | 大模型：DeepSeek-V4.1-Flash
 * 说明：图文数据模型（MVC 中的 Model）
 */
const { lyc_pool } = require('../config/lyc_db');

// 查询全部图文，按创建时间倒序
async function lyc_get_all_gallery() {
  const lyc_sql = `
    SELECT
      id,
      title,
      description,
      img_url,
      category,
      DATE_FORMAT(create_time, '%Y-%m-%d %H:%i') AS create_time
    FROM lyc_gallery
    ORDER BY create_time DESC, id DESC
  `;
  const [lyc_rows] = await lyc_pool.query(lyc_sql);
  return lyc_rows;
}

module.exports = { lyc_get_all_gallery };
