/* lyc_0817 · 2026-11-30 18:05:00 · Claude Opus 5.5 · AI 导购前端交互 —— 加载商品对话历史、流式渲染思考过程与回答。 */
'use strict';
const liangChatState={controller:null,version:0,timedOut:false};

function liangAskStatus(msg){
  liangEl('AskStatus').textContent=msg;
}

function liangChatBusy(on){
  for(const id of ['Product','Ask','AskSend','AskClear'])liangEl(id).disabled=on;
  document.querySelectorAll('#liangChips button').forEach(b=>{b.disabled=on;});
  liangEl('AskStop').hidden=!on;
}

function liangChatScroll(){
  const log=liangEl('ChatLog');
  log.scrollTop=log.scrollHeight;
}

function liangChatEmpty(){
  const log=liangEl('ChatLog');
  log.replaceChildren(liangNode('small','可以向我咨询这款商品的价格、规格、适用场合或买家评价。','liang-chat-empty'));
}

/* lyc_0817 · 2026-11-30 18:05:00 · Claude Opus 5.5 · 渲染历史气泡 —— 历史思考过程默认折叠，回答沿用 Markdown 排版。 */
function liangRenderChatMsg(msg){
  const log=liangEl('ChatLog');
  if(msg.role==='user'){
    log.append(liangNode('p',msg.content,'liang-user'));
    return;
  }
  const bot=liangNode('article','','liang-bot');
  if(msg.reasoning){
    const details=liangNode('details','','liang-think');
    details.append(liangNode('summary','已深度思考'),liangNode('div',msg.reasoning,'liang-think-body'));
    bot.append(details);
  }
  const ansBox=liangNode('div','','liang-bot-answer');
  ansBox.append(liangFormatSummary(msg.content || ''));
  bot.append(ansBox);
  if(msg.model)bot.append(liangNode('small','模型 · '+msg.model));
  log.append(bot);
}

/* lyc_0817 · 2026-11-30 18:05:00 · Claude Opus 5.5 · 加载商品对话 —— 切换商品时刷新对应导购记录。 */
async function liangChatLoad(){
  if(liangChatState.controller){
    liangChatState.controller.abort();
    liangChatState.controller=null;
  }
  if(location.protocol==='file:'){
    liangEl('Ask').disabled=true;
    liangEl('AskSend').disabled=true;
    liangEl('AskClear').disabled=true;
    document.querySelectorAll('#liangChips button').forEach(b=>{b.disabled=true;});
    liangChatEmpty();
    liangAskStatus('请通过本机实验服务运行 AI 导购。');
    return;
  }
  const productId=Number(liangEl('Product').value);
  if(!productId)return;
  const token=++liangChatState.version;
  liangEl('ChatLog').replaceChildren(liangNode('small','正在加载对话记录…','liang-chat-empty'));
  try{
    const rows=await liangApi('ask?productId='+productId);
    if(token!==liangChatState.version)return;
    liangEl('ChatLog').replaceChildren();
    if(!rows.length)liangChatEmpty();
    else rows.forEach(liangRenderChatMsg);
    liangChatScroll();
    liangAskStatus('');
  }catch(err){
    if(token!==liangChatState.version)return;
    liangChatEmpty();
    liangAskStatus(err.message);
  }
}

/* lyc_0817 · 2026-11-30 18:05:00 · Claude Opus 5.5 · 流式导购发送 —— 解析 SSE 思考片段与回答片段并支持停止生成。 */
async function liangChatSend(rawText,statusHint){
  if(liangChatState.controller)return;
  const q=(rawText==null?liangEl('Ask').value:rawText).trim();
  if(!q){liangAskStatus('请输入想咨询的商品问题');return;}
  const productId=Number(liangEl('Product').value);
  if(!productId){liangAskStatus('请先选择商品');return;}
  const log=liangEl('ChatLog');
  log.querySelectorAll('.liang-chat-empty').forEach(el=>el.remove());
  log.append(liangNode('p',q,'liang-user'));
  const bot=liangNode('article','','liang-bot');
  const details=liangNode('details','','liang-think');
  details.open=true;
  const thinkSummary=liangNode('summary','思考中…');
  const thinkBody=liangNode('div','','liang-think-body');
  details.append(thinkSummary,thinkBody);
  const ansBox=liangNode('div','','liang-bot-answer');
  const modelEl=liangNode('small','');
  bot.append(details,ansBox,modelEl);
  log.append(bot);
  liangChatScroll();

  const product=liangState.products.find(p=>p.id===productId);
  const snapshot=product?{
    name:product.name,price:product.price,desc:product.desc,
    category:product.category,specs:product.specs
  }:null;
  const ctl=new AbortController();
  liangChatState.controller=ctl;
  liangChatState.timedOut=false;
  liangEl('Ask').value='';
  liangChatBusy(true);
  liangAskStatus(statusHint || 'AI 导购正在思考…');
  const timeoutId=setTimeout(()=>{liangChatState.timedOut=true;ctl.abort();},120000);
  const thinkStart=Date.now();
  let thinkDone=false,reasoningText='',answerText='';
  let receivedDone=false, model='';

  /* lyc_0817 · 2026-11-30 18:33:41 · gpt-6.2-sol · 流式日志 —— 汇总模型片段，记录请求和结束状态。 */
  const requestBody={productId,question:q,product:snapshot};
  console.log('导购请求','POST','/api/ai/ask',requestBody);
  try{
    const res=await fetch('/api/ai/ask',{
      method:'POST',
      headers:{'X-Session-Owner':liangOwner,'Content-Type':'application/json'},
      body:JSON.stringify(requestBody),
      signal:ctl.signal
    });
    const ct=res.headers.get('content-type') || '';
    if(!ct.includes('text/event-stream')){
      const errData=ct.includes('application/json')?await res.json():null;
      console.log('导购响应',res.status,errData);
      throw Error(errData?.msg || '请启动 vipshop 实验服务后使用。');
    }
    if(!res.body)throw Error('浏览器不支持流式读取响应');
    const reader=res.body.getReader();
    const decoder=new TextDecoder();
    let buf='';
    while(true){
      const {value,done}=await reader.read();
      if(done)break;
      buf=(buf+decoder.decode(value,{stream:true})).replace(/\r\n/g,'\n');
      let sep;
      while((sep=buf.indexOf('\n\n'))>=0){
        const block=buf.slice(0,sep);
        buf=buf.slice(sep+2);
        if(!block.trim())continue;
        let evt='message',dataLines=[];
        for(const line of block.split('\n')){
          if(line.startsWith('event:'))evt=line.slice(6).trim();
          else if(line.startsWith('data:'))dataLines.push(line.slice(5).trim());
        }
        if(!dataLines.length)continue;
        let obj;
        try{obj=JSON.parse(dataLines.join('\n'));}catch{continue;}
        if(evt==='reasoning' && obj.text){
          reasoningText+=obj.text;
          thinkBody.textContent=reasoningText;
          thinkBody.scrollTop=thinkBody.scrollHeight;
          liangChatScroll();
        }else if(evt==='answer' && obj.text){
          if(!thinkDone){
            thinkDone=true;
            const secs=Math.max(1,Math.round((Date.now()-thinkStart)/1000));
            if(reasoningText){
              thinkSummary.textContent='已思考 '+secs+' 秒';
              details.open=false;
            }else{
              details.hidden=true;
            }
            liangAskStatus(statusHint || 'AI 导购正在回复…');
          }
          answerText+=obj.text;
          ansBox.replaceChildren(liangFormatSummary(answerText));
          liangChatScroll();
        }else if(evt==='done'){
          receivedDone=true;
          model=obj.model;
          if(!thinkDone){
            if(reasoningText){thinkSummary.textContent='已深度思考';details.open=false;}
            else details.hidden=true;
          }
          if(obj.model)modelEl.textContent='模型 · '+obj.model;
          liangAskStatus('已回复');
        }else if(evt==='error'){
          console.error('导购流式错误',obj);
          throw Error(obj.msg || 'AI 服务暂时不可用');
        }
      }
    }
    if(!receivedDone)throw Error('连接中断，未收到完整回复，请重试');
  }catch(err){
    console.error('导购请求结束',err.name,err.message);
    if(err.name==='AbortError'){
      if(liangChatState.timedOut){
        liangAskStatus('AI 回复超时（120 秒），请重试');
        if(!answerText)ansBox.textContent='请求超时，未收到完整回复。';
        if(reasoningText){thinkSummary.textContent='思考超时';details.open=false;}
        else details.hidden=true;
      }else{
        liangAskStatus('已停止生成');
        if(reasoningText){thinkSummary.textContent='已停止思考';details.open=false;}
        else details.hidden=true;
        if(answerText)ansBox.append(liangNode('span','（已停止）','liang-stopped'));
        else ansBox.textContent='（已停止生成）';
      }
    }else{
      liangAskStatus(err.message);
      if(!reasoningText)details.hidden=true;
      else details.open=false;
      if(!answerText)ansBox.textContent=err.message;
    }
  }finally{
    console.log('导购流式响应',{productId,model,reasoning:reasoningText,answer:answerText,complete:receivedDone});
    clearTimeout(timeoutId);
    liangChatState.controller=null;
    liangChatBusy(false);
  }
}

window.liangChatLoad=liangChatLoad;
window.liangChatSend=liangChatSend;

liangEl('Product').addEventListener('change',()=>liangChatLoad());
liangEl('ChatForm').onsubmit=e=>{
  e.preventDefault();
  liangChatSend(liangEl('Ask').value);
};
liangEl('Ask').onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){
    e.preventDefault();
    liangEl('ChatForm').requestSubmit();
  }
};
liangEl('AskStop').onclick=()=>liangChatState.controller?.abort();
liangEl('AskClear').onclick=async()=>{
  if(liangChatState.controller)return;
  const productId=Number(liangEl('Product').value);
  if(!productId)return;
  if(!confirm('清空当前商品的 AI 导购对话记录？'))return;
  try{
    await liangApi('ask?productId='+productId,'DELETE');
    liangChatEmpty();
    liangAskStatus('已清空对话');
  }catch(err){
    liangAskStatus(err.message);
  }
};
document.querySelectorAll('#liangChips button').forEach(btn=>{
  btn.onclick=()=>liangChatSend(btn.textContent);
});
