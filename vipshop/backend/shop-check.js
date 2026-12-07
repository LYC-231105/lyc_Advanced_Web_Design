/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 集成验收：临时独立数据库、真实 HTTP 和 MySQL，不写入商城业务库。 */
const lyc_assert=require('node:assert/strict'),{randomBytes: lyc_randomBytes}=require('node:crypto'),{spawn: lyc_spawn,execFileSync: lyc_execFileSync}=require('node:child_process');
const lyc_name='vipshop_check_'+lyc_randomBytes(8).toString('hex');process.env.DB_NAME=lyc_name;
const {mysql: lyc_mysql,config: lyc_config,pool: lyc_pool}=require('./db');
const lyc_init=()=>lyc_execFileSync(process.execPath,['init.js'],{cwd:__dirname,env:process.env});
(async()=>{const lyc_db=await lyc_mysql.createConnection(lyc_config);let lyc_server,lyc_created=false;
 try{await lyc_db.query('CREATE DATABASE `'+lyc_name+'` CHARACTER SET utf8mb4');lyc_created=true;lyc_init();
  const lyc_listener=require('node:net').createServer();await new Promise(lyc_r=>lyc_listener.listen(0,'127.0.0.1',lyc_r));const lyc_port=lyc_listener.address().port;await new Promise(lyc_r=>lyc_listener.close(lyc_r));
  lyc_server=lyc_spawn(process.execPath,['server.js'],{cwd:__dirname,env:{...process.env,PORT:String(lyc_port)},stdio:['ignore','pipe','inherit']});await new Promise((lyc_r,lyc_j)=>{lyc_server.stdout.once('data',lyc_r);lyc_server.once('exit',()=>lyc_j(Error('验收服务未启动')));});
  const lyc_base='http://127.0.0.1:'+lyc_port;
  const lyc_request=async(lyc_path,lyc_method='GET',lyc_body,lyc_token,lyc_status=200)=>{const lyc_r=await fetch(lyc_base+'/api/'+lyc_path,{method: lyc_method,headers:{'Content-Type':'application/json',...(lyc_token?{Authorization:'Bearer '+lyc_token}:{})},body:lyc_body&&JSON.stringify(lyc_body)});const lyc_j=await lyc_r.json();lyc_assert.equal(lyc_r.status,lyc_status,lyc_path+': '+lyc_j.message);return lyc_j.data;};
  const lyc_page=async(lyc_cookie='')=>fetch(lyc_base+'/admin.html',{headers:{cookie: lyc_cookie},redirect:'manual'});
  lyc_assert.equal((await lyc_page()).status,302);await lyc_request('admin/stats','GET',null,null,401);
  const lyc_auth={phone:'13900000017',password:lyc_randomBytes(16).toString('hex')};const lyc_u=await lyc_request('auth/register','POST',{...lyc_auth,role:'admin'});lyc_assert.equal(lyc_u.user.role,'user');await lyc_request('auth/register','POST',lyc_auth,null,409);await lyc_request('auth/login','POST',{...lyc_auth,password:'wrongpass'},null,401);
  await lyc_request('admin/products','GET',null,lyc_u.token,403);lyc_assert.equal((await lyc_page('liang_session='+lyc_u.token)).status,403);
  await lyc_request('auth/logout','POST',null,lyc_u.token);await lyc_request('auth/me','GET',null,lyc_u.token,401);
  lyc_execFileSync(process.execPath,['grant-admin.js',lyc_auth.phone],{cwd:__dirname});const {token: lyc_token}=await lyc_request('auth/login','POST',lyc_auth);lyc_assert.equal((await lyc_page('liang_session='+lyc_token)).status,200);
  const lyc_call=(lyc_path,lyc_method,lyc_body,lyc_status)=>lyc_request('admin/'+lyc_path,lyc_method,lyc_body,lyc_token,lyc_status);
  const lyc_original = await lyc_request('shop/content/index');
  await lyc_call('content/index','PUT',{values:{'index.title':'课程配置验收'}});
  lyc_assert.equal((await lyc_request('shop/content/index')).values['index.title'],'课程配置验收');
  await lyc_call('content/index','DELETE');
  lyc_assert.equal((await lyc_request('shop/content/index')).values['index.title'],lyc_original.values['index.title']);
  const lyc_start=await lyc_call('stats');lyc_assert.equal(lyc_start.count,51);lyc_assert.equal(lyc_start.categories.length,5);lyc_assert.equal((await lyc_request('shop/comments')).length,255);
  const lyc_cat=await lyc_call('categories','POST',{name:'验收分类'});await lyc_call('categories/'+lyc_cat.id,'PUT',{name:'验收改名'});
  const lyc_item={name:'验收商品',brand:'测试品牌',category:'验收改名',price:123.45,stock:17,img:'img/products/product-1-1.webp'};const lyc_g=await lyc_call('products','POST',lyc_item);await lyc_call('products/'+lyc_g.id,'PUT',{...lyc_item,stock:9,price:222});
  const lyc_updated={img:'img/products/product-1-2.webp',gallery:['img/products/product-1-3.webp'],marketPrice:299,desc:'验收详情描述',specLabel:'尺码',specs:['37','38']};
  await lyc_call('products/'+lyc_g.id,'PUT',{...lyc_item,...lyc_updated,stock:9,price:222});
  const lyc_detail=await lyc_request('shop/products/'+lyc_g.id);
  for(const lyc_key of Object.keys(lyc_updated))lyc_assert.deepEqual(lyc_detail[lyc_key],lyc_updated[lyc_key]);
  await lyc_call('products/'+lyc_g.id,'PUT',{...lyc_item,stock:9,price:222});
  lyc_assert.equal((await lyc_request('shop/products/'+lyc_g.id)).desc,lyc_updated.desc);
  await lyc_call('products/'+lyc_g.id,'PUT',{...lyc_item,gallery:['https://example.com/a.png']},400);
  await lyc_call('products/'+lyc_g.id,'PUT',{...lyc_item,img:'img/products/not-present.png'},400);
  const lyc_cmt={productId:lyc_g.id,user:'测试',time:'2026-12-03',content:'真实写入',stars:5};const lyc_c=await lyc_call('comments','POST',lyc_cmt);await lyc_call('comments/'+lyc_c.id,'PUT',{...lyc_cmt,content:'验收评价'});
  for(const [lyc_key,lyc_q] of [['products','验收商品'],['categories','验收改名'],['comments','验收评价']]){const lyc_d=await lyc_call(lyc_key+'?q='+encodeURIComponent(lyc_q)+'&size=1&page=1');lyc_assert.equal(lyc_d.total,1);lyc_assert.equal(lyc_d.list.length,1);const lyc_two=await lyc_call(lyc_key+'?size=1&page=2');lyc_assert.equal(lyc_two.page,2);}
  lyc_assert.equal((await lyc_request('shop/products/'+lyc_g.id)).price,222);lyc_assert.equal((await lyc_request('shop/search?q='+encodeURIComponent('验收商品'))).total,1);lyc_assert.equal((await lyc_request('shop/comments?productId='+lyc_g.id))[0].content,'验收评价');lyc_assert.equal((await lyc_call('stats')).stock,lyc_start.stock+9);
  await lyc_call('categories/'+lyc_cat.id,'DELETE',null,409);await lyc_call('comments/'+lyc_c.id,'DELETE');await lyc_call('products/'+lyc_g.id,'DELETE');await lyc_call('categories/'+lyc_cat.id,'DELETE');await lyc_call('products/1','DELETE');lyc_init();await lyc_request('shop/products/1','GET',null,null,404);lyc_assert.equal((await lyc_call('stats')).count,50);
  console.log('通过：种子、登录注册、鉴权、退出、三实体 CRUD/搜索/分页、详情、聚合、二次初始化');
 }finally{if(lyc_server)lyc_server.kill();await lyc_pool.end();if(lyc_created)await lyc_db.query('DROP DATABASE `'+lyc_name+'`');await lyc_db.end();}
})().catch(lyc_e=>{console.error(lyc_e.message);process.exitCode=1;});
