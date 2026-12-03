/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-19 | 大模型：DeepSeek-V4.1-Flash
 * 说明：统一 JSON 响应格式封装 { code, msg, data }
 */
function lyc_success(lyc_data = null, lyc_msg = '操作成功') {
  return { code: 0, msg: lyc_msg, data: lyc_data };
}

function lyc_fail(lyc_code = 1, lyc_msg = '操作失败', lyc_data = null) {
  return { code: lyc_code, msg: lyc_msg, data: lyc_data };
}

module.exports = { lyc_success, lyc_fail };
