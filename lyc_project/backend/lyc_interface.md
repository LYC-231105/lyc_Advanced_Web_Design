<!-- 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-19 | 大模型：DeepSeek-V4.1-Flash -->

# 接口记录（按创建 / 修改顺序追加）

> 统一响应格式：`{ "code": 0, "msg": "提示信息", "data": {...} }`，code=0 表示成功，非 0 表示失败。
> 服务地址：`http://localhost:8817`，所有接口以 `/api/` 为前缀。

---

## 2026-11-19 健康检查接口

- 接口路径：`/api/health`
- HTTP 方法：`GET`
- 请求参数：无

示例请求：

```
GET http://localhost:8817/api/health
```

响应格式：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "service": "lyc-fullstack-api",
    "port": 8817,
    "time": "2026/11/19 13:50:46"
  }
}
```

- 修改时间：2026-11-19

---

## 2026-11-19 数据库连接测试接口

- 接口路径：`/api/db-test`
- HTTP 方法：`POST`
- 请求参数（JSON Body）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| user | string | 是 | MySQL 用户名，为空时取 `.env` 的 DB_USER |
| password | string | 是 | MySQL 密码，为空时取 `.env` 的 DB_PASSWORD |

示例请求：

```
POST http://localhost:8817/api/db-test
Content-Type: application/json

{ "user": "root", "password": "你的数据库密码" }
```

成功响应示例：

```json
{
  "code": 0,
  "msg": "数据库连接成功",
  "data": {
    "version": "8.0.30",
    "host": "localhost",
    "user": "root",
    "serverTime": "2026-11-19T05:50:50.000Z"
  }
}
```

失败响应示例：

```json
{
  "code": 1002,
  "msg": "数据库连接失败：Access denied for user 'root'@'localhost' (using password: YES)",
  "data": null
}
```

- 修改时间：2026-11-19

---

## 2026-11-19 科技新闻列表接口

- 接口路径：`/api/news`
- HTTP 方法：`GET`
- 请求参数：无（返回全部新闻，按 `publish_time` 倒序）

示例请求：

```
GET http://localhost:8817/api/news
```

响应格式：

```json
{
  "code": 0,
  "msg": "新闻列表获取成功",
  "data": {
    "total": 8,
    "list": [
      {
        "id": 1,
        "title": "国产多模态大模型发布，端侧实时视频理解成亮点",
        "summary": "新一代国产多模态大模型正式发布，可在手机端实时理解视频内容，推理延迟低于 80 毫秒。",
        "content": "国内人工智能团队今日发布新一代多模态大模型……",
        "source": "新华社",
        "publish_time": "2026-11-18 09:30",
        "cover_img": "https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=...&image_size=landscape_4_3"
      }
    ]
  }
}
```

失败响应示例：

```json
{
  "code": 2001,
  "msg": "新闻数据查询失败：数据库连接异常",
  "data": null
}
```

- 修改时间：2026-11-19

---

## 2026-11-19 图文列表接口

- 接口路径：`/api/gallery`
- HTTP 方法：`GET`
- 请求参数：无（返回全部图文，按 `create_time` 倒序）

示例请求：

```
GET http://localhost:8817/api/gallery
```

响应格式：

```json
{
  "code": 0,
  "msg": "图文列表获取成功",
  "data": {
    "total": 8,
    "list": [
      {
        "id": 1,
        "title": "AI 芯片特写",
        "description": "纳米级制程的 AI 芯片，承载着大模型训练所需的算力。",
        "img_url": "https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=...&image_size=landscape_4_3",
        "category": "芯片算力",
        "create_time": "2026-11-18 10:00"
      }
    ]
  }
}
```

失败响应示例：

```json
{
  "code": 3001,
  "msg": "图文数据查询失败：数据库连接异常",
  "data": null
}
```

- 修改时间：2026-11-19

---

## 2026-11-23 大模型平台清单接口

- 接口路径：`/api/chat/providers`
- HTTP 方法：`GET`
- 请求参数：无（只返回平台名与模型名，**不返回 API Key**）

示例请求：

```
GET http://localhost:8817/api/chat/providers
```

响应格式：

```json
{
  "code": 0,
  "msg": "平台清单获取成功",
  "data": {
    "default_provider": "siliconflow",
    "list": [
      { "id": "siliconflow", "label": "硅基流动", "model": "deepseek-ai/DeepSeek-V4-Flash", "ready": true },
      { "id": "qiniu", "label": "七牛云", "model": "qiniu/conatus-free", "ready": true }
    ]
  }
}
```

- 修改时间：2026-11-23

---

## 2026-11-23 AI 聊天 / 在线客服对话接口

- 接口路径：`/api/chat`
- HTTP 方法：`POST`
- 说明：AI 聊天页与在线客服页共用此接口，差别只在请求体第一条 `system` 消息（人设）。Key 由后端从 `backend/.env` 读取，前端不接触。
- 请求参数（JSON Body）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| provider | string | 否 | `siliconflow` 或 `qiniu`，缺省为 `siliconflow` |
| messages | array | 是 | 完整对话历史，元素为 `{ role, content }`，role 只能是 system / user / assistant；最多 40 条，单条 ≤ 4000 字，总计 ≤ 20000 字 |
| temperature | number | 否 | 默认 0.7，越高越发散 |
| max_tokens | number | 否 | 默认 1024，太小会出现回答被截断 |

示例请求：

```
POST http://localhost:8817/api/chat
Content-Type: application/json

{
  "provider": "siliconflow",
  "messages": [
    { "role": "system", "content": "你是一个有用的助手，回答准确、简洁，使用中文。" },
    { "role": "user", "content": "你好，请用一句话介绍你自己" }
  ]
}
```

成功响应示例：

```json
{
  "code": 0,
  "msg": "大模型回答成功",
  "data": {
    "reply": "你好！我是 DeepSeek，一个乐于为你解答问题的 AI 助手。",
    "model": "deepseek-ai/DeepSeek-V4-Flash",
    "provider": "硅基流动",
    "usage": { "prompt_tokens": 24, "completion_tokens": 32, "total_tokens": 56 }
  }
}
```

失败响应示例（参数校验、Key 缺失、平台报错）：

```json
{ "code": 4000, "msg": "messages 必须是非空数组", "data": null }
{ "code": 4001, "msg": "平台「七牛云」尚未配置 API Key，请在 backend/.env 中补充", "data": null }
{ "code": 4002, "msg": "无法连接大模型平台：fetch failed", "data": null }
{ "code": 4003, "msg": "硅基流动调用失败：API Key 无效或已失效，请检查 backend/.env 中的 Key（Invalid token）", "data": null }
{ "code": 4004, "msg": "大模型返回了空内容，请重试或换一个平台", "data": null }
```

- 修改时间：2026-11-23

---

## 2026-11-23 知识库文件清单接口

- 接口路径：`/api/kb/files`
- HTTP 方法：`GET`
- 请求参数：无

响应示例：

```json
{
  "code": 0,
  "msg": "知识库文件获取成功",
  "data": {
    "total": 2,
    "chunks": 8,
    "supported": ["txt", "md", "doc", "docx", "ppt", "pptx", "pdf"],
    "list": [
      {
        "id": 6,
        "name": "平台使用说明.txt",
        "ext": "txt",
        "size": 2805,
        "char_count": 1338,
        "chunk_count": 5,
        "create_time": "2026-11-23 14:00"
      }
    ]
  }
}
```

- 修改时间：2026-11-23

---

## 2026-11-23 知识库文件上传接口

- 接口路径：`/api/kb/upload`
- HTTP 方法：`POST`
- Content-Type：`multipart/form-data`
- 请求参数：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| file | File | 是 | 支持 doc / docx / ppt / pptx / pdf / txt / md，单文件 ≤ 10MB；同名文件需先删除 |

示例请求：

```
POST http://localhost:8817/api/kb/upload
Content-Type: multipart/form-data

file=@中华美食街客服知识库.docx
```

成功响应：

```json
{
  "code": 0,
  "msg": "文件已解析并加入知识库",
  "data": {
    "id": 5,
    "name": "中华美食街客服知识库.docx",
    "ext": "docx",
    "format": "Word 文档",
    "char_count": 875,
    "chunk_count": 3
  }
}
```

失败响应：

```json
{ "code": 5000, "msg": "文件超过 10MB，请压缩后再上传", "data": null }
{ "code": 5002, "msg": "文件解析失败（.docx）：...", "data": null }
{ "code": 5003, "msg": "没有从 .pdf 文件中解析出文字，可能是扫描件或空文件", "data": null }
{ "code": 5004, "msg": "知识库中已经有同名文件「平台使用说明.txt」，请先删除或改名", "data": null }
```

- 修改时间：2026-11-23

---

## 2026-11-23 知识库文件删除接口

- 接口路径：`/api/kb/files/:id`
- HTTP 方法：`DELETE`
- 请求参数：路径参数 `id`（知识库文件 id）

示例请求：

```
DELETE http://localhost:8817/api/kb/files/7
```

响应示例：

```json
{ "code": 0, "msg": "文件已从知识库删除", "data": { "id": 7, "name": "美食街会员活动.pptx" } }
```

- 修改时间：2026-11-23

---

## 2026-11-23 知识库问答接口（RAG）

- 接口路径：`/api/kb/ask`
- HTTP 方法：`POST`
- 说明：取出全部片段 → 中文二元分词做关键词打分 → 取前 3 段拼上下文 → 调用大模型回答，返回回答与引用来源。后端控制台会打印发送给大模型的数据与接收到的数据。
- 请求参数（JSON Body）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| question | string | 是 | 问题，≤ 500 字 |
| provider | string | 否 | `siliconflow` 或 `qiniu`，默认 `siliconflow` |

示例请求：

```
POST http://localhost:8817/api/kb/ask
Content-Type: application/json

{ "question": "中华美食街的营业时间是几点？", "provider": "siliconflow" }
```

成功响应示例：

```json
{
  "code": 0,
  "msg": "知识库问答成功",
  "data": {
    "reply": "周一至周五 10:00 至 22:00；周六、周日及法定节假日 09:30 至 22:30。",
    "model": "deepseek-ai/DeepSeek-V4-Flash",
    "provider": "硅基流动",
    "sources": [
      {
        "file_id": 5,
        "file_name": "中华美食街客服知识库.docx",
        "seq": 1,
        "score": 26.875,
        "snippet": "中华美食街 · 客服知识库 一、营业时间 周一至周五 10:00 至 22:00 ..."
      }
    ]
  }
}
```

失败响应：

```json
{ "code": 5010, "msg": "请先输入问题", "data": null }
{ "code": 5012, "msg": "知识库还是空的，请先上传文档", "data": null }
```

- 修改时间：2026-11-23

---

## 2026-11-23 图像识别接口

- 接口路径：`/api/vision`
- HTTP 方法：`POST`
- Content-Type：`multipart/form-data`
- 说明：复用 `.env` 中的 `SILICONFLOW_API_KEY` / `SILICONFLOW_BASE_URL`，视觉模型由 `SILICONFLOW_VISION_MODEL` 指定（默认 `Qwen/Qwen3-VL-8B-Instruct`）。
- 请求参数：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| image | File | 是 | png / jpg / webp / gif / bmp，单张 ≤ 8MB |
| prompt | string | 否 | 自定义识别要求，缺省使用默认描述提示词 |

示例请求：

```
POST http://localhost:8817/api/vision
Content-Type: multipart/form-data

image=@screen.png
prompt=请描述这张图片的主要内容和可见文字
```

成功响应示例：

```json
{
  "code": 0,
  "msg": "图像识别成功",
  "data": {
    "description": "这张图片展示了 MySQL Workbench 的导航器面板，左侧 SCHEMAS 列表中有 hongmeng、library、root、sakila 等数据库。",
    "model": "Qwen/Qwen3-VL-8B-Instruct",
    "usage": { "prompt_tokens": 239, "completion_tokens": 310, "total_tokens": 549 }
  }
}
```

失败响应：

```json
{ "code": 6000, "msg": "没有收到图片，请先选择一张图片", "data": null }
{ "code": 6005, "msg": "不支持的图片格式：image/svg+xml，请上传 png / jpg / webp / gif", "data": null }
{ "code": 6003, "msg": "视觉模型调用失败（HTTP 400）：...", "data": null }
```

- 修改时间：2026-11-23

---

## 2026-11-23 语音识别接口

- 接口路径：`/api/asr`
- HTTP 方法：`POST`
- Content-Type：`multipart/form-data`
- 说明：复用 `.env` 中的 `QINIU_API_KEY` / `QINIU_BASE_URL`，调用七牛云 OpenAI 兼容接口 `/audio/transcriptions`，语音模型由 `QINIU_ASR_MODEL` 指定（`qwen-audio-3.0-asr-flash`，即 Qwen-Audio-3.0-ASR-Flash）。后端控制台会打印发送给大模型的数据（模型、文件名、格式、大小）与接收自大模型的数据。
- 请求参数：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| audio | File | 是 | wav / mp3 / m4a / aac / flac / ogg / opus / webm，单文件 ≤ 20MB |

示例请求：

```
POST http://localhost:8817/api/asr
Content-Type: multipart/form-data

audio=@lyc_asr_sample.wav
```

成功响应示例：

```json
{
  "code": 0,
  "msg": "语音识别成功",
  "data": {
    "text": "你好，今天天气怎么样？请帮我打开窗帘。",
    "model": "qwen-audio-3.0-asr-flash",
    "usage": { "seconds": 5, "type": "duration" }
  }
}
```

失败响应：

```json
{ "code": 5000, "msg": "文件上传失败：音频超过 20MB，请缩短后重试", "data": null }
{ "code": 7000, "msg": "没有收到音频，请选择文件或先录音", "data": null }
{ "code": 7001, "msg": "尚未配置 QINIU_API_KEY，请在 backend/.env 中补充", "data": null }
{ "code": 7002, "msg": "无法连接七牛语音服务：fetch failed", "data": null }
{ "code": 7003, "msg": "语音识别失败（HTTP 400）：...", "data": null }
{ "code": 7004, "msg": "识别结果为空，请换一段语音或检查音频格式", "data": null }
{ "code": 7005, "msg": "没有识别到语音内容，请确认录音不是静音后重试", "data": null }
{ "code": 7006, "msg": "不支持的音频格式 .svg，请上传 .wav / .mp3 / ...", "data": null }
```

- 修改时间：2026-11-23
