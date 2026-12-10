/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-10 | 模型：DeepSeek-V4.1-Flash */
/* lyc_0817 · 2026-12-10 14:20:00 · DeepSeek-V4.1-Flash · 实验服务入口 —— 只保留中间件、静态托管与启动，全部 /api 路由见 api.js。 */
const lyc_express=require('express');
const lyc_cors=require('cors');
const lyc_path=require('node:path');
const lyc_api=require('./api');
const lyc_root=lyc_path.resolve(__dirname,'..');
const lyc_frontend=lyc_path.join(lyc_root,'frontend');

const lyc_app=lyc_express();
lyc_app.use('/api',lyc_cors(),lyc_express.json({limit:'20kb'}));
lyc_api.install(lyc_app);
/* 未匹配的 /api 请求统一返回 JSON 404，交给后面的错误处理中间件 */
lyc_app.use('/api',(lyc_req,lyc_res,lyc_next)=>lyc_next(Object.assign(Error('接口不存在'),{status:404})));
/* lyc_0817 · 2026-12-10 14:20:00 · DeepSeek-V4.1-Flash · 后台页面守卫 —— 静态托管前校验登录状态与管理员角色。 */
lyc_app.get('/admin.html',lyc_api.guardAdmin);
/* lyc_0817 · 2026-12-10 14:45:00 · DeepSeek-V4.1-Flash · 旧地址兼容 —— 整理前 AI 页在 /frontend/index.html、其余页面在 /frontend/*.html，统一 301 到 frontend/ 作为站点根后的新地址。 */
lyc_app.get('/frontend/index.html',(lyc_req,lyc_res)=>lyc_res.redirect(301,'/ai.html'));
lyc_app.get('/frontend/:file',(lyc_req,lyc_res,lyc_next)=>/.html$/.test(lyc_req.params.file)?lyc_res.redirect(301,'/'+lyc_req.params.file):lyc_next());
/* lyc_0817 · 2026-12-10 14:20:00 · DeepSeek-V4.1-Flash · 静态托管 —— 以 frontend/ 为站点根，页面、样式、脚本、图片与本地数据统一从该目录发布。 */
lyc_app.use(lyc_express.static(lyc_frontend,{index:'index.html',extensions:['html']}));
lyc_app.use((lyc_err,lyc_req,lyc_res,lyc_next)=>{
  const lyc_status=lyc_err.status || (lyc_err.name==='TimeoutError'?504:lyc_err.name==='AbortError'?499:500);
  const lyc_msg=lyc_status===500?'服务连接异常，请检查数据库和模型服务':lyc_status===504?'模型请求超时':lyc_err.message;
  console.error('请求失败',lyc_req.path,lyc_status,lyc_err.code || lyc_err.name);
  if(!lyc_res.destroyed)lyc_res.status(lyc_status).json({code:lyc_status,message:lyc_msg,msg: lyc_msg,data:null});
});
lyc_app.listen(Number(process.env.PORT || 8817),'127.0.0.1',()=>console.log('商城服务 http://127.0.0.1:'+ (process.env.PORT || 8817)));
