/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 初始化 —— 幂等建库、建表并导入八条样例。 */
const fs = require('node:fs');
const path = require('node:path');
const {mysql, config, database} = require('./db');
async function init() {
  const conn = await mysql.createConnection({...config, multipleStatements:true});
  try {
    await conn.query('CREATE DATABASE IF NOT EXISTS `' + database + '` CHARACTER SET utf8mb4');
    await conn.changeUser({...config, database});
    await conn.query(fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8'));
    const [rows] = await conn.query('SELECT COUNT(*) AS total FROM lyc_sample');
    console.log('实验库已就绪', database, '样例数', rows[0].total);
  } finally { await conn.end(); }
}
init().catch(error => {console.error('初始化失败',error.code); process.exitCode=1;});
