/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* lyc_0817 · 2026-12-07 14:20:00 · DeepSeek-V4.1-Flash · 页面内容配置 —— 全站静态文案、图片与链接的默认值、数据库覆盖读写。 */
const lyc_fs = require('node:fs');
const lyc_path = require('node:path');
const {pool: lyc_pool}=require('./db');
const lyc_DEFAULTS = require('./content-defaults.json');
const lyc_err=(lyc_status,lyc_msg)=>Object.assign(new Error(lyc_msg),{status: lyc_status});
const lyc_rows=async(lyc_sql,lyc_args=[])=>(await lyc_pool.query(lyc_sql,lyc_args))[0];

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
    if (!lyc_fs.statSync(lyc_path.join(__dirname, '..', lyc_file), {throwIfNoEntry: false})?.isFile()) throw lyc_err(400, '图片不存在：' + lyc_file);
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

function lyc_install(lyc_app) {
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

module.exports = {install: lyc_install, readPage: lyc_readPage};
