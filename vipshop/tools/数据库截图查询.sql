/* 姓名：梁钰承（lyc） | 学号：24001010817 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash */
/* lyc_0817 · 2026-12-07 21:30:46 · DeepSeek-V4.1-Flash · 数据库截图查询 —— 供 MySQL Workbench 执行后截取"数据库表与测试数据截图" */

-- 用法：MySQL Workbench 中 File → Open SQL Script 打开本文件，Ctrl+Shift+Enter 全部执行，
--       结果区依次显示 11 张表、各表记录数、商品与评价样例数据，直接截图即可。

USE lyc_vipshop_ai;

-- ① 全部表清单（11 张）
SHOW TABLES;

-- ② 各表记录数（核对测试数据是否充足）
SELECT 'liang_shop_category' AS 表名, COUNT(*) AS 记录数 FROM liang_shop_category
UNION ALL SELECT 'liang_shop_product',  COUNT(*) FROM liang_shop_product
UNION ALL SELECT 'liang_shop_comment',  COUNT(*) FROM liang_shop_comment
UNION ALL SELECT 'liang_shop_user',     COUNT(*) FROM liang_shop_user
UNION ALL SELECT 'liang_shop_session',  COUNT(*) FROM liang_shop_session
UNION ALL SELECT 'liang_shop_content',  COUNT(*) FROM liang_shop_content
UNION ALL SELECT 'lyc_session',         COUNT(*) FROM lyc_session
UNION ALL SELECT 'lyc_analysis',        COUNT(*) FROM lyc_analysis
UNION ALL SELECT 'lyc_chat_message',    COUNT(*) FROM lyc_chat_message
UNION ALL SELECT 'lyc_sample',          COUNT(*) FROM lyc_sample
UNION ALL SELECT 'liang_shop_seed',     COUNT(*) FROM liang_shop_seed;

-- ③ 商品表样例（列表页 / 详情页的数据来源）
SELECT id, category_id, name, brand, price, stock, sales
FROM liang_shop_product
ORDER BY id
LIMIT 10;

-- ④ 评价表样例（详情页评价区、AI 评价分析的数据来源）
SELECT id, productId, user, stars, content, time
FROM liang_shop_comment
ORDER BY id
LIMIT 10;

-- ⑤ 分类表（栏目导航的数据来源）
SELECT id, name, sections FROM liang_shop_category;

-- ⑥ 建表结构（可选：证明字段设计与主外键）
SHOW CREATE TABLE liang_shop_product;
