/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 商城接口：关系数据、账号会话、后台分页和统计。 */
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const scrypt=require('node:util').promisify(crypto.scrypt);
const {pool}=require('./db');
const err=(status,msg)=>Object.assign(new Error(msg),{status});
const rows=async(sql,args=[])=>(await pool.query(sql,args))[0];
const entities={
 products:{table:'liang_shop_product',from:'liang_shop_product p JOIN liang_shop_category c ON c.id=p.category_id',id:'p.id',select:'p.id,p.name,p.brand,p.price,p.stock,p.sales,c.name category,p.detail',search:['p.name','p.brand','c.name']},
 categories:{table:'liang_shop_category',from:'liang_shop_category c',id:'c.id',select:'c.*',search:['c.name']},
 comments:{table:'liang_shop_comment',from:'liang_shop_comment r',id:'r.id',select:'r.*',search:['r.user','r.content']}
};
function entity(key){if(!Object.hasOwn(entities,key))throw err(404,'实体不存在');return entities[key];}
function product({detail,...p}){return {...detail,...p,price:Number(p.price)};}
function integer(v,min,max){const n=Number(v);if(!Number.isSafeInteger(n)||n<min||n>max)throw err(400,'整数参数超出范围');return n;}
function text(v,max){if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw err(400,'文字字段为空或过长');return v.trim();}
/* lyc_0817 · 梁钰承 · 24001010817 · 2026-12-03 20:30:00 · GPT-5 Codex · 商品详情校验：只允许已存在的本地图片。 */
function image(v){const file=text(v,180);if(!/^img\/(?:[\w-]+\/)*[\w-]+\.(webp|png|jpe?g|avif)$/i.test(file)||!fs.statSync(path.join(__dirname,'..',file),{throwIfNoEntry:false})?.isFile())throw err(400,'图片不存在或不是商城本地图片：'+file);return file;}
function amount(v,label){const n=Number(v);if(!/^\d+(\.\d{1,2})?$/.test(String(v))||n<=0||n>99999999.99)throw err(400,label+'无效');return n;}
function lines(v,max,clean,label){if(!Array.isArray(v)||v.length>max)throw err(400,label+'最多 '+max+' 项');return [...new Set(v.map(clean))];}
async function list(key,q={},paged=false){
 const e=entity(key), cond=[],args=[];
 if(q.q){const term=text(q.q,160);cond.push('('+e.search.map(x=>`LOCATE(?,${x})>0`).join(' OR ')+')');args.push(...e.search.map(()=>term));}
 if(key==='comments'&&q.productId){cond.push('r.productId=?');args.push(integer(q.productId,1,4294967295));}
 const where=' FROM '+e.from+(cond.length?' WHERE '+cond.join(' AND '):'');
 let page,size,total,limit='';
 if(paged){size=integer(q.size||10,1,100);total=(await rows('SELECT COUNT(*) total'+where,args))[0].total;page=Math.min(integer(q.page||1,1,1000000),Math.max(1,Math.ceil(total/size)));limit=' LIMIT ? OFFSET ?';}
 let data=await rows('SELECT '+e.select+where+' ORDER BY '+e.id+limit,paged?[...args,size,(page-1)*size]:args);
 if(key==='products')data=data.map(product);
 return paged?{list:data,total,page,size}:data;
}
async function byId(id){const e=entities.products;const [p]=await rows('SELECT '+e.select+' FROM '+e.from+' WHERE p.id=?',[integer(id,1,4294967295)]);if(!p)throw err(404,'商品不存在');return product(p);}
async function stats(){const categories=await rows('SELECT c.id,c.name,JSON_LENGTH(c.sections) sort,COUNT(p.id) count,COALESCE(SUM(p.sales),0) sales,COALESCE(SUM(p.stock),0) stock FROM liang_shop_category c LEFT JOIN liang_shop_product p ON c.id=p.category_id GROUP BY c.id ORDER BY c.id');
 for(const c of categories){c.stock=Number(c.stock);c.sales=Number(c.sales);}
 return {categories,...categories.reduce((a,c)=>({count:a.count+c.count,stock:a.stock+c.stock,sales:a.sales+c.sales}),{count:0,stock:0,sales:0})};}
/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 写入白名单：校验字段，用外键防止悬空商品和评价。 */
async function save(key,id,b){const e=entity(key);let fields;
 if(key==='categories')fields={name:text(b.name,80),...(!id?{sections:'[]'}:{})};
 if(key==='comments'){
  const time=text(b.time,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(time)||Number.isNaN(Date.parse(time))||new Date(time).toISOString().slice(0,10)!==time)throw err(400,'日期无效');
  fields={productId:integer(b.productId,1,4294967295),user:text(b.user,64),stars:integer(b.stars,1,5),content:text(b.content,2000),time};
 }
 if(key==='products'){
  const [cat]=await rows('SELECT id FROM liang_shop_category WHERE name=?',[text(b.category,80)]);if(!cat)throw err(400,'分类不存在');
  const price=amount(b.price,'售价');
  fields={name:text(b.name,160),brand:text(b.brand,100),price,stock:integer(b.stock,0,4294967295),category_id:cat.id};
  const detail={};
  if(!id||Object.hasOwn(b,'img'))detail.img=image(b.img);
  if(!id||Object.hasOwn(b,'marketPrice'))detail.marketPrice=amount(b.marketPrice??price,'市场价');
  if(Object.hasOwn(b,'desc')){if(typeof b.desc!=='string'||b.desc.length>2000)throw err(400,'商品描述不能超过 2000 字');detail.desc=b.desc.trim();}
  if(Object.hasOwn(b,'specLabel'))detail.specLabel=text(b.specLabel,32);
  if(Object.hasOwn(b,'specs'))detail.specs=lines(b.specs,30,v=>text(v,64),'规格');
  if(Object.hasOwn(b,'gallery'))detail.gallery=lines(b.gallery,12,image,'图集');
  if(!id)fields.detail=JSON.stringify({gallery:[],desc:'',specLabel:'规格',specs:['默认规格'],tags:[],...detail});
  else if(Object.keys(detail).length){
   const changes=Object.entries(detail);
   const columns=Object.keys(fields).map(k=>'`'+k+'`=?').join(',');
   const expression='JSON_SET(detail,'+changes.map(([key])=>"'$."+key+"',CAST(? AS JSON)").join(',')+')';
   const r=await rows('UPDATE liang_shop_product SET '+columns+', detail='+expression+' WHERE id=?',[...Object.values(fields),...changes.map(([,value])=>JSON.stringify(value)),id]);
   if(!r.affectedRows)throw err(404,'记录不存在');return {id};
  }
 }
 if(id){const r=await rows('UPDATE '+e.table+' SET ? WHERE id=?',[fields,id]);if(!r.affectedRows)throw err(404,'记录不存在');return {id};}
 return {id:(await rows('INSERT INTO '+e.table+' SET ?', [fields])).insertId};
}
const digest=token=>crypto.createHash('sha256').update(token).digest('hex');
function tokenOf(req){return (req.get('Authorization')||'').replace(/^Bearer /,'') || ((req.headers.cookie||'').match(/(?:^|;\s*)liang_session=([a-f0-9]{64})(?:;|$)/)||[])[1] || '';}
async function identity(req){const t=tokenOf(req);if(!/^[a-f0-9]{64}$/.test(t))return null;return (await rows('SELECT u.id,u.phone,u.role FROM liang_shop_session s JOIN liang_shop_user u ON u.id=s.user_id WHERE s.digest=? AND s.expires>NOW()',[digest(t)]))[0]||null;}
async function requireAdmin(req){const u=await identity(req);if(!u)throw err(401,'请先登录');if(u.role!=='admin')throw err(403,'需要管理员权限');}
/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 会话：口令加盐派生，服务端仅保存随机令牌摘要。 */
function install(app){
 const wrap=fn=>(req,res,next)=>Promise.resolve().then(()=>fn(req,res,next)).catch(e=>next(({ER_DUP_ENTRY:err(409,'手机号或名称已存在'),ER_ROW_IS_REFERENCED_2:err(409,'请先移走该分类下的商品'),ER_NO_REFERENCED_ROW_2:err(400,'关联记录不存在')})[e.code]||e));
 const api=(method,path,fn)=>app[method]('/api/'+path,wrap(async(req,res)=>{const data=await fn(req,res);res.set('Cache-Control','no-store').json({code:0,message:'成功',msg:'成功',data});}));
 app.get('/admin.html',wrap(async(req,res,next)=>{res.set('Cache-Control','no-store');const u=await identity(req);if(!u)return res.redirect('/login.html?next=admin');if(u.role!=='admin')return res.status(403).send('需要管理员权限。<a href="/login.html?next=admin">切换账号</a>');next();}));
 app.use('/api/admin',wrap(async(req,res,next)=>{await requireAdmin(req);next();}));
 api('get','shop/search',req=>list('products',req.query,true));
 api('get','shop/products/:id',req=>byId(req.params.id));
 api('get','shop/:entity',req=>list(req.params.entity,req.query,Boolean(req.query.page)));
 api('get','admin/stats',()=>stats());
 api('get','admin/:entity',req=>list(req.params.entity,req.query,true));
 api('post','admin/:entity',req=>save(req.params.entity,null,req.body));
 api('put','admin/:entity/:id',req=>save(req.params.entity,integer(req.params.id,1,4294967295),req.body));
 api('delete','admin/:entity/:id',async req=>{const r=await rows('DELETE FROM '+entity(req.params.entity).table+' WHERE id=?',[integer(req.params.id,1,4294967295)]);if(!r.affectedRows)throw err(404,'记录不存在');return null;});
 for(const mode of ['login','register'])api('post','auth/'+mode,async(req,res)=>{
  const {phone,password}=req.body||{};if(typeof phone!=='string'||!/^1[3-9]\d{9}$/.test(phone)||typeof password!=='string'||password.length<8||password.length>64)throw err(400,'请输入有效手机号及8至64位密码');
  let user;
  if(mode==='register'){const salt=crypto.randomBytes(16).toString('hex'),hash=(await scrypt(password,salt,64)).toString('hex');const r=await rows('INSERT INTO liang_shop_user(phone,salt,password_hash) VALUES (?,?,?)',[phone,salt,hash]);user={id:r.insertId,phone,role:'user'};}
  else {const [u]=await rows('SELECT * FROM liang_shop_user WHERE phone=?',[phone]);const hash=await scrypt(password,u?.salt||'unregistered',64);if(!u||!crypto.timingSafeEqual(hash,Buffer.from(u.password_hash,'hex')))throw err(401,'手机号或密码不正确');user={id:u.id,phone,role:u.role};}
  const token=crypto.randomBytes(32).toString('hex');await rows('INSERT INTO liang_shop_session VALUES (?,?,DATE_ADD(NOW(),INTERVAL 7 DAY))',[digest(token),user.id]);res.cookie('liang_session',token,{httpOnly:true,sameSite:'strict',secure:req.secure,maxAge:604800000});return {token,user};
 });
 api('get','auth/me',async req=>{const u=await identity(req);if(!u)throw err(401,'请先登录');return u;});
 api('post','auth/logout',async(req,res)=>{await rows('DELETE FROM liang_shop_session WHERE digest=?',[digest(tokenOf(req))]);res.clearCookie('liang_session',{path:'/'});return null;});
}
module.exports={install,byId,list};
