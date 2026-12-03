/* lyc_0817 · 梁钰承 · 24001010817 · 2026-12-03 20:40:00 · GPT-5 Codex · 课程导出：只从新建的样例库导出，校验 SQL 可复原。 */
const {randomBytes}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {mysql,config}=require('./db');
const tables=['lyc_sample','shop_category','shop_product','shop_comment','shop_seed'];
const quote=v=>v===null?'NULL':typeof v==='number'?String(v):"CONVERT(X'"+Buffer.from(typeof v==='string'?v:JSON.stringify(v),'utf8').toString('hex')+"' USING utf8mb4)";
async function main(){
 const db=await mysql.createConnection({...config,multipleStatements:true});
 const id=randomBytes(8).toString('hex'),source='vipshop_demo_'+id,verify='vipshop_restore_'+id,created=[];
 try{
  for(const name of [source,verify]){await db.query('CREATE DATABASE `'+name+'` CHARACTER SET utf8mb4');created.push(name);}
  execFileSync(process.execPath,['init.js'],{cwd:__dirname,env:{...process.env,DB_NAME:source}});
  const ddl=['schema.sql','shop.sql'].map(name=>fs.readFileSync(path.join(__dirname,name),'utf8').trim()).join('\n\n');
  const parts=['-- VIPSHOP MySQL 8 public demo export: read into a new empty database.', '-- No user accounts, sessions, chat history, or credentials.','SET NAMES utf8mb4;',ddl,'START TRANSACTION;'];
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
  for(const [table,count] of Object.entries({...counts,shop_user:0,shop_session:0,lyc_chat_message:0,lyc_analysis:0,lyc_session:0})){
   const [[restored]]=await db.query('SELECT COUNT(*) count FROM `'+table+'`');assert.equal(restored.count,count,table);
  }
  fs.writeFileSync(path.join(__dirname,'24001010817-liangyucheng.sql'),sql,'utf8');
  console.log('样例库导出并恢复验证通过',counts);
 }finally{try{for(const name of created)await db.query('DROP DATABASE `'+name+'`');}finally{await db.end();}}
}
main().catch(e=>{console.error('导出失败',e.code||e.message);process.exitCode=1;});
