/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-19 | 大模型：DeepSeek-V4.1-Flash
 * 说明：Express 应用入口，负责中间件挂载、静态资源托管与路由注册
 */
const lyc_path = require('path');
const lyc_dotenv = require('dotenv');
const lyc_express = require('express');
const lyc_cors = require('cors');

// 优先读取 backend/.env（与启动目录无关）
lyc_dotenv.config({ path: lyc_path.join(__dirname, '.env') });

const lyc_api_router = require('./routes/lyc_api_router');
const lyc_response = require('./utils/lyc_response');

const lyc_app = lyc_express();

// 课程作业配置：开放全部跨域访问
lyc_app.use(lyc_cors());
lyc_app.use(lyc_express.json());
lyc_app.use(lyc_express.urlencoded({ extended: true }));

// 托管前端静态资源
lyc_app.use(lyc_express.static(lyc_path.join(__dirname, '..', 'frontend')));

// 健康检查接口
lyc_app.get('/api/health', (lyc_req, lyc_res) => {
  lyc_res.json(
    lyc_response.lyc_success(
      {
        service: 'lyc-fullstack-api',
        port: 8817,
        time: new Date().toLocaleString('zh-CN')
      },
      'ok'
    )
  );
});

// 业务接口统一挂载在 /api 前缀下
lyc_app.use('/api', lyc_api_router);

// 404 统一响应
lyc_app.use((lyc_req, lyc_res) => {
  lyc_res.status(404).json(lyc_response.lyc_fail(404, `接口不存在：${lyc_req.method} ${lyc_req.originalUrl}`));
});

// 全局异常兜底
lyc_app.use((lyc_err, lyc_req, lyc_res, lyc_next) => {
  console.error('[lyc_app] 服务异常：', lyc_err);
  lyc_res.status(500).json(lyc_response.lyc_fail(500, lyc_err.message || '服务器内部错误'));
});

module.exports = lyc_app;
