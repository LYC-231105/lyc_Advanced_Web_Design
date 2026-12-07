# 数据库说明与测试数据

采用 MySQL 8、InnoDB 与 utf8mb4。执行顺序：创建并选择空白测试库 → 执行 AI 建表及八条样例评价 → 执行商城建表 → 导入分类、商品、评价及种子版本。实际交付的同名 `.sql` 已包含建表和公开测试数据；也可运行 `npm run db:init` 从项目 JSON 初始化，二者择一。不要导入已有生产数据的库。

| 表 | 用途与测试数据 |
|---|---|
| `lyc_sample` | 8 条预置示例评价，商品编号关联商城商品。 |
| `lyc_session` | 评价分析会话；首次真实评价分析由服务端生成一条。 |
| `lyc_analysis` | 结构化结果；通过 `POST /api/ai/chat` 后与会话一起写入，删除会话时级联删除。 |
| `lyc_chat_message` | 导购历史，按浏览器标识与商品隔离；一次成功问答写入用户、助手各一条。 |
| `liang_shop_seed` | 初始化版本，样例值为 1。 |
| `liang_shop_category` | 5 条样例分类，栏目配置保存在 `sections` JSON 中。 |
| `liang_shop_product` | 51 件样例商品；分类使用外键，`detail` JSON 存规格、图集、市场价和说明。 |
| `liang_shop_comment` | 255 条模拟评价；商品删除时级联删除。 |
| `liang_shop_user` | 注册测试时新增；手机号唯一，服务端保存随机盐和 scrypt 摘要。 |
| `liang_shop_session` | 由登录或注册产生；保存随机令牌的摘要及七天有效期，退出后删除。 |

## 建表 SQL，按执行顺序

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

CREATE TABLE IF NOT EXISTS lyc_chat_message (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, owner CHAR(36) NOT NULL, product_id BIGINT UNSIGNED NOT NULL,
 role ENUM('user','assistant') NOT NULL, content TEXT NOT NULL, reasoning MEDIUMTEXT NULL, model VARCHAR(160) NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX(owner,product_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS liang_shop_seed (version INT PRIMARY KEY) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS liang_shop_category (
 id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT, name VARCHAR(80) NOT NULL UNIQUE, sections JSON NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS liang_shop_product (
 id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT, category_id INT UNSIGNED NOT NULL,
 name VARCHAR(160) NOT NULL, brand VARCHAR(100) NOT NULL, price DECIMAL(10,2) UNSIGNED NOT NULL,
 stock INT UNSIGNED NOT NULL, sales INT UNSIGNED NOT NULL DEFAULT 0, detail JSON NOT NULL,
 FOREIGN KEY(category_id) REFERENCES liang_shop_category(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS liang_shop_comment (
 id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT, productId INT UNSIGNED NOT NULL, user VARCHAR(64) NOT NULL,
 stars TINYINT UNSIGNED NOT NULL, content VARCHAR(2000) NOT NULL, time CHAR(10) NOT NULL,
 FOREIGN KEY(productId) REFERENCES liang_shop_product(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS liang_shop_user (
 id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT, phone CHAR(11) UNIQUE NOT NULL,
 salt CHAR(32) NOT NULL, password_hash CHAR(128) NOT NULL, role ENUM('user','admin') NOT NULL DEFAULT 'user'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS liang_shop_session (
 digest CHAR(64) PRIMARY KEY, user_id INT UNSIGNED NOT NULL, expires DATETIME NOT NULL,
 FOREIGN KEY(user_id) REFERENCES liang_shop_user(id) ON DELETE CASCADE, INDEX(expires)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## 测试数据与验收

在空库导入随附 SQL 后，liang_shop_category 有 5 行，liang_shop_product 有 51 行，liang_shop_comment 有 255 行，lyc_sample 有 8 行。liang_shop_seed、liang_shop_user、liang_shop_session、lyc_session、lyc_analysis、lyc_chat_message 各 1 行。账号不可登录，会话已过期；分析与对话均为合成文本，不含真实业务或模型凭据。

在 backend 运行 node export-demo.js 会创建两个独立临时库，生成并恢复 SQL 后逐表核对行数。node shop-check.js 验证登录鉴权、商品／分类／评价管理、详情与统计。旧版首次升级请先备份，停止旧服务，然后运行 npm run db:init，最后 npm start；初始化将 shop_ 表原子改名为 liang_shop_，遇到冲突会停止，不覆盖数据。
## 页面内容配置表

```sql
CREATE TABLE IF NOT EXISTS liang_shop_content (
 cfg_key VARCHAR(160) PRIMARY KEY, cfg_value VARCHAR(1000) NOT NULL,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

表内只保存被后台修改过的键，键名形如 `index.home-slogan-1`、`global.badge.self`；未被修改的键继续使用 `content-defaults.json` 中的默认值，因此升级和恢复默认都不需要回填数据。服务启动时会自动建表，`npm run db:init` 亦包含该语句。

2026-12-07 已在独立临时库重建 11 张表并逐项比对 8 个配置键值。完整可执行 SQL 同步在 `lyc_database.md`。
