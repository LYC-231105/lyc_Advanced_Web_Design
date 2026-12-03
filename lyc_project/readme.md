<!-- 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-19 | 大模型：DeepSeek-V4.1-Flash -->

# 全栈项目初始化练习

- 学号：24001010817
- 姓名：lyc
- 项目类别：自选 / 模仿（课堂案例复刻 + 自选扩展）
- 技术栈：原生 HTML / CSS / JavaScript + Node.js + Express + MySQL
- 后端端口：http://localhost:8817

## 目录结构

```
lyc_project/
├── AGENTS.md                  # 项目开发规则
├── readme.md                  # 项目说明
├── liangyucheng_prompt.md     # AI 提示词记录
├── frontend/                  # 前端（原生三件套）
│   ├── index.html             # 首页（canvas 背景动画 + 页面导航）
│   ├── news.html              # 科技新闻列表
│   ├── gallery.html           # 图文列表
│   ├── database.html          # 数据库连接测试
│   ├── css/ js/ fonts/ images/
└── backend/                   # 后端（Express + MVC）
    ├── app.js / server.js
    ├── config/ controllers/ models/ routes/ utils/
    ├── .env                   # 数据库凭据（不进 git）
    ├── lyc_interface.md       # 接口记录
    └── lyc_database.md        # 数据库记录
```

## 启动方式

```bash
cd backend
npm install
node server.js
```

浏览器访问 http://localhost:8817/ 即可。
