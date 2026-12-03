/* lyc_0817 · 梁钰承 · 24001010817 · 2026-12-03 20:40:00 · GPT-5 Codex · 课程导出：只从新建的样例库导出，校验 SQL 可复原。 */
const {randomBytes}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {mysql,config}=require('./db');
const tables=['lyc_sample','liang_shop_category','liang_shop_product','liang_shop_comment','liang_shop_seed','liang_shop_user','liang_shop_session','lyc_session','lyc_analysis','lyc_chat_message'];
const quote=v=>v===null?'NULL':typeof v==='number'?String(v):"CONVERT(X'"+Buffer.from(typeof v==='string'?v:JSON.stringify(v),'utf8').toString('hex')+"' USING utf8mb4)";
async function main(){
 const db=await mysql.createConnection({...config,multipleStatements:true,dateStrings:true});
 const id=randomBytes(8).toString('hex'),source='vipshop_demo_'+id,verify='vipshop_restore_'+id,created=[];
 try{
  for(const name of [source,verify]){await db.query('CREATE DATABASE `'+name+'` CHARACTER SET utf8mb4');created.push(name);}
  execFileSync(process.execPath,['init.js'],{cwd:__dirname,env:{...process.env,DB_NAME:source}});
  await db.query('USE `'+source+'`');
  // 虚构的不可登录账号与已过期会话，仅来自临时库。
  await db.query(`INSERT INTO liang_shop_user(phone,salt,password_hash) VALUES ('00000000000',REPEAT('0',32),REPEAT('0',128));
    INSERT INTO liang_shop_session VALUES (REPEAT('0',64),LAST_INSERT_ID(),'2000-01-01');
    INSERT INTO lyc_session(owner,title) VALUES ('00000000-0000-4000-8000-000000000017','课程合成会话');
    INSERT INTO lyc_analysis(session_id,product_id,content,result,model) VALUES (LAST_INSERT_ID(),1,'课程样例：外观简洁',JSON_OBJECT('sentiment','positive','summary','外观评价正面'),'demo-fixture');
    INSERT INTO lyc_chat_message(owner,product_id,role,content,model) VALUES ('00000000-0000-4000-8000-000000000017',1,'assistant','课程合成回复：请查看商品尺码表。','demo-fixture');`);
  const ddl=['schema.sql','shop.sql'].map(name=>fs.readFileSync(path.join(__dirname,name),'utf8').trim()).join('\n\n');
  const parts=['-- 课程公开样例：仅恢复到空库，账号不可登录，会话已过期，不含真实凭据或聊天。','SET NAMES utf8mb4;',ddl,'START TRANSACTION;'];
  const counts={};
  for(const name of tables){
   const [data]=await db.query('SELECT * FROM `'+source+'`.`'+name+'` ORDER BY 1');
   counts[name]=data.length;
   if(name==='lyc_sample'||!data.length)continue;
   const keys=Object.keys(data[0]);
   parts.push('INSERT INTO `'+name+'` ('+keys.map(k=>'`'+k+'`').join(',')+') VALUES\n'+data.map(row=>'('+keys.map(k=>quote(row[k])).join(',')+')').join(',\n')+';');
  }
  parts.push('COMMIT;','');
  const sql=parts.join('\n');
  await db.query('USE `'+verify+'`');await db.query(sql);
  for(const [table,count] of Object.entries(counts)){
   assert.ok(count>0,table+' 缺少样例数据');
   const [[restored]]=await db.query('SELECT COUNT(*) count FROM `'+table+'`');assert.equal(restored.count,count,table);
  }
  fs.writeFileSync(path.join(__dirname,'24001010817-liangyucheng.sql'),sql,'utf8');
  console.log('样例库导出并恢复验证通过',counts);
 }finally{try{for(const name of created)await db.query('DROP DATABASE `'+name+'`');}finally{await db.end();}}
}
main().catch(e=>{console.error('导出失败',e.code||e.message);process.exitCode=1;});
