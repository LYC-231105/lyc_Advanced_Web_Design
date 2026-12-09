# 课程测试记录

<!-- 姓名：梁钰承 | 学号：24001010817 | 时间：2026-12-07 | 大模型：GPT-6（Codex） -->

在独立 MySQL 空库导入交付 SQL，重建 11 张表。随后逐项请求实际 Express 服务，复测结束清理独立库。商城与管理接口的数据来自该库。智能评价与导购使用本机合成响应，检查 JSON、SSE、历史写入与清理。已替换测试密码和授权令牌。

## 浏览器兼容性

| 浏览器 | 版本 | 检查结果 | 运行截图 |
|---|---|---|---|
| Chrome | 158.0.8127.108 | 320 / 390 像素各 16 页。检查结构、横向溢出、图片和浏览器报错，点通首页至特卖会场及订单页，验证详情至对应 AI 导购页面。 | [首页](chrome-home.png) / [详情](chrome-detail.png) / [后台](chrome-admin.png) |
| Edge | 158.0.4370.61 | 320 / 390 像素各 16 页。检查结构、横向溢出、图片和浏览器报错，点通首页至特卖会场及订单页，验证详情至对应 AI 导购页面。 | [首页](msedge-home.png) / [详情](msedge-detail.png) / [后台](msedge-admin.png) |

## 接口实测截图

| 用例 | 请求 | HTTP | 截图 |
|---|---|---|---|
| 01 商品列表 | `GET /api/shop/products?page=1&size=1` | 200 | [截图](api-01.png) |
| 02 商品详情 | `GET /api/shop/products/1` | 200 | [截图](api-02.png) |
| 03 商品搜索 | `GET /api/shop/search?q=Calvin&page=1&size=1` | 200 | [截图](api-03.png) |
| 04 分类列表 | `GET /api/shop/categories?page=1&size=1` | 200 | [截图](api-04.png) |
| 05 商品评价 | `GET /api/shop/comments?productId=1&page=1&size=1` | 200 | [截图](api-05.png) |
| 06 游客鉴权拦截 | `GET /api/admin/stats` | 401 | [截图](api-06.png) |
| 07 用户注册 | `POST /api/auth/register` | 200 | [截图](api-07.png) |
| 08 普通用户权限拦截 | `GET /api/admin/stats` | 403 | [截图](api-08.png) |
| 09 用户登录 | `POST /api/auth/login` | 200 | [截图](api-09.png) |
| 10 保持登录状态 | `GET /api/auth/me` | 200 | [截图](api-10.png) |
| 11 真实数据库统计 | `GET /api/admin/stats` | 200 | [截图](api-11.png) |
| 12 新增分类 | `POST /api/admin/categories` | 200 | [截图](api-12.png) |
| 13 编辑分类 | `PUT /api/admin/categories/9` | 200 | [截图](api-13.png) |
| 14 分类搜索与分页 | `GET /api/admin/categories?q=%E9%AA%8C%E6%94%B6&page=1&size=1` | 200 | [截图](api-14.png) |
| 15 新增商品 | `POST /api/admin/products` | 200 | [截图](api-15.png) |
| 16 编辑商品 | `PUT /api/admin/products/52` | 200 | [截图](api-16.png) |
| 17 商品搜索与分页 | `GET /api/admin/products?q=%E9%AA%8C%E6%94%B6&page=1&size=1` | 200 | [截图](api-17.png) |
| 18 新增评价 | `POST /api/admin/comments` | 200 | [截图](api-18.png) |
| 19 编辑评价 | `PUT /api/admin/comments/256` | 200 | [截图](api-19.png) |
| 20 评价搜索与分页 | `GET /api/admin/comments?q=%E5%8C%85%E8%A3%85&page=1&size=1` | 200 | [截图](api-20.png) |
| 21 删除评价 | `DELETE /api/admin/comments/256` | 200 | [截图](api-21.png) |
| 22 删除商品 | `DELETE /api/admin/products/52` | 200 | [截图](api-22.png) |
| 23 删除分类 | `DELETE /api/admin/categories/9` | 200 | [截图](api-23.png) |
| 24 后台配置页面列表 | `GET /api/admin/content` | 200 | [截图](api-24.png) |
| 25 读取后台页面配置 | `GET /api/admin/content/index` | 200 | [截图](api-25.png) |
| 26 保存页面配置 | `PUT /api/admin/content/index` | 200 | [截图](api-26.png) |
| 27 读取前台页面配置 | `GET /api/shop/content/index` | 200 | [截图](api-27.png) |
| 28 恢复页面配置 | `DELETE /api/admin/content/index` | 200 | [截图](api-28.png) |
| 29 退出登录 | `POST /api/auth/logout` | 200 | [截图](api-29.png) |
| 30 AI 评价分析 | `POST /api/ai/chat` | 200 | [截图](api-30.png) |
| 31 分析会话列表 | `GET /api/ai/sessions` | 200 | [截图](api-31.png) |
| 32 分析会话详情 | `GET /api/ai/sessions/9` | 200 | [截图](api-32.png) |
| 33 修改分析会话名称 | `PATCH /api/ai/sessions/9` | 200 | [截图](api-33.png) |
| 34 删除分析会话 | `DELETE /api/ai/sessions/9` | 200 | [截图](api-34.png) |
| 35 AI 导购 SSE 问答 | `POST /api/ai/ask` | 200 | [截图](api-35.png) |
| 36 查看导购历史 | `GET /api/ai/ask?productId=1` | 200 | [截图](api-36.png) |
| 37 清空导购历史 | `DELETE /api/ai/ask?productId=1` | 200 | [截图](api-37.png) |
