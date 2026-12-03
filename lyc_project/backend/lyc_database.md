<!-- 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-19 | 大模型：DeepSeek-V4.1-Flash -->

# 数据库记录（按执行顺序追加）

> 说明：本文件记录全部建库、建表与测试数据 SQL，按执行顺序排列，仅凭本文件即可在新机器上完整重建数据库。
> 数据库服务：MySQL 8.0，字符集 utf8mb4。

## 2026-11-19 创建数据库 root

```sql
CREATE DATABASE IF NOT EXISTS `root` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE `root`;
```

## 2026-11-19 创建科技新闻表 wy_news 并插入 8 条测试数据

```sql
DROP TABLE IF EXISTS wy_news;
CREATE TABLE wy_news (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  title VARCHAR(200) NOT NULL COMMENT '新闻标题',
  summary VARCHAR(500) NOT NULL COMMENT '新闻摘要',
  content TEXT NOT NULL COMMENT '新闻正文',
  source VARCHAR(100) NOT NULL COMMENT '来源媒体',
  publish_time DATETIME NOT NULL COMMENT '发布时间',
  cover_img VARCHAR(1000) DEFAULT NULL COMMENT '封面图地址',
  PRIMARY KEY (id),
  KEY idx_wy_news_publish_time (publish_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='科技新闻表';

INSERT INTO wy_news (title, summary, content, source, publish_time, cover_img) VALUES
('国产多模态大模型发布，端侧实时视频理解成亮点', '新一代国产多模态大模型正式发布，可在手机端实时理解视频内容，推理延迟低于 80 毫秒。', '国内人工智能团队今日发布新一代多模态大模型，首次将视频理解能力下放到手机等端侧设备。官方数据显示，模型在端侧完成一帧视频推理的平均延迟低于 80 毫秒，可支持实时字幕、场景问答与无障碍播报等场景。业内人士认为，端侧多模态将是下一阶段大模型落地的关键方向。', '新华社', '2026-11-18 09:30:00', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=close%20up%20of%20AI%20chip%20on%20circuit%20board%20blue%20glow%20macro%20photography&image_size=landscape_4_3'),
('英伟达发布新一代 AI 加速卡，训练性能大幅提升', '新架构加速卡面向万亿参数模型训练，单卡训练性能较上一代提升约三倍。', '英伟达在年度技术大会上发布新一代数据中心 AI 加速卡，采用全新架构与更大容量高带宽显存。官方称在万亿参数大模型训练任务中，单卡性能较上一代提升约三倍，同时整机功耗下降 20%。多家云服务商已宣布将在明年上半年批量采购。', '36氪', '2026-11-17 14:20:00', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=data%20center%20GPU%20server%20rack%20green%20and%20blue%20lights&image_size=landscape_4_3'),
('我国首条全固态电池量产线投产，能量密度达 420Wh/kg', '全固态电池量产线正式投产，单体能量密度达到 420Wh/kg，整车续航有望突破 1000 公里。', '我国首条车规级全固态电池量产线在合肥正式投产。该产线采用硫化物固态电解质路线，单体能量密度达到 420Wh/kg，循环寿命超过 1500 次。首批产品将供应高端纯电车型，搭载后续航里程有望突破 1000 公里。', '科技日报', '2026-11-16 10:05:00', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=solid%20state%20battery%20cell%20production%20line%20clean%20factory&image_size=landscape_4_3'),
('人形机器人进入汽车总装车间，单班效率接近熟练工', '多台人形机器人在汽车总装车间完成批量上岗，单班作业效率已达到熟练工水平的九成。', '国内某汽车工厂宣布，首批人形机器人已在总装车间完成批量上岗，承担内饰装配、线束整理等工序。工厂披露的数据显示，单班作业效率已达到熟练工水平的九成以上，且可连续作业 8 小时。业内认为，人形机器人正从演示阶段迈向真正的工业场景。', '第一财经', '2026-11-15 16:40:00', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=humanoid%20robot%20working%20in%20car%20assembly%20factory&image_size=landscape_4_3'),
('开源鸿蒙生态设备突破 12 亿台，原生应用超 3 万款', '开源鸿蒙生态设备规模突破 12 亿台，原生应用数量超过 3 万款，覆盖金融、出行、教育等行业。', '开源鸿蒙生态大会公布最新数据，搭载开源鸿蒙系统的设备规模已突破 12 亿台，原生应用数量超过 3 万款。金融、出行、教育、医疗等行业的头部应用均已完成原生适配。社区同时宣布开放全新的分布式软总线能力，方便厂商快速接入。', '人民日报', '2026-11-13 11:15:00', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=smartphone%20tablet%20and%20smart%20devices%20connected%20ecosystem%20illustration&image_size=landscape_4_3'),
('我国 6G 试验网完成首次空天地一体组网验证', '6G 试验网完成空天地一体化组网验证，单用户峰值速率达到 100Gbps。', '国内 6G 试验网完成首次空天地一体化组网验证，卫星、高空平台与地面基站实现协同传输，单用户峰值速率达到 100Gbps。专家组表示，此次验证为 6G 标准研究提供了关键实测数据，下一步将开展面向低空经济和远洋通信的场景测试。', '中国新闻网', '2026-11-11 08:50:00', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=6G%20network%20tower%20with%20satellite%20and%20earth%20connection%20concept&image_size=landscape_4_3'),
('量子纠错取得突破，逻辑量子比特错误率降低两个数量级', '研究团队在超导量子芯片上实现新的纠错方案，逻辑量子比特错误率降低约两个数量级。', '国内研究团队在超导量子芯片上实现新的量子纠错方案，通过增加冗余物理比特并优化解码算法，将逻辑量子比特错误率降低约两个数量级。该成果被认为向实用化量子计算迈出重要一步，相关论文已发表于国际学术期刊。', 'Nature 中文网', '2026-11-09 15:30:00', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=quantum%20computer%20cryostat%20golden%20chandelier%20laboratory&image_size=landscape_4_3'),
('可回收火箭完成第 20 次复用飞行，发射成本再降 30%', '一枚可回收火箭完成第 20 次复用飞行，单公斤入轨成本较首飞下降约 30%。', '商业航天企业宣布，一枚可回收火箭完成第 20 次复用飞行，箭体结构状态良好。企业披露，随着回收与快速检修流程成熟，单公斤入轨成本较首飞下降约 30%，发射间隔缩短至 12 天。该模式将显著降低中小卫星的组网成本。', '澎湃新闻', '2026-11-06 09:10:00', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=reusable%20rocket%20landing%20on%20platform%20at%20dusk&image_size=landscape_4_3');
```

## 2026-11-19 创建图文列表表 wy_gallery 并插入 8 条测试数据

```sql
DROP TABLE IF EXISTS wy_gallery;
CREATE TABLE wy_gallery (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  title VARCHAR(200) NOT NULL COMMENT '图文标题',
  description VARCHAR(500) NOT NULL COMMENT '图文描述',
  img_url VARCHAR(1000) NOT NULL COMMENT '图片地址',
  category VARCHAR(50) NOT NULL COMMENT '所属分类',
  create_time DATETIME NOT NULL COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_wy_gallery_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='图文列表表';

INSERT INTO wy_gallery (title, description, img_url, category, create_time) VALUES
('AI 芯片特写', '纳米级制程的 AI 芯片，承载着大模型训练所需的算力。', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=close%20up%20of%20AI%20chip%20on%20circuit%20board%20blue%20glow%20macro%20photography&image_size=landscape_4_3', '芯片算力', '2026-11-18 10:00:00'),
('量子计算实验室', '超导量子计算机的稀释制冷机，内部温度接近绝对零度。', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=quantum%20computer%20cryostat%20golden%20chandelier%20laboratory&image_size=landscape_4_3', '前沿科学', '2026-11-17 10:00:00'),
('折叠屏手机', '铰链与柔性屏技术的成熟，让折叠形态走进日常。', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=folding%20smartphone%20on%20minimal%20desk%20product%20photography&image_size=landscape_4_3', '智能终端', '2026-11-16 10:00:00'),
('新能源充电站', '城市夜间充电站，快充网络正在加速覆盖。', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=electric%20car%20charging%20at%20modern%20station%20city%20dusk&image_size=landscape_4_3', '新能源', '2026-11-15 10:00:00'),
('人形机器人', '从实验室走向工厂，人形机器人开始承担重复性工序。', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=humanoid%20robot%20in%20high%20tech%20factory%20white%20clean%20background&image_size=landscape_4_3', '智能制造', '2026-11-14 10:00:00'),
('数据中心机房', '成排的服务器机柜，是云计算与人工智能的基础设施。', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=data%20center%20server%20racks%20blue%20lights%20perspective&image_size=landscape_4_3', '基础设施', '2026-11-13 10:00:00'),
('卫星互联网', '低轨卫星组网，为偏远地区提供宽带接入能力。', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=satellite%20in%20orbit%20above%20earth%20space%20photography&image_size=landscape_4_3', '空天科技', '2026-11-12 10:00:00'),
('AR 眼镜', '轻量化 AR 眼镜，将信息叠加到真实视野之中。', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=augmented%20reality%20glasses%20product%20shot%20studio%20lighting&image_size=landscape_4_3', '智能终端', '2026-11-11 10:00:00');
```

## 2026-11-19 命名前缀由 wy_ 调整为 lyc_

> 课程要求命名前缀统一改为姓名缩写 lyc，表名与索引名同步调整（字段名保持业务含义不变）。

```sql
RENAME TABLE wy_news TO lyc_news,
             wy_gallery TO lyc_gallery;

ALTER TABLE lyc_news RENAME INDEX idx_wy_news_publish_time TO idx_lyc_news_publish_time;
ALTER TABLE lyc_gallery RENAME INDEX idx_wy_gallery_category TO idx_lyc_gallery_category;
```

## 2026-11-23 知识库（RAG）建表与示例数据

> 说明：知识库文件表按课程要求预置 2 个示例文件（中华美食街客服知识库.docx、平台使用说明.txt），
> 两个文件共切成 8 个片段写入 lyc_kb_chunk。示例文件同时保存在 backend/knowledge_base/ 目录，
> 也可执行 `node scripts/lyc_seed_kb.js` 一键重建。

```sql
CREATE TABLE IF NOT EXISTS lyc_kb_file (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL COMMENT '文件名（唯一）',
  ext VARCHAR(10) NOT NULL COMMENT '扩展名',
  size INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '文件字节数',
  char_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '解析出的字符数',
  chunk_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '分片数',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '上传时间',
  UNIQUE KEY uk_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='知识库文件表';

CREATE TABLE IF NOT EXISTS lyc_kb_chunk (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  file_id INT UNSIGNED NOT NULL COMMENT '所属文件 id',
  seq INT UNSIGNED NOT NULL COMMENT '片段序号（从 1 开始）',
  content TEXT NOT NULL COMMENT '片段文本',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_file (file_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='知识库分片表';
```

```sql
INSERT INTO lyc_kb_file (id, name, ext, size, char_count, chunk_count, create_time) VALUES
(5, '中华美食街客服知识库.docx', 'docx', 5088, 875, 3, '2026-11-23 14:00:28'),
(6, '平台使用说明.txt', 'txt', 2805, 1338, 5, '2026-11-23 14:00:28');

INSERT INTO lyc_kb_chunk (file_id, seq, content) VALUES
(5, 1, '中华美食街 · 客服知识库\n一、营业时间\n周一至周五 10:00 至 22:00；周六、周日及法定节假日 09:30 至 22:30。\n最晚点餐时间为打烊前 30 分钟，即平日 21:30、节假日 22:00。\n春节除夕当天只营业到 18:00，年初一至初三 11:00 开始营业。\n二、招牌菜\n老灶牛肉面 32 元，选用黄牛腱子肉，每天现炖 4 小时，可选宽面或细面。\n秘制酱鸭 58 元，整只卤制，建议两人分享，可免费斩件。\n现炸酥肉 28 元，现点现炸，出餐约 12 分钟，可搭配椒盐或酸甜酱。\n手工酸辣粉 18 元，可选微辣、中辣、特辣，默认中辣。'),
(5, 2, '桂花糖芋苗 12 元，甜品，仅堂食供应，不参与外卖满减。\n时令小炒每日不同，以店内黑板菜单为准，均价 26 元至 38 元。\n三、配送范围\n以美食街为中心 5 公里内提供外卖配送，超出范围可到店自取。\n起送金额 25 元，配送费 3 元，单笔满 88 元免配送费。\n配送时间为每天 11:00 至 21:00，高峰期可能延迟 20 分钟左右。\n雨雪天气配送时间会延长，骑手到达前会电话联系。\n外卖餐品使用可降解餐盒，汤类单独密封，收到后请尽快食用。\n四、退换与售后\n餐品出现质量问题，请在收到餐品 30 分钟内联系客服，可全额退款或重做。'),
(5, 3, '因个人口味偏好提出的退换，门店不予受理，请下单前确认辣度与配料。\n漏送、错送请在 2 小时内反馈，核实后补送或退款。\n五、门店与预约\n门店地址：美食街 3 号楼 1 层 108 号，地铁 2 号线美食街站 B 口步行 200 米。\n店内共 26 桌，其中包间 4 个，包间需提前一天电话预约。\n支持微信、支付宝、银行卡与现金支付，暂不支持境外信用卡。\n消费满 200 元可开具电子发票，请提供抬头与税号。\n六、留言与回复\n非营业时间咨询会转为留言，客服会在次日 10:00 前通过电话或短信回复。\n投诉建议可发送至客服邮箱 service@zhmsj.example.com，三个工作日内答复。'),
(6, 1, '科技资讯与图文展示平台 · 使用说明\n一、平台页面\nindex.html 首页，展示姓名 lyc、学号 24001010817、项目类别与全部页面入口，右侧为 Canvas 粒子动画。\nnews.html 科技新闻，从 MySQL 表 lyc_news 读取 8 条新闻，按发布时间倒序，左图右文排版。\ngallery.html 图文列表，从 lyc_gallery 读取 8 条图文，封面比例 4:3，图片失败显示占位色块。\ndatabase.html 数据库连接测试，输入用户名和密码调用 /api/db-test，成功绿色、失败红色。'),
(6, 2, 'chat.html AI 聊天，支持硅基流动与七牛云切换，保留多轮对话，等待时显示正在思考。\nservice.html 在线客服，使用客服人设，只回答营业时间、招牌菜、配送范围三类问题。\nkb.html 知识库问答，上传文档后基于知识库检索回答，可查看引用来源并删除文件。\nvision.html 图像识别，上传图片后由视觉模型返回中文描述。\n二、接口说明\nGET /api/health 健康检查，返回服务名与端口 8817。\nPOST /api/chat 转发对话到大模型，请求体包含 provider 与 messages。\nGET /api/kb/files 返回知识库文件清单与分片总数。'),
(6, 3, 'POST /api/kb/upload 上传 doc、docx、ppt、pptx、pdf、txt 文件并解析入库。\nDELETE /api/kb/files/:id 删除知识库文件及其全部片段。\nPOST /api/kb/ask 基于知识库检索并回答，返回 reply 与 sources。\nPOST /api/vision 上传图片，返回视觉模型生成的图片描述。\n三、目录与规范\n前端在 frontend 目录，只使用原生 HTML、CSS、JavaScript，不引入任何框架与 CDN。'),
(6, 4, '后端在 backend 目录，采用 Node.js、Express 与 MVC 分层，控制器在 controllers，模型在 models。\nCSS 类名、JS 变量与函数、数据库表名统一以 lyc_ 开头。\n数据库凭据与大模型 Key 只写在 backend/.env，前端代码中不允许出现。\n四、数据库表\nlyc_news 科技新闻表，字段包含标题、摘要、正文、来源、发布时间与封面图。\nlyc_gallery 图文表，字段包含标题、描述、图片地址、分类与创建时间。\nlyc_kb_file 知识库文件表，记录文件名、扩展名、大小、字符数与分片数。'),
(6, 5, 'lyc_kb_chunk 知识库分片表，记录文件 id、序号与分片文本，用于关键词检索。\n五、常见问题\n问：为什么 API Key 不能写在前端？答：网页代码公开，Key 会被任何人看到并盗用。\n问：知识库支持哪些格式？答：doc、docx、ppt、pptx、pdf、txt，单文件不超过 10MB。\n问：回答没有引用知识库内容怎么办？答：先确认问题关键词与文档内容一致，再尝试换一种问法。\n问：修改 .env 后为什么没有生效？答：环境变量在启动时读取，需要重启后端服务。');
```

---

## 2026-11-23 14:55 知识库新增课程复习文档（大题复习.docx）

> 通过 POST /api/kb/upload 上传后解析入库，写入 lyc_kb_file 与 lyc_kb_chunk（7 段）。

```sql
INSERT INTO lyc_kb_file (name, ext, size, char_count, chunk_count) VALUES ('大题复习.docx', 'docx', 120801, 1900, 7) ON DUPLICATE KEY UPDATE size = VALUES(size), char_count = VALUES(char_count), chunk_count = VALUES(chunk_count);

INSERT INTO lyc_kb_chunk (file_id, seq, content) VALUES
((SELECT id FROM lyc_kb_file WHERE name = '大题复习.docx'), 1, '收发两端之间的传输距离为 20 km，信号在媒体上的传播速率为 2.5×m/s。试计算当数据块长度为 2000 bit，带宽为 100M b/s 的情况下，它的传播时延和发送时延。\n传播时延：20km/2.5*m/s=80微秒（单位可不同）\n发送时延：2000bit/100Mb/s=20微妙（单位可不同）\n2.客户端和服务器使用TCP连接传递数据，请计算图中问号所代表的seq和ack的数值。\nSeq=200 ack=500\n3. 某公司需要对192.168.1.2/26网络划分\n（1）网络号是_192.168.1.0\n（2）子网掩码：255.255.255.192'),
((SELECT id FROM lyc_kb_file WHERE name = '大题复习.docx'), 2, '（3）可分配IP地址的范围：192.168.1.1~192.168.1.62\n（4）广播地址:192.168.1.63\n4. 若某路由器的路由表如下：\n目的网络\n子网掩码\n下一站\n198.18.16.0\n255.255.255.0\n接口0\n132.56.128.0\n255.255.192.0\n接口1\n132.56.192.0\n255.255.192.0\nR2\n111.2.0.0\n255.255.0.0\nR3\n*（默认）\n-\nR4\n路由器收到5个数据分组，目的IP地址分别为如下，分别计算其下一站。'),
((SELECT id FROM lyc_kb_file WHERE name = '大题复习.docx'), 3, '（1）198.18.16.15的下一站是： ___接口0_________ （2）132.56.200.13的下一站是：____R2________\n（3）132.56.126.16的下一站是：___R4_________ （4）111.2.19.26的下一站是：________R3____\n（5）132.56.136.9的下一站是：___接口1_________\n5.已知某IP数据报的数据部分为3500字节(如下图)，转发送到MTU为1400字节的链路上。IP首部20字节，请完成以下IP数据报分片的计算\n（1）总共需要分几片？______3_____________'),
((SELECT id FROM lyc_kb_file WHERE name = '大题复习.docx'), 4, '（2）最后1个分片的IP首部中，ID字段的值是多少？______2022_____________\n（3）最后1个分片的IP首部中，MF字段的值是多少？______0_____________\n（4）最后1个分片的IP首部中，offset字段的值是多少？_____345______________\n6. 假定有1km长的CSMA/CD网络的数据率为100Mbps。设信号在网络上传播的速率为1*105 km/s，分别求能够使用此协议的争用期和最短有效帧长分别为多少？(要写公式)\n1）2*1km/1*105 km/s=20微妙（单位可不同） （2）20微妙*100Mbps=2000bit'),
((SELECT id FROM lyc_kb_file WHERE name = '大题复习.docx'), 5, '7. 有某报文节选如下所示，根据报文回答问题。\n（1）该报文是客户端发给服务器的还是服务器发给客户端的？_客户端发给服务器\n（2）请写出客户端为此服务开放的端口号是多少？59568\n（3）服务器端的IP地址是多少？110.242.68.66\n8. 若启动RIP协议的路由器A的路由表如表1所示，现收到来自邻居路由B发来的路由信息如表2所示。请给出路由器A的路由表更新后，到达N1，N2，N3，N4，N5网络的距离和下一站。\n表1 - 路由器A的路由表\n表2 - 路由器B的路由表\n表3 - 路由器A更新后的路由表\n目的网络\n距离\n下一站\n目的网络\n距离\n目的网络\n距离\n下一站\nN1\n7\nC\nN1\n4'),
((SELECT id FROM lyc_kb_file WHERE name = '大题复习.docx'), 6, 'N1\n5\nB\nN2\n2\nB\nN2\n3\nN2\n4\nB\nN3\n1\n直连\nN3\n1\nN3\n1\n直连\nN4\n3\nD\nN5\n3\nN4\n3\nD\nN5\n4\nB\n9.请根据下图的网络拓扑，回答问题。\nPC1 ping PC3\n总共三个帧\n1帧：源IP:192.168.1.1 目的IP: 192.168.2.1\n源MAC:10-88-88-88-88-55 目的MAC: 10-88-88-88-88-11\n2帧：源IP:192.168.1.1 目的IP: 192.168.2.1\n源MAC:10-88-88-88-88-22 目的MAC: 10-88-88-88-88-33'),
((SELECT id FROM lyc_kb_file WHERE name = '大题复习.docx'), 7, '3帧：源IP:192.168.1.1 目的IP: 192.168.2.1\n源MAC:10-88-88-88-88-44 目的MAC: 10-88-88-88-88-77');

```
