/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 集成验收：临时独立数据库、真实 HTTP 和 MySQL，不写入商城业务库。 */
const assert=require('node:assert/strict'),{randomBytes}=require('node:crypto'),{spawn,execFileSync}=require('node:child_process');
const name='vipshop_check_'+randomBytes(8).toString('hex');process.env.DB_NAME=name;
const {mysql,config,pool}=require('./db');
const init=()=>execFileSync(process.execPath,['init.js'],{cwd:__dirname,env:process.env});
(async()=>{const db=await mysql.createConnection(config);let server,created=false;
 try{await db.query('CREATE DATABASE `'+name+'` CHARACTER SET utf8mb4');created=true;init();
  const listener=require('node:net').createServer();await new Promise(r=>listener.listen(0,'127.0.0.1',r));const port=listener.address().port;await new Promise(r=>listener.close(r));
  server=spawn(process.execPath,['server.js'],{cwd:__dirname,env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit']});await new Promise((r,j)=>{server.stdout.once('data',r);server.once('exit',()=>j(Error('验收服务未启动')));});
  const base='http://127.0.0.1:'+port;
  const request=async(path,method='GET',body,token,status=200)=>{const r=await fetch(base+'/api/'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body&&JSON.stringify(body)});const j=await r.json();assert.equal(r.status,status,path+': '+j.message);return j.data;};
  const page=async(cookie='')=>fetch(base+'/admin.html',{headers:{cookie},redirect:'manual'});
  assert.equal((await page()).status,302);await request('admin/stats','GET',null,null,401);
  const auth={phone:'13900000017',password:randomBytes(16).toString('hex')};const u=await request('auth/register','POST',{...auth,role:'admin'});assert.equal(u.user.role,'user');await request('auth/register','POST',auth,null,409);await request('auth/login','POST',{...auth,password:'wrongpass'},null,401);
  await request('admin/products','GET',null,u.token,403);assert.equal((await page('liang_session='+u.token)).status,403);
  await request('auth/logout','POST',null,u.token);await request('auth/me','GET',null,u.token,401);
  execFileSync(process.execPath,['grant-admin.js',auth.phone],{cwd:__dirname});const {token}=await request('auth/login','POST',auth);assert.equal((await page('liang_session='+token)).status,200);
  const call=(path,method,body,status)=>request('admin/'+path,method,body,token,status);
  const start=await call('stats');assert.equal(start.count,51);assert.equal(start.categories.length,5);assert.equal((await request('shop/comments')).length,255);
  const cat=await call('categories','POST',{name:'验收分类'});await call('categories/'+cat.id,'PUT',{name:'验收改名'});
  const item={name:'验收商品',brand:'测试品牌',category:'验收改名',price:123.45,stock:17,img:'img/products/product-1-1.webp'};const g=await call('products','POST',item);await call('products/'+g.id,'PUT',{...item,stock:9,price:222});
  const updated={img:'img/products/product-1-2.webp',gallery:['img/products/product-1-3.webp'],marketPrice:299,desc:'验收详情描述',specLabel:'尺码',specs:['37','38']};
  await call('products/'+g.id,'PUT',{...item,...updated,stock:9,price:222});
  const detail=await request('shop/products/'+g.id);
  for(const key of Object.keys(updated))assert.deepEqual(detail[key],updated[key]);
  await call('products/'+g.id,'PUT',{...item,stock:9,price:222});
  assert.equal((await request('shop/products/'+g.id)).desc,updated.desc);
  await call('products/'+g.id,'PUT',{...item,gallery:['https://example.com/a.png']},400);
  await call('products/'+g.id,'PUT',{...item,img:'img/products/not-present.png'},400);
  const cmt={productId:g.id,user:'测试',time:'2026-12-03',content:'真实写入',stars:5};const c=await call('comments','POST',cmt);await call('comments/'+c.id,'PUT',{...cmt,content:'验收评价'});
  for(const [key,q] of [['products','验收商品'],['categories','验收改名'],['comments','验收评价']]){const d=await call(key+'?q='+encodeURIComponent(q)+'&size=1&page=1');assert.equal(d.total,1);assert.equal(d.list.length,1);const two=await call(key+'?size=1&page=2');assert.equal(two.page,2);}
  assert.equal((await request('shop/products/'+g.id)).price,222);assert.equal((await request('shop/search?q='+encodeURIComponent('验收商品'))).total,1);assert.equal((await request('shop/comments?productId='+g.id))[0].content,'验收评价');assert.equal((await call('stats')).stock,start.stock+9);
  await call('categories/'+cat.id,'DELETE',null,409);await call('comments/'+c.id,'DELETE');await call('products/'+g.id,'DELETE');await call('categories/'+cat.id,'DELETE');await call('products/1','DELETE');init();await request('shop/products/1','GET',null,null,404);assert.equal((await call('stats')).count,50);
  console.log('通过：种子、登录注册、鉴权、退出、三实体 CRUD/搜索/分页、详情、聚合、二次初始化');
 }finally{if(server)server.kill();await pool.end();if(created)await db.query('DROP DATABASE `'+name+'`');await db.end();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
