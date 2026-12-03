# 实验数据库

2026-11-30。项目使用 MySQL 8.0 与 utf8mb4。启动脚本先运行 npm run db:init，初始化脚本按 DB_NAME 建立独立实验库，默认 lyc_vipshop_ai。建表 SQL 和八条模拟评价见同目录 schema.sql。导入采用固定主键及 INSERT IGNORE，重复初始化不会重置历史。

| 表 | 用途 | 主要字段 |
|---|---|---|
| lyc_sample | 八条课程样例，内容取自商城原评价文件 | id、product_id、content |
| lyc_session | 当前浏览器的分析会话 | id、owner、title、created_at |
| lyc_analysis | 每次校验通过的分析 | id、session_id、product_id、content、result、model、created_at |

外键 session_id 指向 lyc_session.id；删除会话时级联清理分析。新会话和首次分析处于同一事务。product_id 支持商城后台新增商品使用的毫秒时间戳。商城原有商品、购物车和订单继续沿用各自的数据源。查询八条样例可运行 SELECT * FROM lyc_sample ORDER BY id。

## 可执行的建表与测试数据

```sql
CREATE TABLE IF NOT EXISTS lyc_sample (
 id INT PRIMARY KEY, product_id INT NOT NULL, content VARCHAR(2000) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS lyc_session (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, owner CHAR(36) NOT NULL, title VARCHAR(60) NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX(owner,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS lyc_analysis (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, session_id INT UNSIGNED NOT NULL,
 product_id BIGINT UNSIGNED NOT NULL, content VARCHAR(2000) NOT NULL, result JSON NOT NULL,
 model VARCHAR(160) NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(session_id) REFERENCES lyc_session(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO lyc_sample(id,product_id,content) VALUES
(1,1,'黑色高跟凉鞋与图片一致，搭裙子很好看。'),(2,1,'露趾款式很适合夏天，建议按尺码表选购。'),
(3,2,'红色唇膏很显气色，包装也很简洁。'),(4,2,'颜色和商品图一致，日常使用方便。'),
(5,3,'波点图案很好看，裙摆很有层次。'),(6,5,'按压泵头使用方便，瓶身包装完整。'),
(7,5,'沐浴露收到了，包装没有破损。'),(8,12,'红黑拼色很经典，收到的款式与图片一致。');
```

## 商城路径 A

`npm run db:init` 依次执行 `schema.sql`、`shop.sql` 和种子事务。首次从 data 导入 5 个分类、51 个商品、255 条评价；版本标记 shop_seed 和种子同事务提交。之后再初始化不会覆盖后台编辑。商品外键引用分类，分类非空不能删除；评价引用商品，删除商品级联删除评价。规格、图集与栏目配置保存在 JSON 字段。shop_user 保存唯一手机号、盐、scrypt 摘要和角色；shop_session 保存令牌摘要、用户外键及七天有效期。账号与会话不预置，测试时自行注册。


## AI 导购对话表（2026-11-30 新增）

| 表 | 用途 | 主要字段 |
|---|---|---|
| lyc_chat_message | 按浏览器标识与商品隔离的 AI 导购多轮对话 | id、owner、product_id、role、content、reasoning、model、created_at |

```sql
CREATE TABLE IF NOT EXISTS lyc_chat_message (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, owner CHAR(36) NOT NULL, product_id BIGINT UNSIGNED NOT NULL,
 role ENUM('user','assistant') NOT NULL, content TEXT NOT NULL, reasoning MEDIUMTEXT NULL, model VARCHAR(160) NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX(owner,product_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```
