/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 实验服务 —— 提供评价分析、会话管理与商城静态入口。 */
const lyc_express=require('express');
const lyc_cors=require('cors');
const lyc_path=require('node:path');
const lyc_fs=require('node:fs');
const {pool: lyc_pool}=require('./db');
const {analyze: lyc_analyze}=require('./analysis');
const {loadCatalog: lyc_loadCatalog,buildSystem: lyc_buildSystem,streamAnswer: lyc_streamAnswer}=require('./chat');
const lyc_root=lyc_path.resolve(__dirname,'..');

const lyc_app=lyc_express();
lyc_app.use('/api',lyc_cors(),lyc_express.json({limit:'20kb'}));
const lyc_ok=(lyc_res,lyc_data)=>lyc_res.json({code:0,message:'成功',msg:'成功',data: lyc_data});
const lyc_fail=(lyc_status,lyc_msg)=>Object.assign(Error(lyc_msg),{status: lyc_status});
const lyc_route=lyc_fn=>(lyc_req,lyc_res,lyc_next)=>Promise.resolve(lyc_fn(lyc_req,lyc_res)).catch(lyc_next);
require('./shop').install(lyc_app);
require('./content').install(lyc_app);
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
  const lyc_shop=require('./shop');
  const lyc_product=await lyc_shop.byId(lyc_productId);
  const lyc_reviews=await lyc_shop.list('comments',{productId: lyc_productId});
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
lyc_app.use('/api',(lyc_req,lyc_res,lyc_next)=>lyc_next(lyc_fail(404,'接口不存在')));
lyc_app.use((lyc_err,lyc_req,lyc_res,lyc_next)=>{
  const lyc_status=lyc_err.status || (lyc_err.name==='TimeoutError'?504:lyc_err.name==='AbortError'?499:500);
  const lyc_msg=lyc_status===500?'服务连接异常，请检查数据库和模型服务':lyc_status===504?'模型请求超时':lyc_err.message;
  console.error('请求失败',lyc_req.path,lyc_status,lyc_err.code || lyc_err.name);
  if(!lyc_res.destroyed)lyc_res.status(lyc_status).json({code:lyc_status,message:lyc_msg,msg: lyc_msg,data:null});
});
/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 静态托管 —— 仅发布前端目录、商城资源及九个原有页面。 */
for(const lyc_dir of ['frontend','css','js','img','data'])lyc_app.use('/'+lyc_dir,lyc_express.static(lyc_path.join(lyc_root,lyc_dir)));
lyc_app.get('/',(lyc_req,lyc_res)=>lyc_res.sendFile(lyc_path.join(lyc_root,'index.html')));
for(const lyc_file of lyc_fs.readdirSync(lyc_root).filter(lyc_n=>/^[a-z]+\.html$/.test(lyc_n)))lyc_app.get('/'+lyc_file,(lyc_req,lyc_res)=>lyc_res.sendFile(lyc_path.join(lyc_root,lyc_file)));
lyc_app.listen(Number(process.env.PORT || 8817),'127.0.0.1',()=>console.log('商城服务 http://127.0.0.1:'+ (process.env.PORT || 8817)));
