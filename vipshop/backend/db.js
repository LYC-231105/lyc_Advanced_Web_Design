/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 数据库配置 —— 读取服务端配置并连接独立实验库。 */
const path = require('node:path');
require('dotenv').config({path: path.join(__dirname, '.env')});
require('./secrets');
const mysql = require('mysql2/promise');
const config = {host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER, password: process.env.DB_PASSWORD, charset: 'utf8mb4'};
const database = process.env.DB_NAME || 'lyc_vipshop_ai';
if (!/^[a-zA-Z0-9_]+$/.test(database)) throw Error('数据库名格式错误');
const pool = mysql.createPool({...config, database, connectionLimit: 6});
module.exports = {mysql, config, database, pool};
