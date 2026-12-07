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

## 商城接口（同源 /api）

JSON 响应统一含 `code`、`message`、`data`，`msg` 为兼容别名。以下写法省略 `/api`。分页从 1 起；`size` 为 1 至 100。

| 方法与路径 | 参数 | 成功时的 data 示例或结构 |
|---|---|---|
| GET shop/products | 可选 q、page、size | 不分页为商品数组；分页为 `{list,total,page,size}` |
| GET shop/products/1 | 路径中的 id | `{id:1,name:"黑色露趾高跟凉鞋",price:199,...}` |
| GET shop/search | q、page、size | `{list:[...],total:1,page:1,size:10}` |
| GET shop/categories | 无 | `[{id:1,name:"女装",sections:[...]}]` |
| GET shop/comments | 可选 productId | `[{id,productId,user,stars,content,time}]` |
| POST auth/register、auth/login | `{phone,password}` | `{token,user:{id,phone,role}}` |
| GET auth/me、POST auth/logout | Bearer 令牌或本站会话 Cookie | 用户对象、null |
| GET admin/stats | 管理员令牌 | `{count,stock,sales,categories:[{id,name,count,stock,sales,sort}]}` |
| GET admin/:entity | q、page、size | `{list,total,page,size}` |
| POST admin/:entity、PUT admin/:entity/:id | 见下方实体字段 | `{id:52}` |
| DELETE admin/:entity/:id | 记录 id | `null` |

entity 可为 products、categories、comments。商品写入 name、brand、price、stock、category，新增还需本地 img；新建和编辑都接受市场价 marketPrice、描述 desc、规格名称 specLabel、规格数组 specs、图集数组 gallery，图片必须是已存在的商城资源。例如 `{"name":"露趾凉鞋","brand":"示例品牌","price":199,"marketPrice":399,"stock":8,"category":"鞋包","img":"img/products/product-1-1.webp","gallery":["img/products/product-1-2.webp"],"desc":"黑色细跟凉鞋","specLabel":"尺码","specs":["37","38"]}`。编辑时省略某个详情字段则保留原值。

分类用 name；评价用 productId、user、stars、content、time。未登录返回 401，非管理员 403，记录不存在 404，重复账号或删除非空分类 409。页面请求后台与 API 均由服务器校验身份。

## 页面内容配置接口（全站 9 个页面 + 全局通用）

静态文案、图片地址、站内链接与输入框占位符统一由 `content-defaults.json` 提供默认值，后台修改后写入 `liang_shop_content` 覆盖默认值；前台只读取当前页面用到的键，接口异常时保留 HTML 原文。

| 方法与路径 | 权限 | 参数与返回 |
|---|---|---|
| GET shop/content/:page | 公开 | `{page,values:{键:值}}`，值为「默认值 + 数据库覆盖值」合并结果 |
| GET admin/content | 管理员 | `{pages:[{page,name,count}],saved}`，saved 为已覆盖的键数 |
| GET admin/content/:page | 管理员 | `{page,name,fields:[{key,scope,label,kind,hint,default}],values}` |
| PUT admin/content/:page | 管理员 | 请求 `{values:{键:值}}`，只写传入的键；返回 `{saved:数量}` |
| DELETE admin/content/:page | 管理员 | 清除该页覆盖值，返回 `{removed:数量}` |

page 取值：index、category、seckill、detail、cart、profile、settings、login、register、messages、admin、frontend。kind 为 text（文本）、placeholder（输入提示）、src（图片）、href（站内链接）。图片必须是 `img/` 下已存在的本地文件，链接只接受站内相对地址，文本最长 1000 字。保存时未出现在请求中的键保持原样，删除接口只影响该页与全局通用。

## 2026-12-07 页面内容配置验收

`PUT /api/admin/content/index`，管理员请求体 `{"values":{"index.title":"课程配置验收"}}`，返回 `{"code":0,"msg":"成功","message":"成功","data":{"saved":1}}`。随后 `GET /api/shop/content/index` 的 `data.values["index.title"]` 为新值。`DELETE /api/admin/content/index` 无请求体，单个覆盖项的响应为 `{"code":0,"msg":"成功","message":"成功","data":{"removed":1}}`，再次读取为默认标题。
