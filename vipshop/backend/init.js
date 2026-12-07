/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 初始化 —— 幂等建库、建表并导入八条样例。 */
const lyc_fs = require('node:fs');
const lyc_path = require('node:path');
const {mysql: lyc_mysql, config: lyc_config, database: lyc_database} = require('./db');
async function lyc_init() {
  const lyc_conn = await lyc_mysql.createConnection({...lyc_config, multipleStatements:true});
  try {
    await lyc_conn.query('CREATE DATABASE IF NOT EXISTS `' + lyc_database + '` CHARACTER SET utf8mb4');
    await lyc_conn.changeUser({...lyc_config, database: lyc_database});
    // 梁钰承 24001010817：旧商城表一次原子改名，保留外键、账号和用户修改。
    const lyc_legacy=['seed','category','product','comment','user','session'].map(lyc_key=>'shop_'+lyc_key);
    const [lyc_existing]=await lyc_conn.query('SHOW TABLES');
    const lyc_names=new Set(lyc_existing.map(lyc_row=>Object.values(lyc_row)[0]));
    const lyc_moves=lyc_legacy.filter(lyc_key=>lyc_names.has(lyc_key));
    if(lyc_moves.some(lyc_key=>lyc_names.has('liang_'+lyc_key)))throw Error('新旧同名业务表同时存在，请备份并核对后再初始化');
    if(lyc_moves.length)await lyc_conn.query('RENAME TABLE '+lyc_moves.map(lyc_key=>'`'+lyc_key+'` TO `liang_'+lyc_key+'`').join(', '));
    await lyc_conn.query(lyc_fs.readFileSync(lyc_path.join(__dirname,'schema.sql'),'utf8'));
    await lyc_conn.query(lyc_fs.readFileSync(lyc_path.join(__dirname,'shop.sql'),'utf8'));
    // lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 种子版本与数据在同一事务提交，重复启动不会复活已删除商品。
    await lyc_conn.beginTransaction();
    const [lyc_seed]=await lyc_conn.query('INSERT IGNORE INTO liang_shop_seed(version) VALUES (1)');
    if(lyc_seed.affectedRows){
      const lyc_cats=new Map();
      for(const lyc_c of require('../data/categories.json').data){
        const [lyc_r]=await lyc_conn.execute('INSERT INTO liang_shop_category(name,sections) VALUES (?,?)',[lyc_c.name,JSON.stringify(lyc_c.sections)]);
        lyc_cats.set(lyc_c.name,lyc_r.insertId);
      }
      for(const {id: lyc_id,name: lyc_name,brand: lyc_brand,price: lyc_price,stock: lyc_stock,sales: lyc_sales,category: lyc_category,...lyc_detail} of require('../data/products.json').data)
        await lyc_conn.execute('INSERT INTO liang_shop_product(id,name,brand,price,stock,sales,category_id,detail) VALUES (?,?,?,?,?,?,?,?)',[lyc_id,lyc_name,lyc_brand,lyc_price,lyc_stock,lyc_sales,lyc_cats.get(lyc_category),JSON.stringify(lyc_detail)]);
      for(const {productId: lyc_productId,user: lyc_user,stars: lyc_stars,content: lyc_content,time: lyc_time} of require('../data/comments.json').data)
        await lyc_conn.execute('INSERT INTO liang_shop_comment(productId,user,stars,content,time) VALUES (?,?,?,?,?)',[lyc_productId,lyc_user,lyc_stars,lyc_content,lyc_time]);
    }
    await lyc_conn.commit();
    const [lyc_rows] = await lyc_conn.query('SELECT COUNT(*) AS total FROM lyc_sample');
    console.log('实验库已就绪', lyc_database, '样例数', lyc_rows[0].total);
  } finally { await lyc_conn.end(); }
}
lyc_init().catch(lyc_error => {console.error('初始化失败',lyc_error.code); process.exitCode=1;});
