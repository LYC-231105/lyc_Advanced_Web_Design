-- 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex）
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

/* 页面内容配置：只保存被后台修改过的键，未修改的沿用 content-defaults.json 默认值 */
CREATE TABLE IF NOT EXISTS liang_shop_content (
 cfg_key VARCHAR(160) PRIMARY KEY, cfg_value VARCHAR(1000) NOT NULL,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
