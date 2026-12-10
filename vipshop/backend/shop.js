/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 商城接口：关系数据、账号会话、后台分页和统计。 */
const lyc_crypto=require('node:crypto');
const lyc_fs=require('node:fs');
const lyc_path=require('node:path');
const lyc_scrypt=require('node:util').promisify(lyc_crypto.scrypt);
const {pool: lyc_pool}=require('./db');
const lyc_err=(lyc_status,lyc_msg)=>Object.assign(new Error(lyc_msg),{status: lyc_status});
const lyc_rows=async(lyc_sql,lyc_args=[])=>(await lyc_pool.query(lyc_sql,lyc_args))[0];
const lyc_entities={
 products:{table:'liang_shop_product',from:'liang_shop_product p JOIN liang_shop_category c ON c.id=p.category_id',id:'p.id',select:'p.id,p.name,p.brand,p.price,p.stock,p.sales,c.name category,p.detail',search:['p.name','p.brand','c.name']},
 categories:{table:'liang_shop_category',from:'liang_shop_category c',id:'c.id',select:'c.*',search:['c.name']},
 comments:{table:'liang_shop_comment',from:'liang_shop_comment r',id:'r.id',select:'r.*',search:['r.user','r.content']}
};
function lyc_entity(lyc_key){if(!Object.hasOwn(lyc_entities,lyc_key))throw lyc_err(404,'实体不存在');return lyc_entities[lyc_key];}
function lyc_product({detail: lyc_detail,...lyc_p}){return {...lyc_detail,...lyc_p,price:Number(lyc_p.price)};}
function lyc_integer(lyc_v,lyc_min,lyc_max){const lyc_n=Number(lyc_v);if(!Number.isSafeInteger(lyc_n)||lyc_n<lyc_min||lyc_n>lyc_max)throw lyc_err(400,'整数参数超出范围');return lyc_n;}
function lyc_text(lyc_v,lyc_max){if(typeof lyc_v!=='string'||!lyc_v.trim()||lyc_v.trim().length>lyc_max)throw lyc_err(400,'文字字段为空或过长');return lyc_v.trim();}
/* lyc_0817 · 梁钰承 · 24001010817 · 2026-12-03 20:30:00 · GPT-5 Codex · 商品详情校验：只允许已存在的本地图片。 */
function lyc_image(lyc_v){const lyc_file=lyc_text(lyc_v,180);if(!/^img\/(?:[\w-]+\/)*[\w-]+\.(webp|png|jpe?g|avif)$/i.test(lyc_file)||!lyc_fs.statSync(lyc_path.join(__dirname,'..',lyc_file),{throwIfNoEntry:false})?.isFile())throw lyc_err(400,'图片不存在或不是商城本地图片：'+lyc_file);return lyc_file;}
function lyc_amount(lyc_v,lyc_label){const lyc_n=Number(lyc_v);if(!/^\d+(\.\d{1,2})?$/.test(String(lyc_v))||lyc_n<=0||lyc_n>99999999.99)throw lyc_err(400,lyc_label+'无效');return lyc_n;}
function lyc_lines(lyc_v,lyc_max,lyc_clean,lyc_label){if(!Array.isArray(lyc_v)||lyc_v.length>lyc_max)throw lyc_err(400,lyc_label+'最多 '+lyc_max+' 项');return [...new Set(lyc_v.map(lyc_clean))];}
async function lyc_list(lyc_key,lyc_q={},lyc_paged=false){
 const lyc_e=lyc_entity(lyc_key), lyc_cond=[],lyc_args=[];
 if(lyc_q.q){const lyc_term=lyc_text(lyc_q.q,160);lyc_cond.push('('+lyc_e.search.map(lyc_x=>`LOCATE(?,${lyc_x})>0`).join(' OR ')+')');lyc_args.push(...lyc_e.search.map(()=>lyc_term));}
 if(lyc_key==='comments'&&lyc_q.productId){lyc_cond.push('r.productId=?');lyc_args.push(lyc_integer(lyc_q.productId,1,4294967295));}
 const lyc_where=' FROM '+lyc_e.from+(lyc_cond.length?' WHERE '+lyc_cond.join(' AND '):'');
 let lyc_page,lyc_size,lyc_total,lyc_limit='';
 if(lyc_paged){lyc_size=lyc_integer(lyc_q.size||10,1,100);lyc_total=(await lyc_rows('SELECT COUNT(*) total'+lyc_where,lyc_args))[0].total;lyc_page=Math.min(lyc_integer(lyc_q.page||1,1,1000000),Math.max(1,Math.ceil(lyc_total/lyc_size)));lyc_limit=' LIMIT ? OFFSET ?';}
 let lyc_data=await lyc_rows('SELECT '+lyc_e.select+lyc_where+' ORDER BY '+lyc_e.id+lyc_limit,lyc_paged?[...lyc_args,lyc_size,(lyc_page-1)*lyc_size]:lyc_args);
 if(lyc_key==='products')lyc_data=lyc_data.map(lyc_product);
 return lyc_paged?{list:lyc_data,total: lyc_total,page: lyc_page,size: lyc_size}:lyc_data;
}
async function lyc_byId(lyc_id){const lyc_e=lyc_entities.products;const [lyc_p]=await lyc_rows('SELECT '+lyc_e.select+' FROM '+lyc_e.from+' WHERE p.id=?',[lyc_integer(lyc_id,1,4294967295)]);if(!lyc_p)throw lyc_err(404,'商品不存在');return lyc_product(lyc_p);}
async function lyc_stats(){const lyc_categories=await lyc_rows('SELECT c.id,c.name,JSON_LENGTH(c.sections) sort,COUNT(p.id) count,COALESCE(SUM(p.sales),0) sales,COALESCE(SUM(p.stock),0) stock FROM liang_shop_category c LEFT JOIN liang_shop_product p ON c.id=p.category_id GROUP BY c.id ORDER BY c.id');
 for(const lyc_c of lyc_categories){lyc_c.stock=Number(lyc_c.stock);lyc_c.sales=Number(lyc_c.sales);}
 return {categories: lyc_categories,...lyc_categories.reduce((lyc_a,lyc_c)=>({count:lyc_a.count+lyc_c.count,stock:lyc_a.stock+lyc_c.stock,sales:lyc_a.sales+lyc_c.sales}),{count:0,stock:0,sales:0})};}
/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 写入白名单：校验字段，用外键防止悬空商品和评价。 */
async function lyc_save(lyc_key,lyc_id,lyc_b){const lyc_e=lyc_entity(lyc_key);let lyc_fields;
 if(lyc_key==='categories')lyc_fields={name:lyc_text(lyc_b.name,80),...(!lyc_id?{sections:'[]'}:{})};
 if(lyc_key==='comments'){
  const lyc_time=lyc_text(lyc_b.time,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(lyc_time)||Number.isNaN(Date.parse(lyc_time))||new Date(lyc_time).toISOString().slice(0,10)!==lyc_time)throw lyc_err(400,'日期无效');
  lyc_fields={productId:lyc_integer(lyc_b.productId,1,4294967295),user:lyc_text(lyc_b.user,64),stars:lyc_integer(lyc_b.stars,1,5),content:lyc_text(lyc_b.content,2000),time: lyc_time};
 }
 if(lyc_key==='products'){
  const [lyc_cat]=await lyc_rows('SELECT id FROM liang_shop_category WHERE name=?',[lyc_text(lyc_b.category,80)]);if(!lyc_cat)throw lyc_err(400,'分类不存在');
  const lyc_price=lyc_amount(lyc_b.price,'售价');
  lyc_fields={name:lyc_text(lyc_b.name,160),brand:lyc_text(lyc_b.brand,100),price: lyc_price,stock:lyc_integer(lyc_b.stock,0,4294967295),category_id:lyc_cat.id};
  const lyc_detail={};
  if(!lyc_id||Object.hasOwn(lyc_b,'img'))lyc_detail.img=lyc_image(lyc_b.img);
  if(!lyc_id||Object.hasOwn(lyc_b,'marketPrice'))lyc_detail.marketPrice=lyc_amount(lyc_b.marketPrice??lyc_price,'市场价');
  if(Object.hasOwn(lyc_b,'desc')){if(typeof lyc_b.desc!=='string'||lyc_b.desc.length>2000)throw lyc_err(400,'商品描述不能超过 2000 字');lyc_detail.desc=lyc_b.desc.trim();}
  if(Object.hasOwn(lyc_b,'specLabel'))lyc_detail.specLabel=lyc_text(lyc_b.specLabel,32);
  if(Object.hasOwn(lyc_b,'specs'))lyc_detail.specs=lyc_lines(lyc_b.specs,30,lyc_v=>lyc_text(lyc_v,64),'规格');
  if(Object.hasOwn(lyc_b,'gallery'))lyc_detail.gallery=lyc_lines(lyc_b.gallery,12,lyc_image,'图集');
  if(!lyc_id)lyc_fields.detail=JSON.stringify({gallery:[],desc:'',specLabel:'规格',specs:['默认规格'],tags:[],...lyc_detail});
  else if(Object.keys(lyc_detail).length){
   const lyc_changes=Object.entries(lyc_detail);
   const lyc_columns=Object.keys(lyc_fields).map(lyc_k=>'`'+lyc_k+'`=?').join(',');
   const lyc_expression='JSON_SET(detail,'+lyc_changes.map(([lyc_key])=>"'$."+lyc_key+"',CAST(? AS JSON)").join(',')+')';
   const lyc_r=await lyc_rows('UPDATE liang_shop_product SET '+lyc_columns+', detail='+lyc_expression+' WHERE id=?',[...Object.values(lyc_fields),...lyc_changes.map(([,lyc_value])=>JSON.stringify(lyc_value)),lyc_id]);
   if(!lyc_r.affectedRows)throw lyc_err(404,'记录不存在');return {id: lyc_id};
  }
 }
 if(lyc_id){const lyc_r=await lyc_rows('UPDATE '+lyc_e.table+' SET ? WHERE id=?',[lyc_fields,lyc_id]);if(!lyc_r.affectedRows)throw lyc_err(404,'记录不存在');return {id: lyc_id};}
 return {id:(await lyc_rows('INSERT INTO '+lyc_e.table+' SET ?', [lyc_fields])).insertId};
}
const lyc_digest=lyc_token=>lyc_crypto.createHash('sha256').update(lyc_token).digest('hex');
function lyc_tokenOf(lyc_req){return (lyc_req.get('Authorization')||'').replace(/^Bearer /,'') || ((lyc_req.headers.cookie||'').match(/(?:^|;\s*)liang_session=([a-f0-9]{64})(?:;|$)/)||[])[1] || '';}
async function lyc_identity(lyc_req){const lyc_t=lyc_tokenOf(lyc_req);if(!/^[a-f0-9]{64}$/.test(lyc_t))return null;return (await lyc_rows('SELECT u.id,u.phone,u.role FROM liang_shop_session s JOIN liang_shop_user u ON u.id=s.user_id WHERE s.digest=? AND s.expires>NOW()',[lyc_digest(lyc_t)]))[0]||null;}
async function lyc_requireAdmin(lyc_req){const lyc_u=await lyc_identity(lyc_req);if(!lyc_u)throw lyc_err(401,'请先登录');if(lyc_u.role!=='admin')throw lyc_err(403,'需要管理员权限');}
/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 会话：口令加盐派生，服务端仅保存随机令牌摘要。 */
function lyc_install(lyc_app){
 const lyc_wrap=lyc_fn=>(lyc_req,lyc_res,lyc_next)=>Promise.resolve().then(()=>lyc_fn(lyc_req,lyc_res,lyc_next)).catch(lyc_e=>lyc_next(({ER_DUP_ENTRY:lyc_err(409,'手机号或名称已存在'),ER_ROW_IS_REFERENCED_2:lyc_err(409,'请先移走该分类下的商品'),ER_NO_REFERENCED_ROW_2:lyc_err(400,'关联记录不存在')})[lyc_e.code]||lyc_e));
 /* soft=true：实体名不在白名单时交给后续路由处理（如 /api/admin/content 由内容配置模块接管） */
 const lyc_api=(lyc_method,lyc_path,lyc_fn,lyc_soft)=>lyc_app[lyc_method]('/api/'+lyc_path,(lyc_req,lyc_res,lyc_next)=>{
  if(lyc_soft&&!Object.hasOwn(lyc_entities,lyc_req.params.entity||''))return lyc_next();
  return lyc_wrap(async(lyc_rq,lyc_rs)=>{const lyc_data=await lyc_fn(lyc_rq,lyc_rs);lyc_rs.set('Cache-Control','no-store').json({code:0,message:'成功',msg:'成功',data: lyc_data});})(lyc_req,lyc_res,lyc_next);
 });
 lyc_app.get('/admin.html',lyc_wrap(async(lyc_req,lyc_res,lyc_next)=>{lyc_res.set('Cache-Control','no-store');const lyc_u=await lyc_identity(lyc_req);if(!lyc_u)return lyc_res.redirect('/login.html?next=admin.html');if(lyc_u.role!=='admin')return lyc_res.status(403).send('需要管理员权限。<a href="/login.html">切换账号</a>');lyc_next();}));
 lyc_app.use('/api/admin',lyc_wrap(async(lyc_req,lyc_res,lyc_next)=>{await lyc_requireAdmin(lyc_req);lyc_next();}));
 lyc_api('get','shop/search',lyc_req=>lyc_list('products',lyc_req.query,true));
 lyc_api('get','shop/products/:id',lyc_req=>lyc_byId(lyc_req.params.id));
 lyc_api('get','shop/:entity',lyc_req=>lyc_list(lyc_req.params.entity,lyc_req.query,Boolean(lyc_req.query.page)));
 lyc_api('get','admin/stats',()=>lyc_stats());
 lyc_api('get','admin/:entity',lyc_req=>lyc_list(lyc_req.params.entity,lyc_req.query,true),true);
 lyc_api('post','admin/:entity',lyc_req=>lyc_save(lyc_req.params.entity,null,lyc_req.body),true);
 lyc_api('put','admin/:entity/:id',lyc_req=>lyc_save(lyc_req.params.entity,lyc_integer(lyc_req.params.id,1,4294967295),lyc_req.body),true);
 lyc_api('delete','admin/:entity/:id',async lyc_req=>{const lyc_r=await lyc_rows('DELETE FROM '+lyc_entity(lyc_req.params.entity).table+' WHERE id=?',[lyc_integer(lyc_req.params.id,1,4294967295)]);if(!lyc_r.affectedRows)throw lyc_err(404,'记录不存在');return null;},true);
 for(const lyc_mode of ['login','register'])lyc_api('post','auth/'+lyc_mode,async(lyc_req,lyc_res)=>{
  const {phone: lyc_phone,password: lyc_password}=lyc_req.body||{};
  /* lyc_0817 · 2026-12-10 13:40:00 · DeepSeek-V4.1-Flash · 账号规则 —— 普通用户用 11 位手机号；root 为唯一管理员账号，只走登录、不开放注册。 */
  const lyc_valid=typeof lyc_phone==='string'&&(lyc_phone==='root'||/^1[3-9]\d{9}$/.test(lyc_phone));
  if(!lyc_valid||typeof lyc_password!=='string'||lyc_password.length<6||lyc_password.length>64)throw lyc_err(400,'请输入有效账号及6至64位密码');
  let lyc_user;
  if(lyc_mode==='register'){if(lyc_phone==='root')throw lyc_err(403,'root 为系统管理员保留账号，不可注册');const lyc_salt=lyc_crypto.randomBytes(16).toString('hex'),lyc_hash=(await lyc_scrypt(lyc_password,lyc_salt,64)).toString('hex');const lyc_r=await lyc_rows('INSERT INTO liang_shop_user(phone,salt,password_hash) VALUES (?,?,?)',[lyc_phone,lyc_salt,lyc_hash]);lyc_user={id:lyc_r.insertId,phone: lyc_phone,role:'user'};}
  else {const [lyc_u]=await lyc_rows('SELECT * FROM liang_shop_user WHERE phone=?',[lyc_phone]);const lyc_hash=await lyc_scrypt(lyc_password,lyc_u?.salt||'unregistered',64);if(!lyc_u||!lyc_crypto.timingSafeEqual(lyc_hash,Buffer.from(lyc_u.password_hash,'hex')))throw lyc_err(401,'账号或密码不正确');lyc_user={id:lyc_u.id,phone: lyc_phone,role:lyc_u.role};}
  const lyc_token=lyc_crypto.randomBytes(32).toString('hex');await lyc_rows('INSERT INTO liang_shop_session VALUES (?,?,DATE_ADD(NOW(),INTERVAL 7 DAY))',[lyc_digest(lyc_token),lyc_user.id]);lyc_res.cookie('liang_session',lyc_token,{httpOnly:true,sameSite:'strict',secure:lyc_req.secure,maxAge:604800000});return {token: lyc_token,user: lyc_user};
 });
 lyc_api('get','auth/me',async lyc_req=>{const lyc_u=await lyc_identity(lyc_req);if(!lyc_u)throw lyc_err(401,'请先登录');return lyc_u;});
 lyc_api('post','auth/logout',async(lyc_req,lyc_res)=>{await lyc_rows('DELETE FROM liang_shop_session WHERE digest=?',[lyc_digest(lyc_tokenOf(lyc_req))]);lyc_res.clearCookie('liang_session',{path:'/'});return null;});
}
module.exports={install: lyc_install,byId: lyc_byId,list: lyc_list};
