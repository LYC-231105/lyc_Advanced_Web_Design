/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 实验服务 —— 提供评价分析、会话管理与商城静态入口。 */
const express=require('express');
const cors=require('cors');
const path=require('node:path');
const fs=require('node:fs');
const {pool}=require('./db');
const {analyze}=require('./analysis');
const {loadCatalog,buildSystem,streamAnswer}=require('./chat');
const root=path.resolve(__dirname,'..');

const app=express();
app.use('/api',cors(),express.json({limit:'20kb'}));
const ok=(res,data)=>res.json({code:0,msg:'成功',data});
const fail=(status,msg)=>Object.assign(Error(msg),{status});
const route=fn=>(req,res,next)=>Promise.resolve(fn(req,res)).catch(next);
app.use('/api',(req,res,next)=>{
  const owner=req.get('X-Session-Owner') || '';
  if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(owner)) return next(fail(400,'缺少有效的浏览器会话标识'));
  req.owner=owner;
  next();
});
const router=express.Router();
app.use('/api/ai',router);
router.get('/sessions',route(async(req,res)=>{
  const [rows]=await pool.execute('SELECT id,title FROM lyc_session WHERE owner=? ORDER BY id DESC',[req.owner]);
  ok(res,rows);
}));
router.get('/sessions/:id',route(async(req,res)=>{
  const [rows]=await pool.execute('SELECT a.id,a.product_id,a.content,a.result,a.model FROM lyc_analysis a JOIN lyc_session s ON s.id=a.session_id WHERE s.id=? AND s.owner=? ORDER BY a.id',[req.params.id,req.owner]);
  if(!rows.length) throw fail(404,'记录不存在');
  ok(res,rows);
}));
router.patch('/sessions/:id',route(async(req,res)=>{
  const title=typeof req.body?.title==='string' && req.body.title.trim();
  if(!title || title.length>60) throw fail(400,'名称需为 1 至 60 字');
  const [r]=await pool.execute('UPDATE lyc_session SET title=? WHERE id=? AND owner=?',[title,req.params.id,req.owner]);
  if(!r.affectedRows) throw fail(404,'记录不存在');
  ok(res,null);
}));
router.delete('/sessions/:id',route(async(req,res)=>{
  const [r]=await pool.execute('DELETE FROM lyc_session WHERE id=? AND owner=?',[req.params.id,req.owner]);
  if(!r.affectedRows) throw fail(404,'记录不存在');
  ok(res,null);
}));
/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 分析事务 —— 校验输入，真实调用模型，并原子保存原文与结果。 */
let budgetDay='', analysesToday=0, activeAnalyses=0;
router.post('/chat',route(async(req,res)=>{
  const {productId,content,sessionId}=req.body || {};
  if((!Number.isSafeInteger(productId) || productId < 1)) throw fail(400,'请选择有效商品');
  if(typeof content!=='string' || !content.trim() || content.length>2000) throw fail(400,'评价需为 1 至 2000 字');
  if(!/[\p{L}\p{Extended_Pictographic}]/u.test(content)) throw fail(400,'请写一点商品使用感受，例如“穿起来有点紧”。');
  if(sessionId!=null && (!Number.isSafeInteger(sessionId) || sessionId<1)) throw fail(400,'会话编号无效');
  if(sessionId){
    const [rows]=await pool.execute('SELECT id FROM lyc_session WHERE id=? AND owner=?',[sessionId,req.owner]);
    if(!rows.length) throw fail(404,'会话已删除');
  }
  const controller=new AbortController();
  res.on('close',()=>{if(!res.writableEnded) controller.abort();});
  const traces=[];
  const trace=(label,data)=>{console.log(label,JSON.stringify(data));traces.push({label,data});};
  const today=new Date().toISOString().slice(0,10);
  if(today!==budgetDay){budgetDay=today;analysesToday=0;}
  if(activeAnalyses>=3) throw fail(429,'当前分析人数较多，请稍后再试');
  if(analysesToday>=Number(process.env.AI_DAILY_LIMIT || 100)) throw fail(429,'演示服务今日分析额度已用完');
  ++analysesToday;
  ++activeAnalyses;
  let output;
  try{output=await analyze(content.trim(),controller.signal,trace);}finally{--activeAnalyses;}
  const db=await pool.getConnection();
  try {
    await db.beginTransaction();
    let id=sessionId;
    if(id){
      const [rows]=await db.execute('SELECT id FROM lyc_session WHERE id=? AND owner=? FOR UPDATE',[id,req.owner]);
      if(!rows.length) throw fail(404,'会话已删除');
    }else{
      const [r]=await db.execute('INSERT INTO lyc_session(owner,title) VALUES (?,?)',[req.owner,Array.from(content.trim()).slice(0,24).join('')]);
      id=r.insertId;
    }
    await db.execute('INSERT INTO lyc_analysis(session_id,product_id,content,result,model) VALUES (?,?,?,?,?)',[id,productId,content.trim(),JSON.stringify(output.result),output.model]);
    controller.signal.throwIfAborted();
    await db.commit();
    ok(res,{sessionId:id,...output,traces});
  } catch(e){await db.rollback();throw e;}finally{db.release();}
}));
/* lyc_0817 · 2026-11-30 18:00:00 · Claude Opus 5.5 · AI 导购路由 —— 提供商品问答历史查询、清空与 SSE 流式思考回答。 */
let activeChats=0;
function sanitizeProductSnapshot(raw){
  if(!raw || typeof raw!=='object') return null;
  const clip=(v,max=200)=>typeof v==='string'?v.trim().slice(0,max):'';
  const name=clip(raw.name,200);
  if(!name) return null;
  const priceNum=Number(raw.price);
  const specs=Array.isArray(raw.specs)?raw.specs.map(s=>clip(String(s),40)).filter(Boolean).slice(0,12):[];
  return {
    name,
    price:Number.isFinite(priceNum)?priceNum:0,
    desc:clip(raw.desc,200),
    category:clip(raw.category,60) || '精选好物',
    specs
  };
}
router.get('/ask',route(async(req,res)=>{
  const productId=Number(req.query.productId);
  if(!Number.isSafeInteger(productId) || productId<1) throw fail(400,'请选择有效商品');
  const [rows]=await pool.execute(
    'SELECT id,role,content,reasoning,model FROM (SELECT id,role,content,reasoning,model FROM lyc_chat_message WHERE owner=? AND product_id=? ORDER BY id DESC LIMIT 50) t ORDER BY id ASC',
    [req.owner,productId]
  );
  ok(res,rows);
}));
router.delete('/ask',route(async(req,res)=>{
  const productId=Number(req.query.productId);
  if(!Number.isSafeInteger(productId) || productId<1) throw fail(400,'请选择有效商品');
  await pool.execute('DELETE FROM lyc_chat_message WHERE owner=? AND product_id=?',[req.owner,productId]);
  ok(res,null);
}));
router.post('/ask',route(async(req,res)=>{
  const {productId,question,product:rawSnapshot}=req.body || {};
  if(!Number.isSafeInteger(productId) || productId<1) throw fail(400,'请选择有效商品');
  if(typeof question!=='string' || !question.trim() || question.trim().length>500) throw fail(400,'问题需为 1 至 500 字');
  const q=question.trim();
  const catalog=loadCatalog();
  const product=catalog.products.find(p=>p.id===productId) || sanitizeProductSnapshot(rawSnapshot);
  if(!product) throw fail(400,'未找到商品信息');
  const reviews=catalog.comments.filter(c=>c.productId===productId);
  const today=new Date().toISOString().slice(0,10);
  if(today!==budgetDay){budgetDay=today;analysesToday=0;}
  if(activeChats>=3) throw fail(429,'当前咨询人数较多，请稍后再试');
  if(analysesToday>=Number(process.env.AI_DAILY_LIMIT || 100)) throw fail(429,'演示服务今日额度已用完');
  const [historyRows]=await pool.execute(
    'SELECT role,content FROM (SELECT id,role,content FROM lyc_chat_message WHERE owner=? AND product_id=? ORDER BY id DESC LIMIT 10) t ORDER BY id ASC',
    [req.owner,productId]
  );
  const messages=[
    {role:'system',content:buildSystem(product,reviews)},
    ...historyRows.map(r=>({role:r.role,content:r.content})),
    {role:'user',content:q}
  ];
  ++analysesToday;
  ++activeChats;
  const controller=new AbortController();
  res.on('close',()=>{if(!res.writableEnded) controller.abort();});
  res.setHeader('Content-Type','text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control','no-cache');
  res.setHeader('X-Accel-Buffering','no');
  res.flushHeaders();
  const send=(event,obj)=>{
    if(!res.writableEnded && !res.destroyed){
      res.write('event: '+event+'\ndata: '+JSON.stringify(obj)+'\n\n');
    }
  };
  try {
    const out=await streamAnswer({
      messages,
      signal:controller.signal,
      onReasoning:text=>send('reasoning',{text}),
      onAnswer:text=>send('answer',{text})
    });
    controller.signal.throwIfAborted();
    if(!out.answer.trim()) throw Error('模型未返回有效回答');
    const db=await pool.getConnection();
    try{
      await db.beginTransaction();
      await db.execute(
        'INSERT INTO lyc_chat_message(owner,product_id,role,content,reasoning,model) VALUES (?,?,?,?,?,?)',
        [req.owner,productId,'user',q,null,null]
      );
      await db.execute(
        'INSERT INTO lyc_chat_message(owner,product_id,role,content,reasoning,model) VALUES (?,?,?,?,?,?)',
        [req.owner,productId,'assistant',out.answer,out.reasoning || null,out.model]
      );
      controller.signal.throwIfAborted();
      await db.commit();
    }catch(dbErr){
      await db.rollback();
      throw dbErr;
    }finally{
      db.release();
    }
    send('done',{model:out.model});
    if(!res.writableEnded) res.end();
  }catch(err){
    if(controller.signal.aborted){
      if(!res.writableEnded) res.end();
      return;
    }
    console.error('导购请求失败',err.name,err.message);
    const msg=err.name==='TimeoutError'?'AI 回复超时，请重试':'AI 服务暂时不可用';
    send('error',{msg});
    if(!res.writableEnded) res.end();
  }finally{
    --activeChats;
  }
}));
app.use('/api',(req,res,next)=>next(fail(404,'接口不存在')));
app.use((err,req,res,next)=>{
  const status=err.status || (err.name==='TimeoutError'?504:err.name==='AbortError'?499:500);
  const msg=status===500?'服务连接异常，请检查数据库和模型服务':status===504?'模型请求超时':err.message;
  console.error('请求失败',req.path,status,err.code || err.name);
  if(!res.destroyed)res.status(status).json({code:status,msg,data:null});
});
/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 静态托管 —— 仅发布前端目录、商城资源及九个原有页面。 */
for(const dir of ['frontend','css','js','img','data'])app.use('/'+dir,express.static(path.join(root,dir)));
app.get('/',(req,res)=>res.sendFile(path.join(root,'index.html')));
for(const file of fs.readdirSync(root).filter(n=>/^[a-z]+\.html$/.test(n)))app.get('/'+file,(req,res)=>res.sendFile(path.join(root,file)));
app.listen(Number(process.env.PORT || 8817),'127.0.0.1',()=>console.log('商城服务 http://127.0.0.1:'+ (process.env.PORT || 8817)));
