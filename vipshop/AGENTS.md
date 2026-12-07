# AGENTS.md · 唯品会全栈项目开发规则

<!-- 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-12-07 | 大模型：GPT-6（Codex） -->

## 适用范围

本文件适用于 `vipshop/` 项目。继续遵守上级目录的课堂首页入口、说明文字使用简体中文、提示词留档等通用规则。涉及商城全栈目录、技术栈、命名和记录格式时，以本文件为准。现有项目按路径 A 运行，使用真实后端和 MySQL。后续新增功能按本规范落地，涉及既有目录或命名时，同步调整所修改功能的引用，并保留原有商城流程、评价分析与 AI 导购入口。

## 项目结构与技术栈

- 前端放在 `frontend/`，使用原生 HTML、CSS、JavaScript。新增前端资源按 `frontend/css/`、`frontend/js/`、`frontend/fonts/`、`frontend/images/` 分类。使用 iconfont 时，其本地字体文件放入 `frontend/fonts/`。前端禁止引入第三方 JS 库、框架和 CDN 链接。
- 后端放在 `backend/`，使用 Node.js 和 Express，按 RESTful 与 MVC 风格组织。接口统一以 `/api/` 为前缀，运行端口固定为 `8817`。用 `express.static` 托管 `frontend/` 的静态资源，保留现有页面入口的可用性。模型调用、校验和数据库操作在后端实现。
- 课程作业环境使用 `cors` 中间件允许所有来源的跨域访问，管理接口继续校验登录状态与权限。
- 安装后端依赖前，先执行 `npm config set registry https://registry.npmmirror.com` 切换镜像，再到 `backend/` 执行 `npm i 包名`。
- 数据库使用 MySQL，按课程约定使用本机 `root` 账号。连接凭据通过 `backend/.env` 的 `DB_USER`、`DB_PASSWORD`、`DB_HOST`、`DB_NAME` 配置。真实密码只写在 `backend/.env`，代码及项目说明只引用变量名。`.env` 加入 `.gitignore`，提交时排除真实配置、依赖安装目录和运行日志。模型密钥也只在服务端读取。
- 按后端业务需要建表和改表。在独立的样例库中，每张新建表至少准备 8 条有实际业务含义的测试数据，并遵守外键依赖顺序。

## 命名与注释

- 自定义 CSS 类名、JS 变量名、JS 函数名、数据库表名和字段名统一使用 `lyc_` 前缀。
- 支持注释的文件使用对应语言的文件头注释，包含 `姓名：【lyc】 | 学号：【24001010817】 | 时间：yyyy-MM-dd | 大模型：{本次使用的大模型名称}`。严格 JSON 等不支持注释的格式可在相邻说明文件记录作者信息，保持原格式有效。
- 新建 HTML 页面及独立 JS 文件时，主要功能块保留 `lyc_0817` 注释约定，记录时间（`yyyy-MM-dd HH:mm:ss`）、实际使用的大模型、功能名称和简介。

## 记录文件

所有记录只追加，历史内容原样保留。提示词涉及凭据时先脱敏。

- `liangyucheng_prompt.md` 位于 `vipshop/` 根目录。每次收到 AI 开发指令，记录时间、提示词全文和使用的大模型名称。按仓库原约定同时记录到上级 `lyc_prompt.md`，并同步到 `yuanlei_prompt.md`。
- `backend/lyc_interface.md` 用于记录新增或修改的接口。每条包含接口路径、HTTP 方法、请求参数及示例、响应结构及 JSON 示例、修改时间。原有 `backend/yuan_interface.md` 保留供历史查阅。
- `backend/lyc_database.md` 用于记录建表、改表和数据插入。首次维护时先补齐完整建库、建表与样例数据基线，后续按执行顺序追加 SQL，包括测试数据的 `INSERT`，确保仅凭该文件即可在新机器重建数据库。原有 `backend/yuan_database.md` 保留供历史查阅。
- JSON 接口统一使用 `{ "code": 0, "msg": "提示信息", "data": {...} }`。`code` 为 `0` 表示成功，非 `0` 表示失败，并使用相应的 HTTP 状态码。已有兼容字段与 AI 流式接口的协议记录在接口文档中。

## 前端约定

- 将服务器返回的业务结果和错误信息输出到浏览器控制台，使用 `console.log` 和 `console.error`。日志中的凭据、会话令牌等敏感信息须脱敏。
- 新建 HTML 页面后，在 `frontend/index.html` 追加链接入口。文件名包含 `detail` 的页面由对应列表按参数进入，可省略这个入口。上级课堂首页的入口约定继续适用。
