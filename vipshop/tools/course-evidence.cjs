/* 姓名：梁钰承（lyc） | 学号：24001010817 | 时间：2026-12-07 | 大模型：GPT-6（Codex） */
/* lyc_0817 · 2026-12-07 20:00:00 · GPT-6（Codex） · 课程验收 —— 在隔离数据库记录完整接口样例，使用 Chrome 与 Edge 验证页面。 */
const lyc_assert = require('node:assert/strict');
const lyc_fs = require('node:fs/promises');
const lyc_path = require('node:path');
const lyc_http = require('node:http');
const { once: lyc_once } = require('node:events');
const { randomBytes: lyc_randomBytes } = require('node:crypto');
const { spawn: lyc_spawn } = require('node:child_process');
const { chromium: lyc_chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { mysql: lyc_mysql, config: lyc_config } = require('../backend/db');

const lyc_output = process.argv[2];
const lyc_backend = lyc_path.resolve(__dirname, '../backend');
const lyc_database = 'vipshop_evidence_' + lyc_randomBytes(8).toString('hex');
const lyc_cases = [];
const lyc_owner = '00000000-0000-4000-8000-000000000817';
const lyc_phone = '13900000817';
const lyc_password = lyc_randomBytes(16).toString('hex');
let lyc_base;

async function lyc_listen(lyc_server) {
    lyc_server.listen(0, '127.0.0.1');
    await lyc_once(lyc_server, 'listening');
    return lyc_server.address().port;
}

// 模型上游限定为本机的确定性测试服务。浏览器与商城照常经 HTTP 和 MySQL 工作。
async function lyc_model(lyc_request, lyc_response) {
    lyc_assert.equal(lyc_request.url, '/chat/completions');
    const lyc_chunks = [];
    for await (const lyc_chunk of lyc_request) lyc_chunks.push(lyc_chunk);
    const lyc_input = JSON.parse(Buffer.concat(lyc_chunks).toString());
    const lyc_modelName = 'local-course-fixture';
    if (lyc_input.stream) {
        lyc_response.writeHead(200, {'Content-Type':'text/event-stream'});
        const lyc_delta = { reasoning_content: '合成示例中标注了测试商品规格。', content: '合成演示：选购前可查看商品规格。' };
        lyc_response.end(`data: ${JSON.stringify({model:lyc_modelName,choices:[{delta:lyc_delta}]})}\n\ndata: [DONE]\n\n`);
        return;
    }
    const lyc_result = {sentiment:'positive',confidence:0.96,aspects:['包装','使用体验'],entities:[],summary:'合成评价认可包装与使用体验。',need_review:false};
    lyc_response.writeHead(200, {'Content-Type':'application/json'});
    lyc_response.end(JSON.stringify({model:lyc_modelName,choices:[{message:{content:JSON.stringify(lyc_result)}}]}));
}

async function lyc_call(lyc_name, lyc_method, lyc_route, {body:lyc_body, token:lyc_token, ai:lyc_ai, status:lyc_status=200} = {}) {
    const lyc_headers = {};
    if (lyc_body) lyc_headers['Content-Type'] = 'application/json';
    if (lyc_token) lyc_headers.Authorization = 'Bearer ' + lyc_token;
    if (lyc_ai) lyc_headers['X-Session-Owner'] = lyc_owner;
    const lyc_response = await fetch(lyc_base + lyc_route, {method:lyc_method,headers:lyc_headers,body:lyc_body && JSON.stringify(lyc_body),signal:AbortSignal.timeout(10000)});
    const lyc_type = lyc_response.headers.get('content-type');
    const lyc_sse = lyc_type.startsWith('text/event-stream');
    const lyc_data = lyc_sse ? await lyc_response.text() : await lyc_response.json();
    lyc_assert.equal(lyc_response.status, lyc_status, `${lyc_method} ${lyc_route}`);
    if (lyc_sse) lyc_assert.match(lyc_data, /event: done/);
    else lyc_assert.equal(lyc_data.code, lyc_status === 200 ? 0 : lyc_status);
    if (lyc_token) lyc_headers.Authorization = 'Bearer <TOKEN>';
    const lyc_request = lyc_body?.password ? {...lyc_body,password:'course-demo-817'} : lyc_body;
    const lyc_result = lyc_data?.data?.token ? {...lyc_data,data:{...lyc_data.data,token:'<TOKEN>'}} : lyc_data;
    lyc_cases.push({name:lyc_name,method:lyc_method,route:lyc_route,requestHeaders:lyc_headers,request:lyc_request,status:lyc_status,contentType:lyc_type,response:lyc_result});
    return lyc_sse ? lyc_data : lyc_data.data;
}

async function lyc_testApi(lyc_connection) {
    await lyc_call('商品列表', 'GET', '/api/shop/products?page=1&size=1');
    await lyc_call('商品详情', 'GET', '/api/shop/products/1');
    await lyc_call('商品搜索', 'GET', '/api/shop/search?q=Calvin&page=1&size=1');
    await lyc_call('分类列表', 'GET', '/api/shop/categories?page=1&size=1');
    await lyc_call('商品评价', 'GET', '/api/shop/comments?productId=1&page=1&size=1');
    await lyc_call('游客鉴权拦截', 'GET', '/api/admin/stats', {status:401});
    const lyc_auth = {phone:lyc_phone,password:lyc_password};
    const lyc_signup = await lyc_call('用户注册', 'POST', '/api/auth/register', {body:lyc_auth});
    await lyc_call('普通用户权限拦截', 'GET', '/api/admin/stats', {token:lyc_signup.token,status:403});
    await lyc_connection.execute('UPDATE liang_shop_user SET role=? WHERE phone=?', ['admin',lyc_phone]);
    const {token:lyc_token} = await lyc_call('用户登录', 'POST', '/api/auth/login', {body:lyc_auth});
    const lyc_admin = {token:lyc_token};
    await lyc_call('保持登录状态', 'GET', '/api/auth/me', lyc_admin);
    const lyc_stats = await lyc_call('真实数据库统计', 'GET', '/api/admin/stats', lyc_admin);
    lyc_assert.equal(lyc_stats.count, 51);
    const lyc_cat = await lyc_call('新增分类', 'POST', '/api/admin/categories', {...lyc_admin,body:{name:'验收分类'}});
    await lyc_call('编辑分类', 'PUT', `/api/admin/categories/${lyc_cat.id}`, {...lyc_admin,body:{name:'验收分类二'}});
    await lyc_call('分类搜索与分页', 'GET', '/api/admin/categories?q=%E9%AA%8C%E6%94%B6&page=1&size=1', lyc_admin);
    const lyc_product = {name:'验收商品',brand:'样例品牌',price:129.9,stock:10,category:'验收分类二',img:'img/products/product-1-1.webp',desc:'课程样例商品',specLabel:'尺码',specs:['37','38']};
    const lyc_goods = await lyc_call('新增商品', 'POST', '/api/admin/products', {...lyc_admin,body:lyc_product});
    await lyc_call('编辑商品', 'PUT', `/api/admin/products/${lyc_goods.id}`, {...lyc_admin,body:{...lyc_product,price:139.9}});
    const lyc_page = await lyc_call('商品搜索与分页', 'GET', '/api/admin/products?q=%E9%AA%8C%E6%94%B6&page=1&size=1', lyc_admin);
    lyc_assert.equal(lyc_page.total, 1);
    const lyc_review = {productId:lyc_goods.id,user:'合成买家',time:'2026-12-07',content:'课程样例：包装完好。',stars:5};
    const lyc_comment = await lyc_call('新增评价', 'POST', '/api/admin/comments', {...lyc_admin,body:lyc_review});
    await lyc_call('编辑评价', 'PUT', `/api/admin/comments/${lyc_comment.id}`, {...lyc_admin,body:{...lyc_review,content:'课程样例：包装整洁。'}});
    await lyc_call('评价搜索与分页', 'GET', '/api/admin/comments?q=%E5%8C%85%E8%A3%85&page=1&size=1', lyc_admin);
    await lyc_call('删除评价', 'DELETE', `/api/admin/comments/${lyc_comment.id}`, lyc_admin);
    await lyc_call('删除商品', 'DELETE', `/api/admin/products/${lyc_goods.id}`, lyc_admin);
    await lyc_call('删除分类', 'DELETE', `/api/admin/categories/${lyc_cat.id}`, lyc_admin);
    await lyc_call('后台配置页面列表', 'GET', '/api/admin/content', lyc_admin);
    await lyc_call('读取后台页面配置', 'GET', '/api/admin/content/index', lyc_admin);
    await lyc_call('保存页面配置', 'PUT', '/api/admin/content/index', {...lyc_admin,body:{values:{'index.title':'配置验收标题'}}});
    const lyc_public = await lyc_call('读取前台页面配置', 'GET', '/api/shop/content/index');
    lyc_assert.equal(lyc_public.values['index.title'], '配置验收标题');
    await lyc_call('恢复页面配置', 'DELETE', '/api/admin/content/index', lyc_admin);
    await lyc_call('退出登录', 'POST', '/api/auth/logout', lyc_admin);
    const lyc_ai = {ai:true};
    const lyc_analysis = await lyc_call('AI 评价分析', 'POST', '/api/ai/chat', {...lyc_ai,body:{productId:1,content:'课程合成评价：包装完好，使用方便。'}});
    await lyc_call('分析会话列表', 'GET', '/api/ai/sessions', lyc_ai);
    const lyc_session = `/api/ai/sessions/${lyc_analysis.sessionId}`;
    await lyc_call('分析会话详情', 'GET', lyc_session, lyc_ai);
    await lyc_call('修改分析会话名称', 'PATCH', lyc_session, {...lyc_ai,body:{title:'课程合成会话'}});
    await lyc_call('删除分析会话', 'DELETE', lyc_session, lyc_ai);
    await lyc_call('AI 导购 SSE 问答', 'POST', '/api/ai/ask', {...lyc_ai,body:{productId:1,question:'试用演示：这件商品有什么规格？'}});
    await lyc_call('查看导购历史', 'GET', '/api/ai/ask?productId=1', lyc_ai);
    await lyc_call('清空导购历史', 'DELETE', '/api/ai/ask?productId=1', lyc_ai);
}

const lyc_routes = ['', 'category.html', 'detail.html?id=3', 'cart.html', 'profile.html', 'settings.html', 'login.html', 'register.html', 'seckill.html', 'messages.html', 'frontend/index.html', 'frontend/coupons.html', 'frontend/favorites.html', 'frontend/orders.html', 'frontend/channel.html?tab=festival', 'admin.html'];
async function lyc_browserCheck(lyc_channel) {
    const lyc_browser = await lyc_chromium.launch({channel:lyc_channel,headless:true});
    try {
        const lyc_context = await lyc_browser.newContext();
        const lyc_login = await lyc_context.request.post(lyc_base + '/api/auth/login', {data:{phone:lyc_phone,password:lyc_password}});
        lyc_assert.equal(lyc_login.status(), 200);
        const lyc_page = await lyc_context.newPage();
        const lyc_errors = [];
        lyc_page.on('pageerror', lyc_error => lyc_errors.push(lyc_error.message));
        lyc_page.on('response', lyc_response => { if (lyc_response.status() >= 400) lyc_errors.push(`${lyc_response.status()} ${lyc_response.url()}`); });
        for (const lyc_width of [320, 390]) {
            await lyc_page.setViewportSize({width:lyc_width,height:844});
            for (const lyc_route of lyc_routes) {
                const lyc_loaded = await lyc_page.goto(lyc_base + '/' + lyc_route, {waitUntil:'networkidle'});
                lyc_assert.equal(lyc_loaded.status(), 200);
                const lyc_check = await lyc_page.evaluate(() => ({
                    width: document.documentElement.scrollWidth,
                    landmarks: ['header','main','footer'].every(lyc_tag => document.querySelector(lyc_tag)),
                    invalidImages: [...document.images].filter(lyc_image => lyc_image.complete && lyc_image.src && !lyc_image.naturalWidth).map(lyc_image => lyc_image.src)
                }));
                lyc_assert.ok(lyc_check.width <= lyc_width && lyc_check.landmarks && !lyc_check.invalidImages.length, `${lyc_channel} ${lyc_width} ${lyc_route} ${JSON.stringify(lyc_check)}`);
                if (lyc_width === 390 && ['', 'detail.html?id=3', 'admin.html'].includes(lyc_route)) {
                    const lyc_label = lyc_route.split('.')[0] || 'home';
                    await lyc_page.screenshot({path:lyc_path.join(lyc_output,`${lyc_channel}-${lyc_label}.png`)});
                }
            }
        }
        await lyc_page.goto(lyc_base, {waitUntil:'networkidle'});
        await lyc_page.locator('.lyc_eventcover').click();
        await lyc_page.locator('.lyc_festivalhero h1').waitFor();
        await lyc_page.locator('.lyc_featurelinks a').first().click();
        lyc_assert.match(lyc_page.url(), /orders\.html/);
        await lyc_page.goto(lyc_base + '/detail.html?id=3', {waitUntil:'networkidle'});
        const lyc_href = await lyc_page.locator('#liangAskEntry').getAttribute('href');
        await lyc_page.goto(new URL(lyc_href, lyc_base).href, {waitUntil:'networkidle'});
        lyc_assert.match(lyc_page.url(), /id=3.*tab=chat/);
        lyc_assert.deepEqual(lyc_errors, []);
        const lyc_version = lyc_browser.version();
        console.log(`${lyc_channel} ${lyc_version} / 320 + 390 / ${lyc_routes.length} 页通过`);
        if (lyc_channel === 'msedge') await lyc_apiScreens(lyc_context);
        return {channel:lyc_channel,version:lyc_version,widths:[320,390],pages:lyc_routes.length,errors:lyc_errors};
    } finally { await lyc_browser.close(); }
}

async function lyc_apiScreens(lyc_context) {
    const lyc_page = await lyc_context.newPage({viewport:{width:1050,height:760}});
    await lyc_page.setViewportSize({width:1050,height:760});
    await lyc_page.setContent('<meta charset="utf-8"><style>body{background:#f5f6f8;color:#182338;font:16px system-ui;padding:24px}pre{background:#fff;border:1px solid #b9c4d4;border-radius:8px;padding:14px;white-space:pre-wrap;overflow-wrap:anywhere}h1{font-size:24px;margin:8px 0}p{color:#41506a}</style><h1></h1><p></p><pre></pre><pre></pre>');
    for (const [lyc_i, lyc_case] of lyc_cases.entries()) {
        await lyc_page.evaluate(lyc_item => {
            document.querySelector('h1').textContent = lyc_item.name;
            document.querySelector('p').textContent = '本机 Express / 隔离 MySQL 实测 · 令牌已脱敏 · AI 请求使用本机合成模型响应';
            const lyc_pre = document.querySelectorAll('pre');
            lyc_pre[0].textContent = `${lyc_item.method} ${lyc_item.route}\n${JSON.stringify(lyc_item.requestHeaders, null, 2)}\n${lyc_item.request ? JSON.stringify(lyc_item.request, null, 2) : '无请求体'}`;
            const lyc_response = typeof lyc_item.response === 'string' ? lyc_item.response : JSON.stringify(lyc_item.response, null, 2);
            lyc_pre[1].textContent = `HTTP ${lyc_item.status} · ${lyc_item.contentType}\n${lyc_response.slice(0,1000)}${lyc_response.length > 1000 ? '\n… 完整响应见接口文档与 api-results.json' : ''}`;
        },lyc_case);
        await lyc_page.screenshot({path:lyc_path.join(lyc_output,`api-${String(lyc_i+1).padStart(2,'0')}.png`),fullPage:true});
    }
    await lyc_page.close();
}

async function lyc_main() {
    lyc_assert.ok(lyc_output, '请传入验收输出目录');
    await lyc_fs.mkdir(lyc_output,{recursive:true});
    const lyc_connection = await lyc_mysql.createConnection({...lyc_config,multipleStatements:true});
    let lyc_created = false;
    let lyc_child;
    const lyc_upstream = lyc_http.createServer((lyc_req,lyc_res) => lyc_model(lyc_req,lyc_res).catch(() => {lyc_res.writeHead(500);lyc_res.end();}));
    try {
        await lyc_connection.query(`CREATE DATABASE \`${lyc_database}\` CHARACTER SET utf8mb4`);
        lyc_created = true;
        await lyc_connection.query(`USE \`${lyc_database}\``);
        await lyc_connection.query(await lyc_fs.readFile(lyc_path.join(lyc_backend,'24001010817-liangyucheng.sql'),'utf8'));
        const [lyc_tables] = await lyc_connection.query('SHOW TABLES');
        lyc_assert.equal(lyc_tables.length, 11);
        const lyc_modelPort = await lyc_listen(lyc_upstream);
        const lyc_probe = lyc_http.createServer();
        const lyc_port = await lyc_listen(lyc_probe);
        await new Promise(lyc_resolve => lyc_probe.close(lyc_resolve));
        lyc_base = `http://127.0.0.1:${lyc_port}`;
        lyc_child = lyc_spawn(process.execPath,['server.js'],{cwd:lyc_backend,env:{...process.env,DB_NAME:lyc_database,PORT:String(lyc_port),LLM_API_KEY:'local-course-fixture',LLM_MODEL:'local-course-fixture',LLM_BASE_URL:`http://127.0.0.1:${lyc_modelPort}`},stdio:['ignore','pipe','pipe']});
        lyc_child.stderr.resume();
        await new Promise((lyc_resolve,lyc_reject) => {
            const lyc_timeout = setTimeout(() => lyc_reject(Error('商城验收服务启动超时')),10000);
            lyc_child.stdout.on('data', lyc_chunk => {
                if (lyc_chunk.toString().includes(lyc_base)) { clearTimeout(lyc_timeout); lyc_resolve(); }
            });
            lyc_child.once('exit', () => { clearTimeout(lyc_timeout); lyc_reject(Error('商城验收服务提前退出')); });
        });
        await lyc_testApi(lyc_connection);
        const lyc_results = [await lyc_browserCheck('chrome'),await lyc_browserCheck('msedge')];
        await lyc_fs.writeFile(lyc_path.join(lyc_output,'api-results.json'),JSON.stringify(lyc_cases,null,2));
        await lyc_fs.writeFile(lyc_path.join(lyc_output,'browser-results.json'),JSON.stringify(lyc_results,null,2));
        console.log(`验收通过，${lyc_cases.length} 条接口用例，SQL 恢复 ${lyc_tables.length} 张表`);
    } finally {
        if (lyc_child?.exitCode === null) {const lyc_exit = lyc_once(lyc_child,'exit');lyc_child.kill();await lyc_exit;}
        if (lyc_upstream.listening) await new Promise(lyc_resolve => lyc_upstream.close(lyc_resolve));
        if (lyc_created) await lyc_connection.query(`DROP DATABASE \`${lyc_database}\``);
        await lyc_connection.end();
    }
}
lyc_main().catch(lyc_error => {console.error(lyc_error.message);process.exitCode=1;});
