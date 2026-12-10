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
 products:{table:'liang_shop_product',from:'liang_shop_product p JOIN liang_shop_category c ON c.id=p.category_id',id:'p.id',select:'p.id,p.name,p.brand,p.price,p.stock,p.sales,c.name category,p.detail',search:['p.name','p.brand','c.name']},
 categories:{table:'liang_shop_category',from:'liang_shop_category c',id:'c.id',select:'c.*',search:['c.name']},
 comments:{table:'liang_shop_comment',from:'liang_shop_comment r',id:'r.id',select:'r.*',search:['r.user','r.content']}
};
function lyc_entity(lyc_key){if(!Object.hasOwn(lyc_entities,lyc_key))throw lyc_err(404,'实体不存在');return lyc_entities[lyc_key];}
function lyc_product({detail: lyc_detail,...lyc_p}){return {...lyc_detail,...lyc_p,price:Number(lyc_p.price)};}
function lyc_integer(lyc_v,lyc_min,lyc_max){const lyc_n=Number(lyc_v);if(!Number.isSafeInteger(lyc_n)||lyc_n<lyc_min||lyc_n>lyc_max)throw lyc_err(400,'整数参数超出范围');return lyc_n;}
function lyc_text(lyc_v,lyc_max){if(typeof lyc_v!=='string'||!lyc_v.trim()||lyc_v.trim().length>lyc_max)throw lyc_err(400,'文字字段为空或过长');return lyc_v.trim();}
/* lyc_0817 · 梁钰承 · 24001010817 · 2026-12-03 20:30:00 · GPT-5 Codex · 商品详情校验：只允许已存在的本地图片。 */
function lyc_image(lyc_v){const lyc_file=lyc_text(lyc_v,180);if(!/^img\/(?:[\w-]+\/)*[\w-]+\.(webp|png|jpe?g|avif)$/i.test(lyc_file)||!lyc_fs.statSync(lyc_path.join(__dirname,'..','frontend',lyc_file),{throwIfNoEntry:false})?.isFile())throw lyc_err(400,'图片不存在或不是商城本地图片：'+lyc_file);return lyc_file;}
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
function lyc_installShop(lyc_app){
 const lyc_wrap=lyc_fn=>(lyc_req,lyc_res,lyc_next)=>Promise.resolve().then(()=>lyc_fn(lyc_req,lyc_res,lyc_next)).catch(lyc_e=>lyc_next(({ER_DUP_ENTRY:lyc_err(409,'手机号或名称已存在'),ER_ROW_IS_REFERENCED_2:lyc_err(409,'请先移走该分类下的商品'),ER_NO_REFERENCED_ROW_2:lyc_err(400,'关联记录不存在')})[lyc_e.code]||lyc_e));
 /* soft=true：实体名不在白名单时交给后续路由处理（如 /api/admin/content 由内容配置模块接管） */
 const lyc_api=(lyc_method,lyc_path,lyc_fn,lyc_soft)=>lyc_app[lyc_method]('/api/'+lyc_path,(lyc_req,lyc_res,lyc_next)=>{
  if(lyc_soft&&!Object.hasOwn(lyc_entities,lyc_req.params.entity||''))return lyc_next();
  return lyc_wrap(async(lyc_rq,lyc_rs)=>{const lyc_data=await lyc_fn(lyc_rq,lyc_rs);lyc_rs.set('Cache-Control','no-store').json({code:0,message:'成功',msg:'成功',data: lyc_data});})(lyc_req,lyc_res,lyc_next);
 });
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

const lyc_PAGE_NAMES = {
  global: '全局通用',
  index: '首页', category: '分类页', seckill: '限时秒杀', detail: '商品详情',
  cart: '购物车', profile: '个人中心', settings: '个人设置', login: '登录页',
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
  for (const [lyc_key, lyc_value] of lyc_updates) {
    await lyc_rows('INSERT INTO liang_shop_content(cfg_key,cfg_value) VALUES (?,?) ON DUPLICATE KEY UPDATE cfg_value=VALUES(cfg_value), updated_at=NOW()', [lyc_key, lyc_value]);
  }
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

function lyc_installAi(lyc_app){
lyc_app.use('/api/ai',(lyc_req,lyc_res,lyc_next)=>{
  const lyc_owner=lyc_req.get('X-Session-Owner') || '';
  if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(lyc_owner)) return lyc_next(lyc_fail(400,'缺少有效的浏览器会话标识'));
  lyc_req.owner=lyc_owner;
  lyc_next();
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
let lyc_budgetDay='', lyc_analysesToday=0, lyc_activeAnalyses=0;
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
  const lyc_controller=new AbortController();
  lyc_res.on('close',()=>{if(!lyc_res.writableEnded) lyc_controller.abort();});
  const lyc_traces=[];
  const lyc_trace=(lyc_label,lyc_data)=>{console.log(lyc_label,JSON.stringify(lyc_data));lyc_traces.push({label: lyc_label,data: lyc_data});};
  const lyc_today=new Date().toISOString().slice(0,10);
  if(lyc_today!==lyc_budgetDay){lyc_budgetDay=lyc_today;lyc_analysesToday=0;}
  if(lyc_activeAnalyses>=3) throw lyc_fail(429,'当前分析人数较多，请稍后再试');
  if(lyc_analysesToday>=Number(process.env.AI_DAILY_LIMIT || 100)) throw lyc_fail(429,'演示服务今日分析额度已用完');
  ++lyc_analysesToday;
  ++lyc_activeAnalyses;
  let lyc_output;
  try{lyc_output=await lyc_analyze(lyc_content.trim(),lyc_controller.signal,lyc_trace);}finally{--lyc_activeAnalyses;}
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
    lyc_controller.signal.throwIfAborted();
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
function lyc_guardAdmin(lyc_req,lyc_res,lyc_next){
  lyc_res.set('Cache-Control','no-store');
  lyc_identity(lyc_req).then(lyc_u=>{
    if(!lyc_u) return lyc_res.redirect('/login.html?next=admin.html');
    if(lyc_u.role!=='admin') return lyc_res.status(403).send('需要管理员权限。<a href="/login.html">切换账号</a>');
    lyc_next();
  }).catch(lyc_next);
}

module.exports={install: lyc_install, guardAdmin: lyc_guardAdmin, byId: lyc_byId, list: lyc_list};
