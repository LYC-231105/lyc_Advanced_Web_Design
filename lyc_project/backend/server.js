/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-19 | 大模型：DeepSeek-V4.1-Flash
 * 说明：HTTP 服务启动入口，端口固定 8817
 */
const lyc_app = require('./app');

const lyc_port = 8817;

lyc_app.listen(lyc_port, () => {
  console.log(`Server running at http://localhost:${lyc_port}`);
  console.log(`前端首页：http://localhost:${lyc_port}/index.html`);
});
