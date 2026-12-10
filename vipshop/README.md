# 唯品会特卖商城（vipshop）

## 当前验收入口：路径 A

完整课程源码见 [Advanced Web Design](https://github.com/LYC-231105/lyc_Advanced_Web_Design)。商城 SQL 样例导出位于 `backend/24001010817-liangyucheng.sql`，在新建空库中导入。该文件不含本机账号、会话或模型数据。维护者可运行 `node export-demo.js` 从独立样例库重新生成并校验恢复。

双击 `start.bat`，打开 `http://127.0.0.1:8817/`。不要用 Live Server 验收登录或后台。当前共有 15 个前台页面和 1 个后台页面，含独立注册页和受保护的管理页。商品、分类、评价、账号与登录会话由 MySQL 持久化；购物车和头像等个性化资料保留在本机。下面历史章节中的模拟账号、验证码和本地后台不再适用于此版本。

后台入口已固定为唯一管理员账号：在 `login.html` 用账号 `root`、密码 `123456` 登录后打开 `admin.html`。其他手机号注册的账号一律是普通用户，无法进入后台（服务端每次请求回查 `liang_shop_user.role`，把数据库里的 role 改掉也只会让 `root` 失效、不会让别的账号变管理员）。改密码或重置账号用 `backend` 目录下的 `node grant-admin.js 新密码`（默认 `123456`），它只会重建 `root` 并把其余账号强制降回普通用户。

> 高级网页设计 I 期末试题 —— 手机 APP 模仿与设计（选题：唯品会）
> 作者：梁钰承　学号：24001010817　院校：大连东软信息学院

## 商品评价智能分析实验

运行与验收参考 [阿里云百炼 DeepSeek API](https://help.aliyun.com/zh/model-studio/deepseek-api)、[Node.js 24 文档](https://nodejs.org/docs/latest-v24.x/api/)、[Express 4 文档](https://expressjs.com/en/4x/api.html) 和本目录的 [AGENTS.md](AGENTS.md)。逐项测试结果见[实验验收记录](docs/llm/实验验收记录.md)。本仓库中的另一个课堂服务也使用 8817，两者需分别启动。

当前分析服务通过阿里云百炼调用 `deepseek-v4.1-flash`。服务端私有配置保存模型凭据。跨网络演示时，先启动商城，再双击「public-demo.bat」，把窗口中 `tunneled with tls termination` 后面的 HTTPS 地址发给访问者。对方直接用浏览器打开即可。本机需保持联网，商城、数据库和隧道需持续运行。免费演示域名可能轮换，以隧道当前输出为准。

纯数字或标点评价会提示补充使用感受。每个服务进程最多同时处理 3 条评价，默认每天最多接受 100 次分析请求（UTC 日期切换或进程重启后重新计数），可用服务端环境变量 `AI_DAILY_LIMIT` 调整。

从商城顶栏“更多页面”或商品详情的评价区进入 AI 首页，点击 AI 页顶栏“消息”可直达消息列表。商城首页为 http://127.0.0.1:8817/，AI 首页为 http://127.0.0.1:8817/ai.html。本项目按个人学号尾号 817 使用端口 8817。Express 提供完整服务；纯静态托管不包含模型接口。现版共 16 页，包含消息、频道、收藏、订单和领券页面。以下原商城介绍保留早期版本的统计。

首次复现需要 Node.js 24 或以上、MySQL 8.0，以及兼容 chat/completions 的模型账号。将 backend/.env.example 复制为 backend/.env，填写 MySQL 与模型参数。Windows 下双击 start.bat。也可进入 backend，依次运行 npm ci、npm run db:init、npm start。初始化仅建立配置指定的实验库，默认名为 lyc_vipshop_ai。本机已配置私有凭据文件，backend/.env 选择从当前 Windows 用户目录读取。配置真实凭据后使用上述 Express 服务托管项目。

前端从商品目录读取评价（全部 51 件商品均已配备至少 5 条模拟评价，共 255 条），支持手动输入、Enter 发送、Shift+Enter 换行、取消分析（含 60 秒前端超时保护）、历史回放、重命名与删除。结果包含情感、置信度、关注点、实体、摘要与人工复核标记，可展开 JSON。每条评价独立分析；若输入商品提问（如「这个多少钱？」），会自动切换至「AI 导购问答」标签页。浏览器控制台显示请求和实际模型输出，服务端同时记录往返内容。

同页新增 **AI 导购问答** 模块（`/api/ai/ask`）：顾客可针对当前商品自由提问，后端结合商品参数、买家评价及最近 10 条历史对话，调用百炼模型流式返回思考过程（`reasoning_content`）与导购答复，思考过程折叠展示并支持随时停止生成、按商品保存与清空对话。原有九页的静态运行方式见下文。

接口及数据库说明分别在 backend/yuan_interface.md 和 backend/yuan_database.md。完整建表和八条样例在 backend/schema.sql。开发记录统一在 liangyucheng_prompt.md，实测截图和提示词对照在 docs/llm。

## 课程验收材料

- [开发提示词记录](liangyucheng_prompt.md)
- [接口文档与请求、响应示例](24001010817-梁钰承-interface.md)
- [数据库文档](24001010817-梁钰承-database.md)与[样例 SQL](24001010817-梁钰承.sql)
- [Chrome、Edge 兼容性记录与逐接口截图](verification/README.md)

项目采用原生 HTML、CSS、JavaScript，Express 提供同源接口和静态页面，MySQL 持久化数据。首次运行需在 `backend/` 配置 `.env`，执行 `npm ci`、`npm run db:init`、`npm start`。如已导入样例 SQL，可直接启动。也可双击 `start.bat`。启动后访问 `http://127.0.0.1:8817/`。模型配置放在服务端 `.env`。逐接口回归脚本 `tools/course-evidence.cjs` 在临时测试库运行，需另备 Playwright 运行环境、本机 Chrome 和 Edge。参数为测试输出目录。真实模型能力曾通过独立合成评价验证。

## 一、项目介绍（以下第一至九节为早期静态版本档案）

本项目以「唯品会」手机 APP 为原型，使用**原生 HTML5 + CSS3 + JavaScript** 完成的移动端电商网站模仿与设计，包含首页、分类、限时秒杀、商品详情、购物车、个人中心、个人设置、登录注册、后台管理共 **9 个页面**（满足不少于 8 个页面要求），覆盖一级页面（首页）、二级页面（分类 / 秒杀）、三级页面（商品详情）、个人设置（我的）、后台管理页面。

所有数据内容通过 **本地 mock 数据接口（JSON 文件）+ fetch 请求** 完成数据内容设计与接口设计；所有图片、样式、脚本资源均为**本地资源**，不依赖任何网络资源与第三方框架。

## 二、技术架构

| 类别 | 说明 |
| ---- | ---- |
| 页面结构 | 原生 HTML5 语义化标签（header / main / nav / section / footer 等） |
| 样式布局 | 原生 CSS3，Flex 弹性布局为主，CSS 变量统一样式，不使用表格布局、float 布局 |
| 交互脚本 | 原生 JavaScript（ES5+），**未使用** Bootstrap / jQuery / Vue / React / Tailwind 等任何第三方库 |
| 数据接口 | 本地 mock：`data/*.json` 共 5 个接口，全部通过 `fetch()` 访问 |
| 数据持久化 | `localStorage` 模拟本地数据库（购物车表、用户表、后台商品表） |
| 图标 | 底部导航使用从 iconfont 下载的本地 SVG 图片，其余功能图标为内联 SVG，无需加载图标库 |
| 布局选择器命名 | 按规范以姓名拼音 `liang-` 为前缀（如 `liang-main`、`liang-header`、`liang-footer`）；变量、函数与 ID 使用 `liang` / `Liang` 前缀 |

## 三、目录结构

```text
vipshop/
├── frontend/                      # 前端：站点根目录，Express 直接托管该目录
│   ├── index.html                 # 首页（一级页面）
│   ├── category.html              # 分类页（二级页面）
│   ├── seckill.html               # 限时秒杀（二级页面）
│   ├── detail.html                # 商品详情（三级页面）
│   ├── cart.html                  # 购物车
│   ├── profile.html               # 我的（个人中心）
│   ├── settings.html              # 个人设置
│   ├── login.html / register.html # 登录 / 注册
│   ├── messages.html              # 消息中心
│   ├── admin.html                 # 后台管理页面
│   ├── ai.html                    # 评价分析与 AI 导购
│   ├── coupons.html / favorites.html / orders.html / channel.html
│   ├── css/                       # 全局样式、导航样式、页面样式与 iconfont
│   ├── js/                        # 公共脚本、页面脚本、图标符号与离线快照
│   ├── data/                      # 本地 mock 数据接口（5 个 JSON）
│   └── img/                       # 全部本地图片与图标
├── backend/                       # 后端：Node.js + Express + MySQL
│   ├── api.js                     # 全站接口总表：所有 /api 路由集中在此
│   ├── server.js                  # 服务入口：中间件、静态托管与启动
│   ├── db.js / analysis.js / chat.js / secrets.js
│   ├── init.js / grant-admin.js / export-demo.js / shop-check.js
│   ├── content-defaults.json      # 页面内容配置默认值
│   └── schema.sql / *.sql / *.md  # 建表语句、样例数据与接口、数据库文档
├── tools/                         # 资源下载、快照同步与回归检查脚本
├── docs/ verification/            # 报告截图与验收材料
├── start.bat / public-demo.bat    # 一键启动与公网演示
└── README.md
```

## 四、安装与运行

推荐通过本地 HTTP 服务器运行，以实际执行 `fetch()` 并读取 5 个 JSON 接口。直接双击 `frontend/index.html` 也可预览：仅在 `file://` 协议下使用自动同步的 `js/liang-mock.js` 数据快照，不把 HTTP 接口错误伪装为加载成功：

**方式一：VS Code（推荐）**
1. 用 VS Code 打开 `vipshop` 文件夹；
2. 安装插件 **Live Server**；
3. 在 `frontend/index.html` 上右键 → **Open with Live Server**。

**方式二：Python**
```bash
cd vipshop/frontend
python -m http.server 8080
# 浏览器访问 http://localhost:8080
```

**方式三：Node.js**
```bash
cd vipshop/frontend
npx serve .
# 或 npx http-server -p 8080
```

建议使用 Chrome 开发者工具切换到手机视口（如 iPhone 12 Pro）获得最佳浏览效果；页面同样适配桌面浏览器（居中 420px 手机视口容器）。

## 五、JavaScript 效果清单（14 组）

1. 首页轮播图：自动播放 + 圆点指示 + 触摸滑动切换；
2. 首页与秒杀页倒计时（按接口返回的每日20点结束时间计算，结束后进入下一演示场次）；
3. 首页「猜你喜欢」商品 fetch 渲染 + 关键词搜索过滤；
4. 返回顶部按钮（滚动监听出现/消失，平滑滚动）；
5. 分类页左侧菜单与右侧内容双向联动（点击定位 + 滚动高亮）；
6. 分类页推荐商品搜索过滤；
7. 详情页缩略图点击切换主图；
8. 详情页规格（尺码）单选切换；
9. 详情页购买数量增减（受实际库存及单款99件上限约束，多种规格合并计数）；
10. 加入购物车（localStorage 持久化 + 成功弹层）；
11. 购物车全选/单选联动、数量增减、删除、合计实时计算；
12. 秒杀页整页实时倒计时 + 抢购进度条渲染；
13. 登录/注册：tab 切换、手机号正则校验、验证码 60s 倒计时、个人设置头像本地上传预览（FileReader）。
14. 仅结算购物车勾选商品并保存模拟订单，在个人中心按订单状态查看。
15. 后台管理：商品 / 分类 / 评价三个实体切换，关键词搜索、每页 5 条分页、新增 / 编辑 / 删除（localStorage 持久化），顶部经营仪表盘用 canvas 手绘柱状图与环形图，数据由 `products.json` 与本地变更实时汇总。
16. 仪表盘柱状图带 600ms 生长动画；轮播指示点使用 CSS animation 呼吸效果。

## 六、数据接口说明（≥4 个，fetch 访问）

| 接口 | 文件 | 使用页面 |
| ---- | ---- | ---- |
| 轮播图 | `data/banners.json` | 首页 |
| 商品列表 | `data/products.json` | 首页 / 分类 / 详情 / 后台 |
| 限时秒杀 | `data/seckill.json` | 首页 / 秒杀页 |
| 商品分类 | `data/categories.json` | 分类页 |
| 商品评价 | `data/comments.json` | 详情页 |

## 七、页面清单（共 9 页）

| 页面 | 文件 | 层级 |
| ---- | ---- | ---- |
| 首页 | `index.html` | 一级页面 |
| 分类页 | `category.html` | 二级页面 |
| 限时秒杀 | `seckill.html` | 二级页面 |
| 商品详情 | `detail.html` | 三级页面 |
| 购物车 | `cart.html` | 其他 |
| 我的 | `profile.html` | 个人设置（我的） |
| 个人设置 | `settings.html` | 个人设置（我的） |
| 登录注册 | `login.html` | 其他 |
| 后台管理 | `admin.html` | 后台管理页面 |

## 八、图片资源与官网参考

项目运行时只引用 `vipshop/frontend/img/` 中的本地图片。148 张商品样例图片来自 DummyJSON 与 Fake Store API 商品样例网站，站点图标来自唯品会官网，共149份下载资源；没有使用 AI 生成图片。下载地址、来源页面、下载日期与 SHA-256 校验值见 `frontend/data/image-sources.json`。商品、售价、库存、评价和登录均为课程模拟数据，不代表唯品会实时商品或正式交易。

2026-10-24 将底部的首页、分类、购物车、我的四个代码绘制图标替换为从 [iconfont](https://www.iconfont.cn/) 公开搜索接口下载的线性 SVG 图标，并同步详情页的首页、购物车图标。原始 SVG 文件保存在 `img/icons/`，未修改下载图形的路径；来源、图标 ID、上传者 ID、下载日期和校验值记录在 `img/icons/sources.json`。页面使用 `<img>` 引用，CSS 滤镜统一灰色和粉色选中态，支持 HTTP 和直接双击打开页面。

2026-10-15 实际访问了 [唯品会官网](https://www.vip.com/) 与 [唯品会手机版](https://m.vip.com/v3/index.html#/)。移动端首页参考其浅粉品牌区、白色搜索框、粉色下划线频道栏、三个特卖入口和“今日特卖”分区，继续保留课程要求的9页结构及分类/后台入口。首页显示4件秒杀商品，同排等宽且图片完整展示，完整秒杀列表通过“更多”进入。没有对应商品的“内衣”分类已删除；网站的登录弹层、营销跳转及真实购买流程未复制到演示项目。

现有51件商品：女装10款、美妆11款、鞋包16款（包含6款包袋）、男装8款、运动11款，运动鞋同时归入鞋包和运动。各分类按商品类型细分栏目，新增商品的图片、规格和详情页均保持关联。本次新增36件商品、95张下载图片，保存在 `frontend/img/products/`。

`tools/download_assets.py` 用于重新下载并生成资源清单，`tools/build_mock.py` 用于同步 `file://` 预览快照，`tools/verify.cjs` 用于验证多视口、图片、交互、库存、购物车和本地运行。

## 九、对照作业要求

- 保留9个页面、5个本地JSON接口（通过fetch访问）、原生HTML/CSS/JavaScript、作者姓名和学号，以及姓名拼音前缀。
- Word 中要求的三种典型元素对应：首页商品卡片“上图下文”、购物车“左图右文”、分类页“左右布局与导航”。前两项均有商品图片；页面主要采用Flex与Grid布局。
- 使用本地图片及内联SVG图标，无第三方前端框架，不以带文字截图替代页面结构。
- 登录是表单校验演示，后台是本地管理演示，订单不会支付或发货。HTTP和file预览的存储相互独立。
- 页面检查截图保存在 `docs/screenshots/`，只供查看和实验报告使用，不会作为页面图片加载。
- 课程三级项目报告成品位于 `docs/高级网页设计I 三级项目报告-24001010817-梁钰承.docx`（同名 PDF 一份），报告所需运行截图全部保存在 `docs/report/`，共 26 张，按 2.1 / 2.2 各小节顺序编号。
- 原工程已配置Gitee远程地址；本次只修改本地vipshop。仓库公开可访问性、提交发布及Word中要求的正式实验报告/原型对比截图，仍需在交作业前确认或整理。

## 后台页面内容配置（全站可改）

后台管理页新增「页面内容」标签页。左侧下拉选择页面（首页、分类页、限时秒杀、商品详情、购物车、个人中心、个人设置、登录页、注册页、消息、后台管理、评价分析与 AI 导购），右侧按「全局通用」与「本页内容」分组，再细分文案 / 输入框提示 / 图片 / 链接四类，逐项编辑后点「保存本页」即可；「JSON 模式」可直接编辑该页全部键值，便于批量粘贴。「恢复本页默认」清除该页在数据库中的覆盖值。

实现方式：页面元素带 `data-cfg`、`data-cfg-href`、`data-cfg-src`、`data-cfg-placeholder` 属性标记配置键，默认文案集中在 `backend/content-defaults.json`；前台由 `js/liang-common.js` 中的 `LiangContent` 按当前页面读取 `/api/shop/content/:page` 覆盖默认值，接口不可用或 `file://` 打开时保留 HTML 原文，因此原有静态页面仍可单独打开预览。后台修改只写入被改动的键（表 `liang_shop_content`），未修改的键继续沿用默认值。

商品名称、价格、库存、分类、评价等业务数据仍由「商品 / 分类 / 评价管理」维护，直接存 MySQL；页面内容配置只负责静态文案、图片、链接和输入提示。接口说明见 `backend/yuan_interface.md`，表结构见 `backend/yuan_database.md`。
