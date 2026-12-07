/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 数据库配置 —— 读取服务端配置并连接独立实验库。 */
const lyc_path = require('node:path');
require('dotenv').config({path: lyc_path.join(__dirname, '.env')});
require('./secrets');
const lyc_mysql = require('mysql2/promise');
const lyc_config = {host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER, password: process.env.DB_PASSWORD, charset: 'utf8mb4'};
const lyc_database = process.env.DB_NAME || 'lyc_vipshop_ai';
if (!/^[a-zA-Z0-9_]+$/.test(lyc_database)) throw Error('数据库名格式错误');
const lyc_pool = lyc_mysql.createPool({...lyc_config, database: lyc_database, connectionLimit: 6});
module.exports = {mysql: lyc_mysql, config: lyc_config, database: lyc_database, pool: lyc_pool};
