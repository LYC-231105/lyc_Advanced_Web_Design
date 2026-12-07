/* lyc_0817 · 梁钰承 · 24001010817 · 2026-12-03 20:40:00 · GPT-5 Codex · 课程导出：只从新建的样例库导出，校验 SQL 可复原。 */
const {randomBytes: lyc_randomBytes}=require('node:crypto');
const {execFileSync: lyc_execFileSync}=require('node:child_process');
const lyc_fs=require('node:fs');
const lyc_path=require('node:path');
const lyc_assert=require('node:assert/strict');
const {mysql: lyc_mysql,config: lyc_config}=require('./db');
const tables=['lyc_sample','liang_shop_category','liang_shop_product','liang_shop_comment','liang_shop_seed','liang_shop_user','liang_shop_session','lyc_session','lyc_analysis','lyc_chat_message','liang_shop_content'];
const lyc_quote=lyc_v=>lyc_v===null?'NULL':typeof lyc_v==='number'?String(lyc_v):"CONVERT(X'"+Buffer.from(typeof lyc_v==='string'?lyc_v:JSON.stringify(lyc_v),'utf8').toString('hex')+"' USING utf8mb4)";
async function lyc_main(){
 const lyc_db=await lyc_mysql.createConnection({...lyc_config,multipleStatements:true,dateStrings:true});
 const lyc_id=lyc_randomBytes(8).toString('hex'),lyc_source='vipshop_demo_'+lyc_id,lyc_verify='vipshop_restore_'+lyc_id,lyc_created=[];
 try{
  for(const lyc_name of [lyc_source,lyc_verify]){await lyc_db.query('CREATE DATABASE `'+lyc_name+'` CHARACTER SET utf8mb4');lyc_created.push(lyc_name);}
  lyc_execFileSync(process.execPath,['init.js'],{cwd:__dirname,env:{...process.env,DB_NAME:lyc_source}});
  await lyc_db.query('USE `'+lyc_source+'`');
  // 虚构的不可登录账号与已过期会话，仅来自临时库。
  // 仅在隔离样例库生成测试账号、过期会话与评价，不读取运行库。
  for (const [lyc_category, lyc_section] of [['家居','日用'], ['母婴','护理'], ['数码','配件']]) {
   await lyc_db.execute('INSERT INTO liang_shop_category(name,sections) VALUES (?,?)', [lyc_category, JSON.stringify([{title:lyc_section,items:[]}])]);
  }
  const [lyc_samples] = await lyc_db.query('SELECT id,product_id,content FROM lyc_sample ORDER BY id');
  for (const lyc_row of lyc_samples) {
   const lyc_suffix = String(lyc_row.id);
   const lyc_owner = '00000000-0000-4000-8000-' + lyc_suffix.padStart(12,'0');
   const [lyc_user] = await lyc_db.execute("INSERT INTO liang_shop_user(phone,salt,password_hash) VALUES (?,REPEAT('0',32),REPEAT('0',128))",[lyc_suffix.padStart(11,'0')]);
   await lyc_db.execute('INSERT INTO liang_shop_session(digest,user_id,expires) VALUES (?,?,?)',[lyc_suffix.padStart(64,'0'),lyc_user.insertId,'2000-01-01']);
   const [lyc_session] = await lyc_db.execute('INSERT INTO lyc_session(owner,title) VALUES (?,?)',[lyc_owner,'合成评价 '+lyc_suffix]);
   const lyc_result = {sentiment:'neutral',confidence:0.6,aspects:[],entities:[],summary:'待人工复核的课程示例',need_review:true};
   await lyc_db.execute('INSERT INTO lyc_analysis(session_id,product_id,content,result,model) VALUES (?,?,?,?,?)',[lyc_session.insertId,lyc_row.product_id,lyc_row.content,JSON.stringify(lyc_result),'demo-fixture']);
   await lyc_db.execute('INSERT INTO lyc_chat_message(owner,product_id,role,content,model) VALUES (?,?,?,?,?)',[lyc_owner,lyc_row.product_id,'user','请介绍第 '+lyc_row.product_id+' 号商品。','demo-fixture']);
  }
  const lyc_defaults = require('./content-defaults.json');
  const lyc_pages = ['index','cart','detail','category','profile','settings','login','register'];
  for (const lyc_page of lyc_pages) {
   const lyc_key = lyc_page + '.title';
   await lyc_db.execute('INSERT INTO liang_shop_content(cfg_key,cfg_value) VALUES (?,?)', [lyc_key, lyc_defaults[lyc_page][lyc_key].value]);
  }
  const [lyc_tables] = await lyc_db.query('SHOW TABLES');
  lyc_assert.deepEqual(lyc_tables.map(lyc_row=>Object.values(lyc_row)[0]).sort(), [...tables].sort());
  const lyc_ddl=['schema.sql','shop.sql'].map(lyc_name=>lyc_fs.readFileSync(lyc_path.join(__dirname,lyc_name),'utf8').trim()).join('\n\n');
  const lyc_parts=['-- 梁钰承 | 24001010817 | 2026-12-07', '-- 课程公开样例：仅恢复到空库，账号不可登录，会话已过期，不含真实凭据或聊天。','SET NAMES utf8mb4;',lyc_ddl,'START TRANSACTION;'];
  const lyc_counts={};
  for(const lyc_name of tables){
   const [lyc_data]=await lyc_db.query('SELECT * FROM `'+lyc_source+'`.`'+lyc_name+'` ORDER BY 1');
   lyc_counts[lyc_name]=lyc_data.length;
   if(lyc_name==='lyc_sample'||!lyc_data.length)continue;
   const lyc_keys=Object.keys(lyc_data[0]);
   lyc_parts.push('INSERT INTO `'+lyc_name+'` ('+lyc_keys.map(lyc_k=>'`'+lyc_k+'`').join(',')+') VALUES\n'+lyc_data.map(row=>'('+lyc_keys.map(lyc_k=>lyc_quote(row[lyc_k])).join(',')+')').join(',\n')+';');
  }
  lyc_parts.push('COMMIT;','');
  const lyc_sql=lyc_parts.join('\n');
  await lyc_db.query('USE `'+lyc_verify+'`');await lyc_db.query(lyc_sql);
  for(const [lyc_table,lyc_count] of Object.entries(lyc_counts)){
   lyc_assert.ok(lyc_count >= (lyc_table === 'liang_shop_seed' ? 1 : 8), lyc_table+' 缺少样例数据');
   const [[restored]]=await lyc_db.query('SELECT COUNT(*) count FROM `'+lyc_table+'`');lyc_assert.equal(restored.count,lyc_count,lyc_table);
  }
  const [lyc_restored] = await lyc_db.query('SELECT cfg_key,cfg_value FROM liang_shop_content ORDER BY cfg_key');
  const [lyc_original] = await lyc_db.query('SELECT cfg_key,cfg_value FROM `'+lyc_source+'`.liang_shop_content ORDER BY cfg_key');
  lyc_assert.deepEqual(lyc_restored, lyc_original);
  lyc_assert.equal(lyc_restored.length, lyc_pages.length);
  lyc_fs.writeFileSync(lyc_path.join(__dirname,'24001010817-liangyucheng.sql'),lyc_sql,'utf8');
  console.log('样例库导出并恢复验证通过',lyc_counts);
 }finally{try{for(const lyc_name of lyc_created)await lyc_db.query('DROP DATABASE `'+lyc_name+'`');}finally{await lyc_db.end();}}
}
lyc_main().catch(lyc_e=>{console.error('导出失败',lyc_e.code||lyc_e.message);process.exitCode=1;});
