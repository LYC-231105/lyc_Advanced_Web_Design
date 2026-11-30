# 商品评价分析接口

2026-11-30。默认服务地址为 http://127.0.0.1:8817。前端携带 X-Session-Owner 请求头，其值为浏览器首次打开分析页时生成的 UUID，刷新后沿用。该标识用于本机课程演示的会话隔离。JSON 接口成功时返回 code、msg、data，code 为 0。错误使用 HTTP 状态码和同值的非零 code。

| 方法 | 路径 | 输入 | 成功 data |
|---|---|---|---|
| POST | /api/ai/chat | productId 正整数、content 字符串（1 至 2000 字符）、可选 sessionId | sessionId、实际模型 model、校验后的 result、供控制台取证的 traces |
| GET | /api/ai/sessions | 无 | 当前浏览器的会话列表，含 id、title |
| GET | /api/ai/sessions/:id | 会话编号 | 原文、商品编号、模型与 JSON 结果，按生成顺序排列 |
| PATCH | /api/ai/sessions/:id | title，1 至 60 字 | null |
| DELETE | /api/ai/sessions/:id | 会话编号 | null，同时删除该会话的分析记录 |

## 请求与结果示例

```json
{"productId":1,"content":"款式喜欢，可是等了好几天。","sessionId":null}
```

result 的格式示例：

```json
{"sentiment":"neutral","confidence":0.67,"aspects":["外观","物流"],"entities":[],"summary":"喜欢外观，但认为配送慢。","need_review":true}
```

情感仅接受 positive、neutral、negative。置信度范围为 0 至 1，低于 0.7 时必须标记人工复核。实体对象包含原文名称及 brand、product 或 other 类型。后端向模型发送 system 指令、一组 user / assistant 样例和当前评价。每条评价独立分类，历史会话用于回放。最多两次生成，每次上游调用超时为 25 秒，浏览器整次等待上限为 60 秒。

空白或超长输入返回 400，查询不存在的会话返回 404，模型 HTTP 错误或连续格式错误返回 502，缺少模型配置返回 503，上游超时返回 504。终端和浏览器控制台能查看提示词与回复，日志不包含鉴权请求头。

2026-11-30 更新：新增百炼 DeepSeek V4.1 Flash 配置及同源 HTTPS 支持。纯数字、纯标点输入在模型调用前返回 400，并提示补充使用感受。触发并发或当日分析次数限制时返回 429。历史记录保留各次调用实际返回的模型名称。

2026-11-30 端口与跨域复核：商城服务使用 8817，全部 API 支持无 Cookie 的跨域请求，响应头 Access-Control-Allow-Origin 为 *。会话仍按 X-Session-Owner 隔离。已通过 curl 验证跨域 GET 返回 HTTP 200 和标准响应，空参数 POST 返回 HTTP 400。


## AI 导购问答接口（2026-11-30 新增）

| 方法 | 路径 | 输入 | 成功返回 |
|---|---|---|---|
| POST | /api/ai/ask | productId 正整数、question 字符串（1 至 500 字）、可选 product 快照（后台新增商品使用） | SSE 事件流（`text/event-stream`） |
| GET | /api/ai/ask?productId=N | 查询参数 productId | 当前浏览器对该商品的最近 50 条对话记录（含 role、content、reasoning、model） |
| DELETE | /api/ai/ask?productId=N | 查询参数 productId | null，清空该商品的导购对话历史 |

### SSE 事件格式

每次调用启用 `enable_thinking: true`，后端读取该商品资料、买家评价及最近 10 条历史消息后流式转发事件：

```text
event: reasoning
data: {"text":"模型思考片段"}

event: answer
data: {"text":"导购回答片段"}

event: done
data: {"model":"deepseek-v4.1-flash"}

event: error
data: {"msg":"错误提示"}
```

参数校验失败返回 HTTP 400 JSON；与评价分析共用每日额度（`AI_DAILY_LIMIT`），导购并发上限为 3，超限返回 HTTP 429 JSON。

导购模型流式请求的上游超时为 90 秒，浏览器整次等待上限为 120 秒。收到模型流结束标记后，服务端事务保存本轮问答并发送 done 事件。流提前结束时提示重试。浏览器控制台记录发出的提问、接收的回复及结束状态，并记录历史查询与清空的 JSON 响应。服务端终端记录传给模型的请求体及回答。日志字段不含密钥和鉴权头。
