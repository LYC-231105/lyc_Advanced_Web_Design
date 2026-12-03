/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 初始化 —— 幂等建库、建表并导入八条样例。 */
const fs = require('node:fs');
const path = require('node:path');
const {mysql, config, database} = require('./db');
async function init() {
  const conn = await mysql.createConnection({...config, multipleStatements:true});
  try {
    await conn.query('CREATE DATABASE IF NOT EXISTS `' + database + '` CHARACTER SET utf8mb4');
    await conn.changeUser({...config, database});
    // 梁钰承 24001010817：旧商城表一次原子改名，保留外键、账号和用户修改。
    const legacy=['seed','category','product','comment','user','session'].map(key=>'shop_'+key);
    const [existing]=await conn.query('SHOW TABLES');
    const names=new Set(existing.map(row=>Object.values(row)[0]));
    const moves=legacy.filter(key=>names.has(key));
    if(moves.some(key=>names.has('liang_'+key)))throw Error('新旧同名业务表同时存在，请备份并核对后再初始化');
    if(moves.length)await conn.query('RENAME TABLE '+moves.map(key=>'`'+key+'` TO `liang_'+key+'`').join(', '));
    await conn.query(fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8'));
    await conn.query(fs.readFileSync(path.join(__dirname,'shop.sql'),'utf8'));
    // lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 种子版本与数据在同一事务提交，重复启动不会复活已删除商品。
    await conn.beginTransaction();
    const [seed]=await conn.query('INSERT IGNORE INTO liang_shop_seed(version) VALUES (1)');
    if(seed.affectedRows){
      const cats=new Map();
      for(const c of require('../data/categories.json').data){
        const [r]=await conn.execute('INSERT INTO liang_shop_category(name,sections) VALUES (?,?)',[c.name,JSON.stringify(c.sections)]);
        cats.set(c.name,r.insertId);
      }
      for(const {id,name,brand,price,stock,sales,category,...detail} of require('../data/products.json').data)
        await conn.execute('INSERT INTO liang_shop_product(id,name,brand,price,stock,sales,category_id,detail) VALUES (?,?,?,?,?,?,?,?)',[id,name,brand,price,stock,sales,cats.get(category),JSON.stringify(detail)]);
      for(const {productId,user,stars,content,time} of require('../data/comments.json').data)
        await conn.execute('INSERT INTO liang_shop_comment(productId,user,stars,content,time) VALUES (?,?,?,?,?)',[productId,user,stars,content,time]);
    }
    await conn.commit();
    const [rows] = await conn.query('SELECT COUNT(*) AS total FROM lyc_sample');
    console.log('实验库已就绪', database, '样例数', rows[0].total);
  } finally { await conn.end(); }
}
init().catch(error => {console.error('初始化失败',error.code); process.exitCode=1;});
