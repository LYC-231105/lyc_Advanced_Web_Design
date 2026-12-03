# 养老服务平台 · Supabase 云端数据库作业

对应课件：`supabase-lesson`（建好一个云端数据库，再让 AI 直接替你建表）

## 一、项目信息

| 项目 | 值 |
|---|---|
| Project URL | `https://tfsmqnbzbfxundtvobpv.supabase.co` |
| project-ref | `tfsmqnbzbfxundtvobpv` |
| 数据库密码 | `XXXX`（已按课件要求打码，原始密码只存在个人记事本） |
| anon key | 见 `index.html` 顶部配置（公开可读密钥） |
| MCP 地址 | `https://mcp.supabase.com/mcp?project_ref=tfsmqnbzbfxundtvobpv&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching%2Cfeedback%2Cnotebooks` |

## 二、表结构（3 张关联表）

### 1. elders —— 老人档案

| 字段 | 类型 | 约束 / 说明 |
|---|---|---|
| id | bigint | 主键，identity 自增 |
| name | text | 非空，老人姓名 |
| age | int | 50–120 |
| gender | text | 男 / 女 |
| phone | text | 联系电话 |
| address | text | 居住地址 |
| care_level | text | 自理 / 半自理 / 失能 |
| family_contact | text | 家属联系人及电话 |
| created_at | timestamptz | 默认 now() |

### 2. services —— 服务项目

| 字段 | 类型 | 约束 / 说明 |
|---|---|---|
| id | bigint | 主键，identity 自增 |
| name | text | 服务名称 |
| category | text | 家政服务 / 生活照料 / 医疗陪护 / 助餐服务 等 |
| description | text | 服务说明 |
| price | numeric(10,2) | ≥ 0，0 表示公益免费 |
| duration_min | int | > 0，单次时长（分钟） |
| provider | text | 服务提供方 |
| available | boolean | 默认 true，是否可预约 |
| created_at | timestamptz | 默认 now() |

### 3. orders —— 预约订单

| 字段 | 类型 | 约束 / 说明 |
|---|---|---|
| id | bigint | 主键，identity 自增 |
| elder_id | bigint | 外键 → elders.id（on delete cascade） |
| service_id | bigint | 外键 → services.id（on delete restrict） |
| scheduled_at | timestamptz | 预约上门时间 |
| status | text | 待接单 / 已接单 / 服务中 / 已完成 / 已取消 |
| remark | text | 备注 |
| created_at | timestamptz | 默认 now() |

索引：`idx_orders_elder_id`、`idx_orders_service_id`

## 三、权限设计（RLS）

三张表全部 `enable row level security`，各建一条匿名只读策略：

| 表 | 策略名 | 动作 | 角色 |
|---|---|---|---|
| elders | anon_read_elders | SELECT | anon, authenticated |
| services | anon_read_services | SELECT | anon, authenticated |
| orders | anon_read_orders | SELECT | anon, authenticated |

写入（INSERT / UPDATE / DELETE）没有给 anon 建策略，且 `service_role` 默认绕过 RLS，所以**写入只可能来自服务端的 service_role**。

## 四、REST 接口（前端直接可用）

请求头需要：`apikey: <anon key>`、`Authorization: Bearer <anon key>`

```
GET https://tfsmqnbzbfxundtvobpv.supabase.co/rest/v1/elders?select=*
GET https://tfsmqnbzbfxundtvobpv.supabase.co/rest/v1/services?select=*
GET https://tfsmqnbzbfxundtvobpv.supabase.co/rest/v1/orders?select=*
```

订单连表取老人和服务信息：

```
GET https://tfsmqnbzbfxundtvobpv.supabase.co/rest/v1/orders?select=*,elders(name,care_level),services(name,price)
```

## 五、前端取数（任务三）

`index.html` 用原生 `fetch` 调上面三个接口，把三张表的数据渲染成卡片列表：

- 老人档案卡片：姓名 + 护理等级标签 + 年龄 / 电话 / 地址 / 家属
- 服务项目卡片：名称 + 分类 + 说明 + 价格 / 时长 / 提供方
- 预约订单卡片：状态标签 + 老人 + 服务 + 预约时间 + 备注

打开方式：直接双击 `index.html`，或在本目录执行 `python -m http.server 8000` 后访问 `http://localhost:8000`。

## 六、答辩三问（要点）

**① MCP 和直接写 SQL 各有什么好处？**

- 直接写 SQL：完全可控、精细，适合复杂迁移和性能调优；但需要自己打开 SQL Editor、记表结构、手写并调试语句。
- MCP：AI 通过协议直接在你的项目里执行 SQL，建表 / 插数据 / 开权限一句话完成，表结构改了 AI 也知道对应 REST 接口长什么样，前端和后台认知一致；缺点是依赖授权与网络，复杂 DDL 仍需人工复核。
- 结论：日常建表用 MCP 提效，涉及数据安全、索引优化、批量迁移时回到手写 SQL 并 code review。

**② URL 里的 project_ref 为什么不能照抄同学的？**

- `project_ref` 是项目的唯一门牌号，MCP URL 里带着它，AI 的操作就会直接落到那个项目上。
- 抄错等于把表和权限建到别人库里：自己的项目还是空的，对方数据被你改动，双方都不安全。

**③ 项目暂停后前端会报什么错，怎么恢复？**

- 免费项目 7 天不活跃会被 Paused，域名解析 / 网关直接拒绝请求，前端 `fetch` 报 `Failed to fetch`、`net::ERR_CONNECTION` 或 REST 返回 404 / 503 超时，控制台表现为接口一直 pending 后失败。
- 恢复：登录 Supabase Dashboard → 打开该项目 → 点 `Restore project` / 恢复按钮，等 1 分钟左右状态回到 `Healthy`，前端刷新即可，数据不会丢。

## 七、验收清单

- [x] Supabase 项目状态 `Healthy`
- [x] 数据库密码、Project URL、project-ref 已记录
- [x] MCP URL 含自己的 project_ref
- [x] Trae 的 MCP 列表里有 supabase 且为绿色对勾
- [x] Supabase 后台已点过 Authorize
- [x] 让 AI「查一下我有哪些表」能返回结果
- [x] 建表后 Table Editor 能看到表（elders / services / orders 各 8 条）
- [x] REST 接口可返回数据（用 index.html 验证）

## 八、文件说明

| 文件 | 作用 |
|---|---|
| `schema.sql` | 完整建表脚本（表、注释、索引、数据、RLS、授权），可在 SQL Editor 重跑 |
| `index.html` | 前端 fetch 取数 Demo，三张表渲染成卡片列表 |
| `.trae/mcp.json` | Supabase MCP 配置（含 project_ref） |
| `README.md` | 本说明：表结构、接口、答辩要点、验收清单 |

## 九、提交前检查

- 数据库密码、完整 project_ref、带 apikey 的请求头、授权页截图里的账号名，一律改成 `XXXX` 再交。
- 截图存证建议：Table Editor 三张表、MCP 绿色对勾、`index.html` 渲染结果。
