/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-19 | 大模型：DeepSeek-V4.1-Flash
 * 说明：图文列表控制器（MVC 中的 Controller）
 */
const lyc_gallery_model = require('../models/lyc_gallery_model');
const lyc_response = require('../utils/lyc_response');

// GET /api/gallery 返回全部图文数据
async function lyc_list_gallery(lyc_req, lyc_res) {
  try {
    const lyc_rows = await lyc_gallery_model.lyc_get_all_gallery();
    console.log(`[lyc_gallery] 查询成功，共 ${lyc_rows.length} 条`);
    return lyc_res.json(lyc_response.lyc_success({ total: lyc_rows.length, list: lyc_rows }, '图文列表获取成功'));
  } catch (lyc_err) {
    console.error('[lyc_gallery] 查询失败：', lyc_err.message);
    return lyc_res.json(lyc_response.lyc_fail(3001, `图文数据查询失败：${lyc_err.message}`));
  }
}

module.exports = { lyc_list_gallery };
