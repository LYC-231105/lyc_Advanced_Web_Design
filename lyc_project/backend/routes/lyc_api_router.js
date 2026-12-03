/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：/api 业务路由集中注册
 */
const lyc_express = require('express');
const lyc_multer = require('multer');
const lyc_db_controller = require('../controllers/lyc_db_controller');
const lyc_news_controller = require('../controllers/lyc_news_controller');
const lyc_gallery_controller = require('../controllers/lyc_gallery_controller');
const lyc_chat_controller = require('../controllers/lyc_chat_controller');
const lyc_kb_controller = require('../controllers/lyc_kb_controller');
const lyc_vision_controller = require('../controllers/lyc_vision_controller');
const lyc_asr_controller = require('../controllers/lyc_asr_controller');
const lyc_response = require('../utils/lyc_response');

const lyc_router = lyc_express.Router();

// 文件先放内存，解析完直接入库，不落地临时文件
const lyc_kb_upload = lyc_multer({ storage: lyc_multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
const lyc_image_upload = lyc_multer({ storage: lyc_multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });
const lyc_audio_upload = lyc_multer({ storage: lyc_multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

// 统一处理 multer 的报错（超限等），保持 { code, msg, data } 格式
function lyc_single(lyc_middleware, lyc_oversize_msg) {
  return function (lyc_req, lyc_res, lyc_next) {
    lyc_middleware(lyc_req, lyc_res, function (lyc_err) {
      if (!lyc_err) {
        return lyc_next();
      }
      const lyc_msg = lyc_err.code === 'LIMIT_FILE_SIZE' ? lyc_oversize_msg : `文件上传失败：${lyc_err.message}`;
      return lyc_res.json(lyc_response.lyc_fail(5000, lyc_msg));
    });
  };
}

// 数据库连接测试
lyc_router.post('/db-test', lyc_db_controller.lyc_test_database);

// 科技新闻列表
lyc_router.get('/news', lyc_news_controller.lyc_list_news);

// 图文列表
lyc_router.get('/gallery', lyc_gallery_controller.lyc_list_gallery);

// 大模型平台清单（不含 Key）
lyc_router.get('/chat/providers', lyc_chat_controller.lyc_get_providers);

// AI 聊天 / 在线客服 共用的对话转发接口
lyc_router.post('/chat', lyc_chat_controller.lyc_chat);

// 知识库：文件清单、上传、删除、基于知识库的问答
lyc_router.get('/kb/files', lyc_kb_controller.lyc_list_files);
lyc_router.post('/kb/upload', lyc_single(lyc_kb_upload.single('file'), '文件超过 10MB，请压缩后再上传'), lyc_kb_controller.lyc_upload);
lyc_router.delete('/kb/files/:id', lyc_kb_controller.lyc_remove_file);
lyc_router.post('/kb/ask', lyc_kb_controller.lyc_ask);

// 图像识别：上传图片返回描述
lyc_router.post('/vision', lyc_single(lyc_image_upload.single('image'), '图片超过 8MB，请压缩后再上传'), lyc_vision_controller.lyc_describe);

// 语音识别：上传音频返回文字
lyc_router.post('/asr', lyc_single(lyc_audio_upload.single('audio'), '音频超过 20MB，请缩短后重试'), lyc_asr_controller.lyc_transcribe);

module.exports = lyc_router;
