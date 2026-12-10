/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-10 | 模型：DeepSeek-V4.1-Flash */
/* lyc_0817 · 2026-12-10 14:20:00 · DeepSeek-V4.1-Flash · 全站接口总表 —— 商城业务、页面内容配置、评价分析与 AI 导购的全部 /api 路由集中在本文件，server.js 只负责静态托管与启动。 */
const lyc_express=require('express');
const lyc_DEFAULTS = require('./content-defaults.json');
const {analyze: lyc_analyze}=require('./analysis');
const {buildSystem: lyc_buildSystem,streamAnswer: lyc_streamAnswer}=require('./chat');
const lyc_ok=(lyc_res,lyc_data)=>lyc_res.json({code:0,message:'成功',msg:'成功',data: lyc_data});
const lyc_fail=(lyc_status,lyc_msg)=>Object.assign(Error(lyc_msg),{status: lyc_status});
const lyc_route=lyc_fn=>(lyc_req,lyc_res,lyc_next)=>Promise.resolve(lyc_fn(lyc_req,lyc_res)).catch(lyc_next);

const lyc_crypto=require('node:crypto');
const lyc_fs=require('node:fs');
const lyc_path=require('node:path');
const lyc_scrypt=require('node:util').promisify(lyc_crypto.scrypt);
const {pool: lyc_pool}=require('./db');
const lyc_err=(lyc_status,lyc_msg)=>Object.assign(new Error(lyc_msg),{status: lyc_status});
const lyc_rows=async(lyc_sql,lyc_args=[])=>(await lyc_pool.query(lyc_sql,lyc_args))[0];
const lyc_entities={
 flash:{table:'lyc_flash_item',from:'lyc_flash_item f JOIN liang_shop_product p ON p.id=f.lyc_product_id',id:'f.lyc_product_id',pk:'lyc_product_id',select:'p.id,p.name,f.lyc_total total,f.lyc_sold sold',search:['p.name','p.brand']},
 products:{table:'liang_shop_product',from:'liang_shop_product p JOIN liang_shop_category c ON c.id=p.category_id',id:'p.id',select:'p.id,p.name,p.brand,p.price,p.stock,p.sales,c.name category,p.detail',search:['p.name','p.brand','c.name']},
 categories:{table:'liang_shop_category',from:'liang_shop_category c',id:'c.id',select:'c.*',search:['c.name']},
 comments:{table:'liang_shop_comment',from:'liang_shop_comment r',id:'r.id',select:'r.id,r.productId,r.user,r.stars,r.content,r.time',search:['r.user','r.content']}
};
function lyc_entity(lyc_key){if(!Object.hasOwn(lyc_entities,lyc_key))throw lyc_err(404,'实体不存在');return lyc_entities[lyc_key];}
function lyc_product({detail: lyc_detail,...lyc_p}){return {...lyc_detail,...lyc_p,price:Number(lyc_p.price)};}
function lyc_integer(lyc_v,lyc_min,lyc_max){const lyc_n=Number(lyc_v);if(!Number.isSafeInteger(lyc_n)||lyc_n<lyc_min||lyc_n>lyc_max)throw lyc_err(400,'整数参数超出范围');return lyc_n;}
function lyc_text(lyc_v,lyc_max){if(typeof lyc_v!=='string'||!lyc_v.trim()||lyc_v.trim().length>lyc_max)throw lyc_err(400,'文字字段为空或过长');return lyc_v.trim();}
/* lyc_0817 · 梁钰承 · 24001010817 · 2026-12-03 20:30:00 · GPT-5 Codex · 商品详情校验：只允许已存在的本地图片。 */
function lyc_image(lyc_v){const lyc_file=lyc_text(lyc_v,180);if(!/^img\/(?:[\w-]+\/)*[\w-]+\.(webp|png|jpe?g|avif)$/i.test(lyc_file)||!lyc_fs.statSync(lyc_path.join(__dirname,'..','frontend',lyc_file),{throwIfNoEntry:false})?.isFile())throw lyc_err(400,'图片不存在或不是商城本地图片：'+lyc_file);return lyc_file;}
function lyc_amount(lyc_v,lyc_label){const lyc_n=Number(lyc_v);if(!/^\d+(\.\d{1,2})?$/.test(String(lyc_v))||lyc_n<=0||lyc_n>99999999.99)throw lyc_err(400,lyc_label+'无效');return lyc_n;}
function lyc_lines(lyc_v,lyc_max,lyc_clean,lyc_label){if(!Array.isArray(lyc_v)||lyc_v.length>lyc_max)throw lyc_err(400,lyc_label+'最多 '+lyc_max+' 项');return [...new Set(lyc_v.map(lyc_clean))];}
async function lyc_list(lyc_key,lyc_q={},lyc_paged=false,lyc_viewer=null){
 const lyc_e=lyc_entity(lyc_key), lyc_cond=[],lyc_args=[];
 if(lyc_q.q){const lyc_term=lyc_text(lyc_q.q,160);lyc_cond.push('('+lyc_e.search.map(lyc_x=>`LOCATE(?,${lyc_x})>0`).join(' OR ')+')');lyc_args.push(...lyc_e.search.map(()=>lyc_term));}
 if(lyc_key==='comments'&&lyc_q.productId){lyc_cond.push('r.productId=?');lyc_args.push(lyc_integer(lyc_q.productId,1,4294967295));}
 const lyc_where=' FROM '+lyc_e.from+(lyc_cond.length?' WHERE '+lyc_cond.join(' AND '):'');
 let lyc_page,lyc_size,lyc_total,lyc_limit='';
 if(lyc_paged){lyc_size=lyc_integer(lyc_q.size||10,1,100);lyc_total=(await lyc_rows('SELECT COUNT(*) total'+lyc_where,lyc_args))[0].total;lyc_page=Math.min(lyc_integer(lyc_q.page||1,1,1000000),Math.max(1,Math.ceil(lyc_total/lyc_size)));lyc_limit=' LIMIT ? OFFSET ?';}
 const lyc_isComment=lyc_key==='comments';
 const lyc_select=lyc_e.select+(lyc_isComment?',(r.lyc_author_id <=> ? AND r.lyc_author_id IS NOT NULL) canDelete':'');
 if (lyc_isComment) lyc_args.unshift(lyc_viewer);
 let lyc_data=await lyc_rows('SELECT '+lyc_select+lyc_where+' ORDER BY '+lyc_e.id+(lyc_isComment?' DESC':'')+lyc_limit,lyc_paged?[...lyc_args,lyc_size,(lyc_page-1)*lyc_size]:lyc_args);
 if(lyc_isComment) for(const lyc_row of lyc_data) lyc_row.canDelete=Boolean(lyc_row.canDelete);
 if(lyc_key==='products')lyc_data=lyc_data.map(lyc_product);
 return lyc_paged?{list:lyc_data,total: lyc_total,page: lyc_page,size: lyc_size}:lyc_data;
}
async function lyc_byId(lyc_id){const lyc_e=lyc_entities.products;const [lyc_p]=await lyc_rows('SELECT '+lyc_e.select+' FROM '+lyc_e.from+' WHERE p.id=?',[lyc_integer(lyc_id,1,4294967295)]);if(!lyc_p)throw lyc_err(404,'商品不存在');return lyc_product(lyc_p);}
async function lyc_stats(){const lyc_categories=await lyc_rows('SELECT c.id,c.name,JSON_LENGTH(c.sections) sort,COUNT(p.id) count,COALESCE(SUM(p.sales),0) sales,COALESCE(SUM(p.stock),0) stock FROM liang_shop_category c LEFT JOIN liang_shop_product p ON c.id=p.category_id GROUP BY c.id ORDER BY c.id');
 for(const lyc_c of lyc_categories){lyc_c.stock=Number(lyc_c.stock);lyc_c.sales=Number(lyc_c.sales);}
 return {categories: lyc_categories,...lyc_categories.reduce((lyc_a,lyc_c)=>({count:lyc_a.count+lyc_c.count,stock:lyc_a.stock+lyc_c.stock,sales:lyc_a.sales+lyc_c.sales}),{count:0,stock:0,sales:0})};}
/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 写入白名单：校验字段，用外键防止悬空商品和评价。 */
async function lyc_save(lyc_key,lyc_id,lyc_b){const lyc_e=lyc_entity(lyc_key);let lyc_fields;
 if(lyc_key==='flash') {
  const lyc_total=lyc_integer(lyc_b.total,1,10000000),lyc_sold=lyc_integer(lyc_b.sold,0,lyc_total);
  const lyc_productId=lyc_id||lyc_integer(lyc_b.productId,1,4294967295);
  if(lyc_id) {
   const lyc_result=await lyc_rows('UPDATE lyc_flash_item SET lyc_total=?,lyc_sold=? WHERE lyc_product_id=?',[lyc_total,lyc_sold,lyc_id]);
   if(!lyc_result.affectedRows) throw lyc_err(404,'活动不存在');
  } else await lyc_rows('INSERT INTO lyc_flash_item VALUES (?,?,?)',[lyc_productId,lyc_total,lyc_sold]);
  return {id:lyc_productId};
 }
 if(lyc_key==='categories')lyc_fields={name:lyc_text(lyc_b.name,80),...(!lyc_id?{sections:'[]'}:{})};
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
async function lyc_identity(lyc_req){const lyc_t=lyc_tokenOf(lyc_req);if(!/^[a-f0-9]{64}$/.test(lyc_t))return null;return (await lyc_rows("SELECT u.id,u.phone,IF(u.phone='root','admin','user') role FROM liang_shop_session s JOIN liang_shop_user u ON u.id=s.user_id WHERE s.digest=? AND s.expires>NOW()",[lyc_digest(lyc_t)]))[0]||null;}
async function lyc_requireAdmin(lyc_req){const lyc_u=await lyc_identity(lyc_req);if(!lyc_u)throw lyc_err(401,'请先登录');if(lyc_u.role!=='admin')throw lyc_err(403,'需要管理员权限');}
/* lyc_0817 · 2026-12-10 16:00:00 · GPT-6（Codex） · 会员资料、活动与结算 —— 按会话隔离账号，事务内检查版本并保存。 */
async function lyc_member(lyc_req) {
 const lyc_user = await lyc_identity(lyc_req);
 if (!lyc_user) throw lyc_err(401,'请先登录');
 return lyc_user;
}
const lyc_memberSelect = 'SELECT lyc_profile profile,lyc_values state,lyc_revision revision FROM lyc_member_state WHERE lyc_user_id=?';
const lyc_emptyMember = () => ({profile:{},state:{},revision:0});
async function lyc_changeMember(lyc_id, lyc_change) {
 const lyc_conn = await lyc_pool.getConnection();
 try {
  await lyc_conn.beginTransaction();
  const [[lyc_account]] = await lyc_conn.execute('SELECT id,phone FROM liang_shop_user WHERE id=? FOR UPDATE',[lyc_id]);
  if (!lyc_account) throw lyc_err(404,'用户不存在');
  await lyc_conn.execute('INSERT IGNORE INTO lyc_member_state VALUES (?,JSON_OBJECT(),JSON_OBJECT(),0)',[lyc_id]);
  const [[lyc_data]] = await lyc_conn.execute(lyc_memberSelect+' FOR UPDATE',[lyc_id]);
  await lyc_change(lyc_data,lyc_conn,lyc_account);
  await lyc_conn.execute('UPDATE lyc_member_state SET lyc_profile=?,lyc_values=?,lyc_revision=? WHERE lyc_user_id=?',
    [JSON.stringify(lyc_data.profile),JSON.stringify(lyc_data.state),++lyc_data.revision,lyc_id]);
  await lyc_conn.commit();
  return lyc_data;
 } catch (lyc_error) { await lyc_conn.rollback(); throw lyc_error; }
 finally { lyc_conn.release(); }
}
function lyc_editProfile(lyc_profile,lyc_body) {
 for (const [lyc_key,lyc_limit] of Object.entries({nickname:32,address:255,gender:12,birthday:10,avatar:1450000})) {
  if (!Object.hasOwn(lyc_body,lyc_key)) continue;
  const lyc_value=lyc_body[lyc_key];
  if (typeof lyc_value!=='string' || lyc_value.length>lyc_limit) throw lyc_err(400,'资料字段格式错误');
  if (lyc_key==='birthday' && lyc_value && (!/^\d{4}-\d{2}-\d{2}$/.test(lyc_value) || !Number.isFinite(Date.parse(lyc_value)) || new Date(lyc_value).toISOString().slice(0,10)!==lyc_value || Date.parse(lyc_value)>Date.now())) throw lyc_err(400,'生日无效');
  if (lyc_key==='avatar' && lyc_value && !/^img\/[\w./-]+$|^data:image\/(?:png|jpeg|gif|webp|avif);base64,[a-z0-9+/=]+$/i.test(lyc_value)) throw lyc_err(400,'头像格式无效');
  lyc_profile[lyc_key]=lyc_value.trim();
 }
}
const lyc_lists=['lyc_saved_products','lyc_viewed_products','lyc_saved_looks','lyc_brand_subscriptions','lyc_claimed_coupons','liang_cart_list'];
async function lyc_setValues(lyc_state,lyc_changes,lyc_conn) {
 for (const [lyc_key,lyc_value] of Object.entries(lyc_changes)) {
  if (lyc_lists.includes(lyc_key)) {
   if (!Array.isArray(lyc_value) || lyc_value.length>500) throw lyc_err(400,'列表格式错误');
   if (lyc_key==='liang_cart_list') {
    const lyc_counts=new Map(),lyc_specs=new Set(),lyc_cart=[];
    for (const lyc_item of lyc_value) {
     if (!lyc_item || typeof lyc_item.spec!=='string') throw lyc_err(400,'购物车规格无效');
     const lyc_id=lyc_integer(lyc_item.id,1,4294967295),lyc_count=lyc_integer(lyc_item.count,1,99);
     const [[lyc_row]]=await lyc_conn.execute('SELECT id,name,brand,price,stock,detail FROM liang_shop_product WHERE id=?',[lyc_id]);
     const lyc_key=JSON.stringify([lyc_id,lyc_item.spec]);
     const lyc_total=(lyc_counts.get(lyc_id)||0)+lyc_count;
     if (!lyc_row || lyc_specs.has(lyc_key) || lyc_total>Math.min(99,lyc_row.stock) || (lyc_row.detail.specs?.length && !lyc_row.detail.specs.includes(lyc_item.spec))) throw lyc_err(409,'库存或规格已变化，请刷新购物车');
     lyc_counts.set(lyc_id,lyc_total); lyc_specs.add(lyc_key);
     lyc_cart.push({...lyc_productSnapshot(lyc_row,{count:lyc_count,spec:lyc_item.spec}),stock:lyc_row.stock,marketPrice:lyc_row.detail.marketPrice});
    }
    lyc_state[lyc_key]=lyc_cart;
    continue;
   } else if (!lyc_value.every(lyc_item=>typeof lyc_item==='string'||Number.isSafeInteger(lyc_item))) throw lyc_err(400,'列表内容无效');
  } else if (lyc_key==='lyc_preferences') {
   if (!lyc_value || Array.isArray(lyc_value) || typeof lyc_value!=='object') throw lyc_err(400,'设置无效');
  } else if (!['lyc_sign_day','lyc_notice_read'].includes(lyc_key) || typeof lyc_value!=='string') throw lyc_err(400,'未知会员数据');
  lyc_state[lyc_key]=lyc_value;
 }
}
async function lyc_checkout(lyc_data,lyc_conn,lyc_selected) {
 const lyc_cart=lyc_data.state.liang_cart_list || [];
 if (!Array.isArray(lyc_selected) || !lyc_selected.length) throw lyc_err(400,'请选择结算商品');
 const lyc_keys=new Set(lyc_selected.map(lyc_item=>JSON.stringify([lyc_item.id,lyc_item.spec])));
 const lyc_items=[], lyc_keep=[];
 let lyc_cents=0;
 for (const lyc_item of lyc_cart) {
  if (!lyc_keys.has(JSON.stringify([lyc_item.id,lyc_item.spec]))) {lyc_keep.push(lyc_item);continue;}
  const [[lyc_row]]=await lyc_conn.execute('SELECT id,name,brand,price,stock,detail FROM liang_shop_product WHERE id=? FOR UPDATE',[lyc_item.id]);
  if (!lyc_row || lyc_row.stock<lyc_item.count || (lyc_row.detail.specs?.length && !lyc_row.detail.specs.includes(lyc_item.spec))) throw lyc_err(409,'商品库存或规格已变化，请刷新购物车');
  if(Number(lyc_item.price)!==Number(lyc_row.price)) throw lyc_err(409,'商品售价已变化，请刷新后确认');
  const lyc_product=lyc_productSnapshot(lyc_row,lyc_item);
  lyc_items.push(lyc_product); lyc_cents+=Math.round(lyc_product.price*100)*lyc_item.count;
  await lyc_conn.execute('UPDATE liang_shop_product SET stock=stock-?,sales=sales+? WHERE id=?',[lyc_item.count,lyc_item.count,lyc_item.id]);
 }
 if (lyc_items.length!==lyc_keys.size) throw lyc_err(409,'购物车已变化，请刷新');
 lyc_data.state.liang_cart_list=lyc_keep;
 (lyc_data.state.liang_orders ||= []).unshift({id:lyc_crypto.randomUUID(),createdAt:new Date().toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}),status:'待收货',items:lyc_items,total:lyc_cents/100});
}
function lyc_productSnapshot(lyc_row,lyc_item) {
 return {id:lyc_row.id,name:lyc_row.name,brand:lyc_row.brand,img:lyc_row.detail.img,price:Number(lyc_row.price),spec:lyc_item.spec,count:lyc_item.count};
}
function lyc_memberRoutes(lyc_api) {
 lyc_api('get','member',async lyc_req=>{
  const lyc_user=await lyc_identity(lyc_req);
  if (!lyc_user) return {user:null,assets:{coins:0,balance:0,brandCards:0},...lyc_emptyMember()};
  const [lyc_data]=await lyc_rows(lyc_memberSelect,[lyc_user.id]);
  return {user:lyc_user,assets:{coins:lyc_data?.profile.coins||0,balance:lyc_data?.profile.balance||0,brandCards:0},...(lyc_data||lyc_emptyMember())};
 });
 for(const lyc_action of ['state','profile','checkout']) lyc_api('post','member/'+lyc_action,async lyc_req=>{
  const lyc_user=await lyc_member(lyc_req),lyc_body=lyc_req.body;
  return lyc_changeMember(lyc_user.id,async (lyc_data,lyc_conn)=>{
   if (lyc_body.userId!==lyc_user.id || lyc_body.revision!==lyc_data.revision) throw lyc_err(409,'账号数据已经更新，请刷新后重试');
   if (lyc_action==='checkout') await lyc_checkout(lyc_data,lyc_conn,lyc_body.items);
   else if (lyc_action==='profile') lyc_editProfile(lyc_data.profile,lyc_body.profile||{});
   else await lyc_setValues(lyc_data.state,lyc_body.changes||{},lyc_conn);
  });
 });
 lyc_api('get','admin/users',async lyc_req=>{
  const lyc_size=lyc_integer(lyc_req.query.size||10,1,100),lyc_q=String(lyc_req.query.q||'');
  const lyc_from=" FROM liang_shop_user u LEFT JOIN lyc_member_state m ON m.lyc_user_id=u.id WHERE LOCATE(?,u.phone) OR LOCATE(?,m.lyc_profile->>'$.nickname')";
  const [{total:lyc_total}]=await lyc_rows('SELECT COUNT(*) total'+lyc_from,[lyc_q,lyc_q]);
  const lyc_page=Math.min(lyc_integer(lyc_req.query.page||1,1,1000000),Math.max(1,Math.ceil(lyc_total/lyc_size)));
  const lyc_list=await lyc_rows("SELECT u.id,u.phone,IF(u.phone='root','admin','user') role,m.lyc_profile->>'$.nickname' nickname,m.lyc_profile->>'$.address' address,COALESCE(m.lyc_profile->>'$.coins',0) coins,COALESCE(m.lyc_profile->>'$.balance',0) balance"+lyc_from+' ORDER BY u.id LIMIT ? OFFSET ?',[lyc_q,lyc_q,lyc_size,(lyc_page-1)*lyc_size]);
  return {list:lyc_list,total:lyc_total,page:lyc_page,size:lyc_size};
 });
 lyc_api('put','admin/users/:id',async lyc_req=>{
  const lyc_id=lyc_integer(lyc_req.params.id,1,4294967295);
  await lyc_changeMember(lyc_id,async (lyc_data,lyc_conn,lyc_account)=>{
   const {phone:lyc_phone,nickname:lyc_nickname,address:lyc_address}=lyc_req.body;
   if (lyc_phone!==lyc_account.phone) {
    if (lyc_account.phone==='root'||!/^1[3-9]\d{9}$/.test(lyc_phone)) throw lyc_err(400,'账号格式错误，root 为保留账号');
    await lyc_conn.execute('UPDATE liang_shop_user SET phone=? WHERE id=?',[lyc_phone,lyc_id]);
   }
   if (Object.hasOwn(lyc_req.body,'coins')) lyc_data.profile.coins=lyc_integer(lyc_req.body.coins,0,99999999);
   if (Object.hasOwn(lyc_req.body,'balance')) lyc_data.profile.balance=Number(lyc_req.body.balance)===0?0:lyc_amount(lyc_req.body.balance,'模拟余额');
   lyc_editProfile(lyc_data.profile,{nickname:lyc_nickname,address:lyc_address});
  }); return {id:lyc_id};
 });
 lyc_api('get','shop/seckill',async ()=>{
  const lyc_items=await lyc_rows("SELECT p.id,p.name,p.brand,p.price,p.detail->>'$.img' img,p.detail->>'$.marketPrice' originalPrice,f.lyc_total total,f.lyc_sold sold FROM lyc_flash_item f JOIN liang_shop_product p ON p.id=f.lyc_product_id WHERE p.stock>0 ORDER BY p.id");
  const lyc_config=await lyc_readPage('seckill');
  return {hour:Number(lyc_config.values['seckill.hour']),minute:Number(lyc_config.values['seckill.minute']),data:lyc_items};
 });
 lyc_api('get','shop/channels',()=>require('./channels.json'));
 lyc_api('get','shop/banners',async ()=>{
  const lyc_products=await lyc_list('products');
  return require('../frontend/data/banners.json').data.flatMap(lyc_banner=>{
   const lyc_item=lyc_products.find(lyc_product=>lyc_product.id===lyc_banner.productId);
   return lyc_item?[{...lyc_banner,img:lyc_item.img,subtitle:lyc_item.name}]:[];
  });
 });
}
/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 会话：口令加盐派生，服务端仅保存随机令牌摘要。 */
/* lyc_0817 · 2026-12-10 17:42:00 · GPT-6（Codex） · 数据变更通知 —— 事务成功后更新版本号，页面按需重新读取 MySQL。 */
const lyc_versions={instance:lyc_crypto.randomUUID(),catalog:0,content:0,members:0,reviews:0};
function lyc_noteWrite(lyc_routeName){
 if (lyc_routeName.startsWith('member/comments')) ++lyc_versions.reviews;
 if (lyc_routeName==='member/checkout' || lyc_routeName.startsWith('admin/:entity')) ++lyc_versions.catalog;
 if (['auth/register','member/profile','admin/users/:id'].includes(lyc_routeName)) ++lyc_versions.members;
}
async function lyc_orderList(lyc_query){
 const lyc_size=lyc_integer(lyc_query.size||10,1,100),lyc_term=String(lyc_query.q||'');
 const lyc_from=` FROM lyc_member_state m JOIN liang_shop_user u ON u.id=m.lyc_user_id
 JOIN JSON_TABLE(m.lyc_values,'$.liang_orders[*]' COLUMNS (
 id VARCHAR(64) PATH '$.id', createdAt VARCHAR(48) PATH '$.createdAt', status VARCHAR(32) PATH '$.status',
 total DECIMAL(14,2) PATH '$.total', items JSON PATH '$.items')) o ON TRUE
 WHERE LOCATE(?,u.phone)>0 OR LOCATE(?,o.id)>0`;
 const [{total:lyc_total}]=await lyc_rows('SELECT COUNT(*) total'+lyc_from,[lyc_term,lyc_term]);
 const lyc_page=Math.min(lyc_integer(lyc_query.page||1,1,1000000),Math.max(1,Math.ceil(lyc_total/lyc_size)));
 const lyc_list=await lyc_rows('SELECT o.*,u.phone'+lyc_from+" ORDER BY STR_TO_DATE(o.createdAt,'%Y/%c/%e %k:%i:%s') DESC,o.id DESC LIMIT ? OFFSET ?",[lyc_term,lyc_term,lyc_size,(lyc_page-1)*lyc_size]);
 return {list:lyc_list,total:lyc_total,page:lyc_page,size:lyc_size};
}
function lyc_installShop(lyc_app){
 const lyc_wrap=lyc_fn=>(lyc_req,lyc_res,lyc_next)=>Promise.resolve().then(()=>lyc_fn(lyc_req,lyc_res,lyc_next)).catch(lyc_e=>lyc_next(({ER_DUP_ENTRY:lyc_err(409,'手机号或名称已存在'),ER_ROW_IS_REFERENCED_2:lyc_err(409,lyc_req.params.entity==='products'?'该商品已有评价，无法删除':'请先移走该分类下的商品'),ER_NO_REFERENCED_ROW_2:lyc_err(400,'关联记录不存在')})[lyc_e.code]||lyc_e));
 /* soft=true：实体名不在白名单时交给后续路由处理（如 /api/admin/content 由内容配置模块接管） */
 const lyc_api=(lyc_method,lyc_path,lyc_fn,lyc_soft)=>lyc_app[lyc_method]('/api/'+lyc_path,(lyc_req,lyc_res,lyc_next)=>{
  if(lyc_soft&&!Object.hasOwn(lyc_entities,lyc_req.params.entity||''))return lyc_next();
  if(lyc_req.params.entity==='comments' && lyc_method!=='get') return lyc_next(lyc_err(405,'后台仅可查看和分析评价'));
  return lyc_wrap(async(lyc_rq,lyc_rs)=>{const lyc_data=await lyc_fn(lyc_rq,lyc_rs);if(lyc_method!=='get') lyc_noteWrite(lyc_path);lyc_rs.set('Cache-Control','no-store').json({code:0,message:'成功',msg:'成功',data: lyc_data});})(lyc_req,lyc_res,lyc_next);
 });
 lyc_app.use(['/api/shop','/api/member','/api/ai','/api/auth/register','/api/auth/login'],lyc_wrap(async(lyc_req,lyc_res,lyc_next)=>{
  if ((await lyc_identity(lyc_req))?.role==='admin') throw lyc_err(403,'当前是管理员会话，请在商家工作台操作');
  lyc_next();
 }));
 lyc_app.use('/api/admin',lyc_wrap(async(lyc_req,lyc_res,lyc_next)=>{await lyc_requireAdmin(lyc_req);lyc_next();}));
 /* lyc_0817 · 2026-12-10 17:46:51 · GPT-6（Codex） · 评论权限 —— 发表时绑定会话账号，删除语句同时核验作者。 */
 lyc_api('get','shop/comments',async lyc_req=>lyc_list('comments',lyc_req.query,Boolean(lyc_req.query.page),(await lyc_identity(lyc_req))?.id ?? null));
 lyc_api('post','member/comments',async lyc_req=>{
  const lyc_user=await lyc_member(lyc_req);
  const {productId,stars,content}=lyc_req.body||{};
  const [lyc_profile]=await lyc_rows("SELECT lyc_profile->>'$.nickname' nickname FROM lyc_member_state WHERE lyc_user_id=?",[lyc_user.id]);
  const lyc_name=lyc_profile?.nickname || lyc_user.phone.slice(0,3)+'****'+lyc_user.phone.slice(-4);
  const lyc_insert=await lyc_rows('INSERT INTO liang_shop_comment(productId,lyc_author_id,user,stars,content,time) VALUES (?,?,?,?,?,CURRENT_DATE)',
   [lyc_integer(productId,1,4294967295),lyc_user.id,lyc_name,lyc_integer(stars,1,5),lyc_text(content,2000)]);
  return {id:lyc_insert.insertId};
 });
 lyc_api('delete','member/comments/:id',async lyc_req=>{
  const lyc_user=await lyc_member(lyc_req);
  const lyc_result=await lyc_rows('DELETE FROM liang_shop_comment WHERE id=? AND lyc_author_id=?',[lyc_integer(lyc_req.params.id,1,4294967295),lyc_user.id]);
  if (!lyc_result.affectedRows) throw lyc_err(403,'只能删除本人发表的评价');
  return null;
 });
 lyc_api('get','admin/comment-stats',async()=>{
  const [lyc_stats]=await lyc_rows('SELECT COUNT(*) total, ROUND(AVG(stars),2) average, COUNT(CASE WHEN stars>=4 THEN 1 END) favorable FROM liang_shop_comment');
  return lyc_stats;
 });
 lyc_api('post','admin/comments/:id/analysis',async(lyc_req,lyc_res)=>{
  const [lyc_comment]=await lyc_rows('SELECT content FROM liang_shop_comment WHERE id=?',[lyc_integer(lyc_req.params.id,1,4294967295)]);
  if (!lyc_comment) throw lyc_err(404,'评价不存在');
  return lyc_analyzeReview(lyc_comment.content,lyc_res,()=>{});
 });
 lyc_app.all(['/api/admin/comments','/api/admin/comments/:id'],(lyc_req,lyc_res,lyc_next)=>{
  if (['GET','HEAD'].includes(lyc_req.method)) return lyc_next();
  lyc_next(lyc_err(405,'后台仅可查看和分析评价'));
 });
 lyc_api('get','admin/versions',()=>lyc_versions);
 lyc_api('get','admin/orders',lyc_req=>lyc_orderList(lyc_req.query));
 lyc_api('get','shop/versions',async lyc_req=>{
  const {instance,catalog,content,reviews}=lyc_versions;
  const lyc_user=await lyc_identity(lyc_req);
  const [lyc_member]=lyc_user?await lyc_rows('SELECT lyc_revision revision FROM lyc_member_state WHERE lyc_user_id=?',[lyc_user.id]):[];
  return {instance,catalog,content,reviews,revision:lyc_member?.revision||0};
 });
 lyc_api('get','shop/search',lyc_req=>lyc_list('products',lyc_req.query,true));
 lyc_api('get','shop/products/:id',lyc_req=>lyc_byId(lyc_req.params.id));
 lyc_memberRoutes(lyc_api);
 lyc_api('get','shop/:entity',lyc_req=>lyc_list(lyc_req.params.entity,lyc_req.query,Boolean(lyc_req.query.page)));
 lyc_api('get','admin/product-options',async ()=>lyc_rows("SELECT id,name,detail->>'$.img' img FROM liang_shop_product ORDER BY id"));
 lyc_api('get','admin/stats',()=>lyc_stats());
 lyc_api('get','admin/:entity',lyc_req=>lyc_list(lyc_req.params.entity,lyc_req.query,true),true);
 lyc_api('post','admin/:entity',lyc_req=>lyc_save(lyc_req.params.entity,null,lyc_req.body),true);
 lyc_api('put','admin/:entity/:id',lyc_req=>lyc_save(lyc_req.params.entity,lyc_integer(lyc_req.params.id,1,4294967295),lyc_req.body),true);
 lyc_api('delete','admin/:entity/:id',async lyc_req=>{const lyc_r=await lyc_rows('DELETE FROM '+lyc_entity(lyc_req.params.entity).table+' WHERE '+(lyc_entity(lyc_req.params.entity).pk||'id')+'=?',[lyc_integer(lyc_req.params.id,1,4294967295)]);if(!lyc_r.affectedRows)throw lyc_err(404,'记录不存在');return null;},true);
 for(const lyc_mode of ['login','register','merchant-login'])lyc_api('post','auth/'+lyc_mode,async(lyc_req,lyc_res)=>{
  const {phone: lyc_phone,password: lyc_password}=lyc_req.body||{};
  /* lyc_0817 · 2026-12-10 13:40:00 · DeepSeek-V4.1-Flash · 账号规则 —— 普通用户用 11 位手机号；root 为唯一管理员账号，只走登录、不开放注册。 */
  const lyc_valid=typeof lyc_phone==='string'&&(lyc_phone==='root'||/^1[3-9]\d{9}$/.test(lyc_phone));
  if(!lyc_valid||typeof lyc_password!=='string'||lyc_password.length<6||lyc_password.length>64)throw lyc_err(400,'请输入有效账号及6至64位密码');
  if(lyc_mode==='login' && lyc_phone==='root') throw lyc_err(403,'管理员请使用商家登录入口');
  let lyc_user;
  if(lyc_mode==='register'){if(lyc_phone==='root')throw lyc_err(403,'root 为系统管理员保留账号，不可注册');const lyc_salt=lyc_crypto.randomBytes(16).toString('hex'),lyc_hash=(await lyc_scrypt(lyc_password,lyc_salt,64)).toString('hex');const lyc_r=await lyc_rows('INSERT INTO liang_shop_user(phone,salt,password_hash) VALUES (?,?,?)',[lyc_phone,lyc_salt,lyc_hash]);lyc_user={id:lyc_r.insertId,phone: lyc_phone,role:'user'};}
  else {const [lyc_u]=await lyc_rows('SELECT * FROM liang_shop_user WHERE phone=?',[lyc_phone]);const lyc_hash=await lyc_scrypt(lyc_password,lyc_u?.salt||'unregistered',64);if(!lyc_u||!lyc_crypto.timingSafeEqual(lyc_hash,Buffer.from(lyc_u.password_hash,'hex')))throw lyc_err(401,'账号或密码不正确');lyc_user={id:lyc_u.id,phone: lyc_phone,role:lyc_phone==='root'?'admin':'user'};}
  if(lyc_mode==='merchant-login' && lyc_user.role!=='admin') throw lyc_err(403,'该账号没有商家后台权限');
  const lyc_token=lyc_crypto.randomBytes(32).toString('hex');await lyc_rows('INSERT INTO liang_shop_session VALUES (?,?,DATE_ADD(NOW(),INTERVAL 7 DAY))',[lyc_digest(lyc_token),lyc_user.id]);lyc_res.cookie('liang_session',lyc_token,{httpOnly:true,sameSite:'strict',secure:lyc_req.secure,maxAge:604800000});return {token: lyc_token,user: lyc_user};
 });
 lyc_api('get','auth/me',async lyc_req=>{const lyc_u=await lyc_identity(lyc_req);if(!lyc_u)throw lyc_err(401,'请先登录');return lyc_u;});
 lyc_api('post','auth/logout',async(lyc_req,lyc_res)=>{await lyc_rows('DELETE FROM liang_shop_session WHERE digest=?',[lyc_digest(lyc_tokenOf(lyc_req))]);lyc_res.clearCookie('liang_session',{path:'/'});return null;});
}

const lyc_PAGE_NAMES = {
  global: '全局通用',
  index: '首页', category: '分类页', seckill: '限时秒杀', detail: '商品详情',
  coupons:'领券中心',channel:'商品频道',favorites:'收藏与穿搭',orders:'订单中心',cart: '购物车', profile: '个人中心', settings: '个人设置', login: '登录页',
  register: '注册页', messages: '消息', admin: '后台管理', frontend: '评价分析与 AI 导购'
};
const lyc_KIND_LABEL = {text:'文本', src:'图片', href:'链接', placeholder:'输入提示'};

function lyc_pageList() {
  return Object.keys(lyc_DEFAULTS).filter(lyc_p => lyc_p !== 'global').map(lyc_page => ({
    page: lyc_page, name: lyc_PAGE_NAMES[lyc_page] || lyc_page, count: Object.keys(lyc_DEFAULTS[lyc_page]).length
  }));
}

function lyc_fieldsOf(lyc_page) {
  if (!Object.hasOwn(lyc_DEFAULTS, lyc_page)) throw lyc_err(404, '页面不存在');
  const lyc_list = [];
  const lyc_push = (lyc_scope, lyc_data) => {
    for (const [lyc_key, lyc_meta] of Object.entries(lyc_data)) {
      lyc_list.push({key: lyc_key, scope: lyc_scope, scopeName: lyc_PAGE_NAMES[lyc_scope] || lyc_scope, label: lyc_meta.label, kind: lyc_meta.kind,
        kindName: lyc_KIND_LABEL[lyc_meta.kind] || lyc_meta.kind, hint: lyc_meta.hint || '', default: lyc_meta.value});
    }
  };
  lyc_push('global', lyc_DEFAULTS.global);
  if (lyc_page !== 'global') lyc_push(lyc_page, lyc_DEFAULTS[lyc_page]);
  return lyc_list;
}

async function lyc_overrides(lyc_page) {
  const lyc_scopes = lyc_page === 'global' ? ['global'] : ['global', lyc_page];
  const lyc_result = {};
  for (const lyc_scope of lyc_scopes) {
    const lyc_list = await lyc_rows('SELECT cfg_key,cfg_value FROM liang_shop_content WHERE cfg_key LIKE ?', [lyc_scope + '.%']);
    for (const lyc_row of lyc_list) lyc_result[lyc_row.cfg_key] = lyc_row.cfg_value;
  }
  return lyc_result;
}

/* 默认值 + 数据库覆盖值，前台只取 values，后台同时拿到字段说明 */
async function lyc_readPage(lyc_page) {
  const lyc_fields = lyc_fieldsOf(lyc_page);
  const lyc_saved = await lyc_overrides(lyc_page);
  const lyc_values = {};
  for (const lyc_field of lyc_fields) lyc_values[lyc_field.key] = Object.hasOwn(lyc_saved, lyc_field.key) ? lyc_saved[lyc_field.key] : lyc_field.default;
  return {page: lyc_page, name: lyc_PAGE_NAMES[lyc_page] || lyc_page, fields: lyc_fields, values: lyc_values};
}

const lyc_SAFE_TEXT = 1000;
function lyc_checkValue(lyc_field, lyc_raw) {
  if (lyc_field.key==='cart.freeShipping') return String(lyc_integer(lyc_raw,0,100000));
  if (lyc_field.key==='seckill.hour') return String(lyc_integer(lyc_raw,0,23));
  if (lyc_field.key==='seckill.minute') return String(lyc_integer(lyc_raw,0,59));
  if (typeof lyc_raw !== 'string') throw lyc_err(400, '「' + lyc_field.label + '」必须是文本');
  const lyc_value = lyc_raw.replace(/\r\n/g, '\n');
  if (lyc_value.length > lyc_SAFE_TEXT) throw lyc_err(400, '「' + lyc_field.label + '」超过 ' + lyc_SAFE_TEXT + ' 字');
  if (lyc_field.kind === 'src') {
    const lyc_file = lyc_value.trim();
    if (!/^img\/(?:[\w-]+\/)*[\w.-]+\.(webp|png|jpe?g|avif|ico)$/i.test(lyc_file)) throw lyc_err(400, '「' + lyc_field.label + '」必须是 img/ 下的本地图片');
    if (!lyc_fs.statSync(lyc_path.join(__dirname, '..', 'frontend', lyc_file), {throwIfNoEntry: false})?.isFile()) throw lyc_err(400, '图片不存在：' + lyc_file);
    return lyc_file;
  }
  if (lyc_field.kind === 'href') {
    const lyc_href = lyc_value.trim();
    if (!lyc_href) throw lyc_err(400, '「' + lyc_field.label + '」链接不能为空');
    if (/^(javascript:|data:|https?:)/i.test(lyc_href)) throw lyc_err(400, '「' + lyc_field.label + '」只支持站内相对链接');
    if (!/^[\w./?=&%#:@-]+$/.test(lyc_href)) throw lyc_err(400, '「' + lyc_field.label + '」链接含非法字符');
    return lyc_href;
  }
  const lyc_text = lyc_value.trim();
  if (!lyc_text) throw lyc_err(400, '「' + lyc_field.label + '」不能为空');
  return lyc_text;
}

async function lyc_savePage(lyc_page, lyc_payload) {
  const lyc_fields = lyc_fieldsOf(lyc_page);
  const lyc_map = new Map(lyc_fields.map(lyc_f => [lyc_f.key, lyc_f]));
  const lyc_input = lyc_payload && typeof lyc_payload === 'object' ? lyc_payload.values : null;
  if (!lyc_input || typeof lyc_input !== 'object') throw lyc_err(400, '缺少要保存的内容');
  const lyc_updates = [];
  for (const [lyc_key, lyc_raw] of Object.entries(lyc_input)) {
    const lyc_field = lyc_map.get(lyc_key);
    if (!lyc_field) throw lyc_err(400, '未知配置项：' + lyc_key);
    lyc_updates.push([lyc_key, lyc_checkValue(lyc_field, lyc_raw)]);
  }
  if (!lyc_updates.length) throw lyc_err(400, '没有需要保存的内容');
  await lyc_rows('INSERT INTO liang_shop_content(cfg_key,cfg_value) VALUES ? ON DUPLICATE KEY UPDATE cfg_value=VALUES(cfg_value), updated_at=NOW()', [lyc_updates]);
  return {saved: lyc_updates.length};
}

async function lyc_resetPage(lyc_page) {
  const lyc_scopes = lyc_page === 'global' ? ['global'] : ['global', lyc_page];
  let lyc_removed = 0;
  for (const lyc_scope of lyc_scopes) {
    const lyc_r = await lyc_rows('DELETE FROM liang_shop_content WHERE cfg_key LIKE ?', [lyc_scope + '.%']);
    lyc_removed += lyc_r.affectedRows;
  }
  return {removed: lyc_removed};
}

async function lyc_ensureTable() {
  await lyc_pool.query(`CREATE TABLE IF NOT EXISTS liang_shop_content (
    cfg_key VARCHAR(160) PRIMARY KEY, cfg_value VARCHAR(1000) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
}

function lyc_installContent(lyc_app) {
  lyc_ensureTable().catch(lyc_e => console.error('内容配置表初始化失败', lyc_e.code || lyc_e.message));
  const lyc_wrap = lyc_fn => (lyc_req, lyc_res, lyc_next) => Promise.resolve().then(() => lyc_fn(lyc_req, lyc_res)).then(lyc_data => {
    if (['PUT','DELETE'].includes(lyc_req.method)) ++lyc_versions.content;
    lyc_res.set('Cache-Control', 'no-store').json({code: 0, message: '成功', msg: '成功', data: lyc_data});
  }).catch(lyc_next);

  /* 前台：只读当前页面需要用到的值 */
  lyc_app.get('/api/shop/content/:page', lyc_wrap(lyc_req => {
    const lyc_page = String(lyc_req.params.page || '');
    if (!/^[a-z]{2,16}$/.test(lyc_page)) throw lyc_err(400, '页面标识无效');
    return lyc_readPage(lyc_page).then(({page: lyc_key, values: lyc_values}) => ({page: lyc_key, values: lyc_values}));
  }));

  /* 后台：页面清单、单页字段与当前值、保存、恢复默认 */
  lyc_app.get('/api/admin/content', lyc_wrap(async () => {
    const lyc_saved = await lyc_rows('SELECT COUNT(*) total FROM liang_shop_content');
    return {pages: lyc_pageList(), saved: Number(lyc_saved[0].total)};
  }));
  lyc_app.get('/api/admin/content/:page', lyc_wrap(lyc_req => lyc_readPage(String(lyc_req.params.page || ''))));
  lyc_app.put('/api/admin/content/:page', lyc_wrap(lyc_req => lyc_savePage(String(lyc_req.params.page || ''), lyc_req.body)));
  lyc_app.delete('/api/admin/content/:page', lyc_wrap(lyc_req => lyc_resetPage(String(lyc_req.params.page || ''))));
}

let lyc_budgetDay='', lyc_analysesToday=0, lyc_activeAnalyses=0;
async function lyc_analyzeReview(lyc_content,lyc_res,lyc_trace){
  const lyc_controller=new AbortController();
  lyc_res.on('close',()=>{if(!lyc_res.writableEnded) lyc_controller.abort();});
  const lyc_today=new Date().toISOString().slice(0,10);
  if(lyc_today!==lyc_budgetDay){lyc_budgetDay=lyc_today;lyc_analysesToday=0;}
  if(lyc_activeAnalyses>=3) throw lyc_fail(429,'当前分析人数较多，请稍后再试');
  if(lyc_analysesToday>=Number(process.env.AI_DAILY_LIMIT || 100)) throw lyc_fail(429,'演示服务今日分析额度已用完');
  ++lyc_analysesToday;
  ++lyc_activeAnalyses;
  try{return await lyc_analyze(lyc_content.trim(),lyc_controller.signal,lyc_trace);}finally{--lyc_activeAnalyses;}
}

function lyc_installAi(lyc_app){
lyc_app.use('/api/ai',(lyc_req,lyc_res,lyc_next)=>{
 lyc_identity(lyc_req).then(lyc_user=>{
  if (lyc_user) {lyc_req.owner='member-'+lyc_user.id;return lyc_next();}
  const lyc_owner=lyc_req.get('X-Session-Owner') || '';
  if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(lyc_owner)) return lyc_next(lyc_fail(400,'缺少有效的浏览器会话标识'));
  lyc_req.owner=lyc_owner;
  lyc_next();
 }).catch(lyc_next);
});
const lyc_router=lyc_express.Router();
lyc_app.use('/api/ai',lyc_router);
lyc_router.get('/sessions',lyc_route(async(lyc_req,lyc_res)=>{
  const [lyc_rows]=await lyc_pool.execute('SELECT id,title FROM lyc_session WHERE owner=? ORDER BY id DESC',[lyc_req.owner]);
  lyc_ok(lyc_res,lyc_rows);
}));
lyc_router.get('/sessions/:id',lyc_route(async(lyc_req,lyc_res)=>{
  const [lyc_rows]=await lyc_pool.execute('SELECT a.id,a.product_id,a.content,a.result,a.model FROM lyc_analysis a JOIN lyc_session s ON s.id=a.session_id WHERE s.id=? AND s.owner=? ORDER BY a.id',[lyc_req.params.id,lyc_req.owner]);
  if(!lyc_rows.length) throw lyc_fail(404,'记录不存在');
  lyc_ok(lyc_res,lyc_rows);
}));
lyc_router.patch('/sessions/:id',lyc_route(async(lyc_req,lyc_res)=>{
  const lyc_title=typeof lyc_req.body?.title==='string' && lyc_req.body.title.trim();
  if(!lyc_title || lyc_title.length>60) throw lyc_fail(400,'名称需为 1 至 60 字');
  const [lyc_r]=await lyc_pool.execute('UPDATE lyc_session SET title=? WHERE id=? AND owner=?',[lyc_title,lyc_req.params.id,lyc_req.owner]);
  if(!lyc_r.affectedRows) throw lyc_fail(404,'记录不存在');
  lyc_ok(lyc_res,null);
}));
lyc_router.delete('/sessions/:id',lyc_route(async(lyc_req,lyc_res)=>{
  const [lyc_r]=await lyc_pool.execute('DELETE FROM lyc_session WHERE id=? AND owner=?',[lyc_req.params.id,lyc_req.owner]);
  if(!lyc_r.affectedRows) throw lyc_fail(404,'记录不存在');
  lyc_ok(lyc_res,null);
}));
/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 分析事务 —— 校验输入，真实调用模型，并原子保存原文与结果。 */
lyc_router.post('/chat',lyc_route(async(lyc_req,lyc_res)=>{
  const {productId: lyc_productId,content: lyc_content,sessionId: lyc_sessionId}=lyc_req.body || {};
  if((!Number.isSafeInteger(lyc_productId) || lyc_productId < 1)) throw lyc_fail(400,'请选择有效商品');
  if(typeof lyc_content!=='string' || !lyc_content.trim() || lyc_content.length>2000) throw lyc_fail(400,'评价需为 1 至 2000 字');
  if(!/[\p{L}\p{Extended_Pictographic}]/u.test(lyc_content)) throw lyc_fail(400,'请写一点商品使用感受，例如“穿起来有点紧”。');
  if(lyc_sessionId!=null && (!Number.isSafeInteger(lyc_sessionId) || lyc_sessionId<1)) throw lyc_fail(400,'会话编号无效');
  if(lyc_sessionId){
    const [lyc_rows]=await lyc_pool.execute('SELECT id FROM lyc_session WHERE id=? AND owner=?',[lyc_sessionId,lyc_req.owner]);
    if(!lyc_rows.length) throw lyc_fail(404,'会话已删除');
  }
  const lyc_traces=[];
  const lyc_trace=(lyc_label,lyc_data)=>{console.log(lyc_label,JSON.stringify(lyc_data));lyc_traces.push({label: lyc_label,data: lyc_data});};
  const lyc_output=await lyc_analyzeReview(lyc_content,lyc_res,lyc_trace);
  const lyc_db=await lyc_pool.getConnection();
  try {
    await lyc_db.beginTransaction();
    let lyc_id=lyc_sessionId;
    if(lyc_id){
      const [lyc_rows]=await lyc_db.execute('SELECT id FROM lyc_session WHERE id=? AND owner=? FOR UPDATE',[lyc_id,lyc_req.owner]);
      if(!lyc_rows.length) throw lyc_fail(404,'会话已删除');
    }else{
      const [lyc_r]=await lyc_db.execute('INSERT INTO lyc_session(owner,title) VALUES (?,?)',[lyc_req.owner,Array.from(lyc_content.trim()).slice(0,24).join('')]);
      lyc_id=lyc_r.insertId;
    }
    await lyc_db.execute('INSERT INTO lyc_analysis(session_id,product_id,content,result,model) VALUES (?,?,?,?,?)',[lyc_id,lyc_productId,lyc_content.trim(),JSON.stringify(lyc_output.result),lyc_output.model]);
    await lyc_db.commit();
    lyc_ok(lyc_res,{sessionId:lyc_id,...lyc_output,traces: lyc_traces});
  } catch(lyc_e){await lyc_db.rollback();throw lyc_e;}finally{lyc_db.release();}
}));
/* lyc_0817 · 2026-11-30 18:00:00 · Claude Opus 5.5 · AI 导购路由 —— 提供商品问答历史查询、清空与 SSE 流式思考回答。 */
let lyc_activeChats=0;
function lyc_sanitizeProductSnapshot(lyc_raw){
  if(!lyc_raw || typeof lyc_raw!=='object') return null;
  const lyc_clip=(lyc_v,lyc_max=200)=>typeof lyc_v==='string'?lyc_v.trim().slice(0,lyc_max):'';
  const lyc_name=lyc_clip(lyc_raw.name,200);
  if(!lyc_name) return null;
  const lyc_priceNum=Number(lyc_raw.price);
  const lyc_specs=Array.isArray(lyc_raw.specs)?lyc_raw.specs.map(lyc_s=>lyc_clip(String(lyc_s),40)).filter(Boolean).slice(0,12):[];
  return {
    name: lyc_name,
    price:Number.isFinite(lyc_priceNum)?lyc_priceNum:0,
    desc:lyc_clip(lyc_raw.desc,200),
    category:lyc_clip(lyc_raw.category,60) || '精选好物',
    specs: lyc_specs
  };
}
lyc_router.get('/ask',lyc_route(async(lyc_req,lyc_res)=>{
  const lyc_productId=Number(lyc_req.query.productId);
  if(!Number.isSafeInteger(lyc_productId) || lyc_productId<1) throw lyc_fail(400,'请选择有效商品');
  const [lyc_rows]=await lyc_pool.execute(
    'SELECT id,role,content,reasoning,model FROM (SELECT id,role,content,reasoning,model FROM lyc_chat_message WHERE owner=? AND product_id=? ORDER BY id DESC LIMIT 50) t ORDER BY id ASC',
    [lyc_req.owner,lyc_productId]
  );
  lyc_ok(lyc_res,lyc_rows);
}));
lyc_router.delete('/ask',lyc_route(async(lyc_req,lyc_res)=>{
  const lyc_productId=Number(lyc_req.query.productId);
  if(!Number.isSafeInteger(lyc_productId) || lyc_productId<1) throw lyc_fail(400,'请选择有效商品');
  await lyc_pool.execute('DELETE FROM lyc_chat_message WHERE owner=? AND product_id=?',[lyc_req.owner,lyc_productId]);
  lyc_ok(lyc_res,null);
}));
lyc_router.post('/ask',lyc_route(async(lyc_req,lyc_res)=>{
  const {productId: lyc_productId,question: lyc_question,product:lyc_rawSnapshot}=lyc_req.body || {};
  if(!Number.isSafeInteger(lyc_productId) || lyc_productId<1) throw lyc_fail(400,'请选择有效商品');
  if(typeof lyc_question!=='string' || !lyc_question.trim() || lyc_question.trim().length>500) throw lyc_fail(400,'问题需为 1 至 500 字');
  const lyc_q=lyc_question.trim();
  const lyc_product=await lyc_byId(lyc_productId);
  const lyc_reviews=await lyc_list('comments',{productId: lyc_productId});
  const lyc_today=new Date().toISOString().slice(0,10);
  if(lyc_today!==lyc_budgetDay){lyc_budgetDay=lyc_today;lyc_analysesToday=0;}
  if(lyc_activeChats>=3) throw lyc_fail(429,'当前咨询人数较多，请稍后再试');
  if(lyc_analysesToday>=Number(process.env.AI_DAILY_LIMIT || 100)) throw lyc_fail(429,'演示服务今日额度已用完');
  const [lyc_historyRows]=await lyc_pool.execute(
    'SELECT role,content FROM (SELECT id,role,content FROM lyc_chat_message WHERE owner=? AND product_id=? ORDER BY id DESC LIMIT 10) t ORDER BY id ASC',
    [lyc_req.owner,lyc_productId]
  );
  const lyc_messages=[
    {role:'system',content:lyc_buildSystem(lyc_product,lyc_reviews)},
    ...lyc_historyRows.map(lyc_r=>({role:lyc_r.role,content:lyc_r.content})),
    {role:'user',content:lyc_q}
  ];
  ++lyc_analysesToday;
  ++lyc_activeChats;
  const lyc_controller=new AbortController();
  lyc_res.on('close',()=>{if(!lyc_res.writableEnded) lyc_controller.abort();});
  lyc_res.setHeader('Content-Type','text/event-stream; charset=utf-8');
  lyc_res.setHeader('Cache-Control','no-cache');
  lyc_res.setHeader('X-Accel-Buffering','no');
  lyc_res.flushHeaders();
  const lyc_send=(lyc_event,lyc_obj)=>{
    if(!lyc_res.writableEnded && !lyc_res.destroyed){
      lyc_res.write('event: '+lyc_event+'\ndata: '+JSON.stringify(lyc_obj)+'\n\n');
    }
  };
  try {
    const lyc_out=await lyc_streamAnswer({
      messages: lyc_messages,
      signal:lyc_controller.signal,
      onReasoning:lyc_text=>lyc_send('reasoning',{text: lyc_text}),
      onAnswer:lyc_text=>lyc_send('answer',{text: lyc_text})
    });
    lyc_controller.signal.throwIfAborted();
    if(!lyc_out.answer.trim()) throw Error('模型未返回有效回答');
    const lyc_db=await lyc_pool.getConnection();
    try{
      await lyc_db.beginTransaction();
      await lyc_db.execute(
        'INSERT INTO lyc_chat_message(owner,product_id,role,content,reasoning,model) VALUES (?,?,?,?,?,?)',
        [lyc_req.owner,lyc_productId,'user',lyc_q,null,null]
      );
      await lyc_db.execute(
        'INSERT INTO lyc_chat_message(owner,product_id,role,content,reasoning,model) VALUES (?,?,?,?,?,?)',
        [lyc_req.owner,lyc_productId,'assistant',lyc_out.answer,lyc_out.reasoning || null,lyc_out.model]
      );
      lyc_controller.signal.throwIfAborted();
      await lyc_db.commit();
    }catch(lyc_dbErr){
      await lyc_db.rollback();
      throw lyc_dbErr;
    }finally{
      lyc_db.release();
    }
    lyc_send('done',{model:lyc_out.model});
    if(!lyc_res.writableEnded) lyc_res.end();
  }catch(lyc_err){
    if(lyc_controller.signal.aborted){
      if(!lyc_res.writableEnded) lyc_res.end();
      return;
    }
    console.error('导购请求失败',lyc_err.name,lyc_err.message);
    const lyc_msg=lyc_err.name==='TimeoutError'?'AI 回复超时，请重试':'AI 服务暂时不可用';
    lyc_send('error',{msg: lyc_msg});
    if(!lyc_res.writableEnded) lyc_res.end();
  }finally{
    --lyc_activeChats;
  }
}));
}

/* lyc_0817 · 2026-12-10 14:20:00 · DeepSeek-V4.1-Flash · 统一安装 —— 按「商城业务 → 页面内容 → AI 导购」顺序挂载全部接口，顺序不可调换，内容配置接口依赖前面的管理员鉴权中间件。 */
function lyc_install(lyc_app){
  lyc_installShop(lyc_app);
  lyc_installContent(lyc_app);
  lyc_installAi(lyc_app);
}

/* lyc_0817 · 2026-12-10 14:20:00 · DeepSeek-V4.1-Flash · 后台页面守卫 —— 静态托管前拦截 admin.html，未登录跳登录页，非管理员返回 403。 */
/* lyc_0817 · 2026-12-10 17:20:05 · GPT-6（Codex） · 页面分流 —— 在发送 HTML 前核对会话，并避免缓存跨身份页面。 */
function lyc_pageGuard(lyc_area){
 return (lyc_req,lyc_res,lyc_next)=>{
  lyc_res.set('Cache-Control','private, no-store').vary('Cookie').vary('Authorization');
  lyc_identity(lyc_req).then(lyc_user=>{
   const lyc_admin=lyc_user?.role==='admin';
   if (lyc_area==='console' && !lyc_admin){
    if (!lyc_user) return lyc_res.redirect('/merchant/login');
    return lyc_res.status(403).type('html').send('<html lang="zh-CN"><meta charset="utf-8"><title>没有后台权限</title><p>当前账号没有后台权限。</p><a href="/merchant/login">使用管理员账号登录</a></html>');
   }
   if (lyc_area!=='console' && lyc_admin) return lyc_res.redirect('/merchant/');
   lyc_next();
  }).catch(lyc_next);
 };
}
module.exports={install:lyc_install,pageGuard:lyc_pageGuard,byId:lyc_byId,list:lyc_list};
