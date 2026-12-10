/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* lyc_0817 · 2026-11-30 18:05:00 · Claude Opus 5.5 · AI 导购前端交互 —— 加载商品对话历史、流式渲染思考过程与回答。 */
'use strict';
const liangChatState={controller:null,version:0,timedOut:false};

function liangAskStatus(lyc_msg){
  liangEl('AskStatus').textContent=lyc_msg;
}

function liangChatBusy(lyc_on){
  for(const lyc_id of ['Product','Ask','AskSend','AskClear'])liangEl(lyc_id).disabled=lyc_on;
  document.querySelectorAll('#liangChips button').forEach(lyc_b=>{lyc_b.disabled=lyc_on;});
  liangEl('AskStop').hidden=!lyc_on;
}

function liangChatScroll(){
  const lyc_log=liangEl('ChatLog');
  lyc_log.scrollTop=lyc_log.scrollHeight;
}

function liangChatEmpty(){
  const lyc_log=liangEl('ChatLog');
  lyc_log.replaceChildren(liangNode('small','可以向我咨询这款商品的价格、规格、适用场合或买家评价。','liang-chat-empty'));
}

/* lyc_0817 · 2026-11-30 18:05:00 · Claude Opus 5.5 · 渲染历史气泡 —— 历史思考过程默认折叠，回答沿用 Markdown 排版。 */
function liangRenderChatMsg(lyc_msg){
  const lyc_log=liangEl('ChatLog');
  if(lyc_msg.role==='user'){
    lyc_log.append(liangNode('p',lyc_msg.content,'liang-user'));
    return;
  }
  const lyc_bot=liangNode('article','','liang-bot');
  if(lyc_msg.reasoning){
    const lyc_details=liangNode('details','','liang-think');
    lyc_details.append(liangNode('summary','已深度思考'),liangNode('div',lyc_msg.reasoning,'liang-think-body'));
    lyc_bot.append(lyc_details);
  }
  const lyc_ansBox=liangNode('div','','liang-bot-answer');
  lyc_ansBox.append(liangFormatSummary(lyc_msg.content || ''));
  lyc_bot.append(lyc_ansBox);
  if(lyc_msg.model)lyc_bot.append(liangNode('small','模型 · '+lyc_msg.model));
  lyc_log.append(lyc_bot);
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
    document.querySelectorAll('#liangChips button').forEach(lyc_b=>{lyc_b.disabled=true;});
    liangChatEmpty();
    liangAskStatus('请通过本机实验服务运行 AI 导购。');
    return;
  }
  const lyc_productId=Number(liangEl('Product').value);
  if(!lyc_productId)return;
  const lyc_token=++liangChatState.version;
  liangEl('ChatLog').replaceChildren(liangNode('small','正在加载对话记录…','liang-chat-empty'));
  try{
    const lyc_rows=await liangApi('ask?productId='+lyc_productId);
    if(lyc_token!==liangChatState.version)return;
    liangEl('ChatLog').replaceChildren();
    if(!lyc_rows.length)liangChatEmpty();
    else lyc_rows.forEach(liangRenderChatMsg);
    liangChatScroll();
    liangAskStatus('');
  }catch(lyc_err){
    if(lyc_token!==liangChatState.version)return;
    liangChatEmpty();
    liangAskStatus(lyc_err.message);
  }
}

/* lyc_0817 · 2026-11-30 18:05:00 · Claude Opus 5.5 · 流式导购发送 —— 解析 SSE 思考片段与回答片段并支持停止生成。 */
async function liangChatSend(lyc_rawText,lyc_statusHint){
  if(liangChatState.controller)return;
  /* lyc_0817 · 2026-12-10 13:52:00 · DeepSeek-V4.1-Flash · AI 导购按会话保存记录，未登录先登录 */
  if(typeof LiangAuth!=='undefined' && !LiangAuth.require('请先登录后再向 AI 导购提问'))return;
  const lyc_q=(lyc_rawText==null?liangEl('Ask').value:lyc_rawText).trim();
  if(!lyc_q){liangAskStatus('请输入想咨询的商品问题');return;}
  const lyc_productId=Number(liangEl('Product').value);
  if(!lyc_productId){liangAskStatus('请先选择商品');return;}
  const lyc_log=liangEl('ChatLog');
  lyc_log.querySelectorAll('.liang-chat-empty').forEach(lyc_el=>lyc_el.remove());
  lyc_log.append(liangNode('p',lyc_q,'liang-user'));
  const lyc_bot=liangNode('article','','liang-bot');
  const lyc_details=liangNode('details','','liang-think');
  lyc_details.open=true;
  const lyc_thinkSummary=liangNode('summary','思考中…');
  const lyc_thinkBody=liangNode('div','','liang-think-body');
  lyc_details.append(lyc_thinkSummary,lyc_thinkBody);
  const lyc_ansBox=liangNode('div','','liang-bot-answer');
  const lyc_modelEl=liangNode('small','');
  lyc_bot.append(lyc_details,lyc_ansBox,lyc_modelEl);
  lyc_log.append(lyc_bot);
  liangChatScroll();

  const lyc_product=liangState.products.find(lyc_p=>lyc_p.id===lyc_productId);
  const lyc_snapshot=lyc_product?{
    name:lyc_product.name,price:lyc_product.price,desc:lyc_product.desc,
    category:lyc_product.category,specs:lyc_product.specs
  }:null;
  const lyc_ctl=new AbortController();
  liangChatState.controller=lyc_ctl;
  liangChatState.timedOut=false;
  liangEl('Ask').value='';
  liangChatBusy(true);
  liangAskStatus(lyc_statusHint || 'AI 导购正在思考…');
  const lyc_timeoutId=setTimeout(()=>{liangChatState.timedOut=true;lyc_ctl.abort();},120000);
  const lyc_thinkStart=Date.now();
  let lyc_thinkDone=false,lyc_reasoningText='',lyc_answerText='';
  let lyc_receivedDone=false, lyc_model='';

  /* lyc_0817 · 2026-11-30 18:33:41 · gpt-6.2-sol · 流式日志 —— 汇总模型片段，记录请求和结束状态。 */
  const lyc_requestBody={productId: lyc_productId,question:lyc_q,product:lyc_snapshot};
  console.log('导购请求','POST','/api/ai/ask',lyc_requestBody);
  try{
    const lyc_res=await fetch('/api/ai/ask',{
      method:'POST',
      headers:{'X-Session-Owner':liangOwner,'Content-Type':'application/json'},
      body:JSON.stringify(lyc_requestBody),
      signal:lyc_ctl.signal
    });
    const lyc_ct=lyc_res.headers.get('content-type') || '';
    if(!lyc_ct.includes('text/event-stream')){
      const lyc_errData=lyc_ct.includes('application/json')?await lyc_res.json():null;
      console.log('导购响应',lyc_res.status,lyc_errData);
      throw Error(lyc_errData?.msg || '请启动 vipshop 实验服务后使用。');
    }
    if(!lyc_res.body)throw Error('浏览器不支持流式读取响应');
    const lyc_reader=lyc_res.body.getReader();
    const lyc_decoder=new TextDecoder();
    let lyc_buf='';
    while(true){
      const {value: lyc_value,done: lyc_done}=await lyc_reader.read();
      if(lyc_done)break;
      lyc_buf=(lyc_buf+lyc_decoder.decode(lyc_value,{stream:true})).replace(/\r\n/g,'\n');
      let lyc_sep;
      while((lyc_sep=lyc_buf.indexOf('\n\n'))>=0){
        const lyc_block=lyc_buf.slice(0,lyc_sep);
        lyc_buf=lyc_buf.slice(lyc_sep+2);
        if(!lyc_block.trim())continue;
        let lyc_evt='message',lyc_dataLines=[];
        for(const lyc_line of lyc_block.split('\n')){
          if(lyc_line.startsWith('event:'))lyc_evt=lyc_line.slice(6).trim();
          else if(lyc_line.startsWith('data:'))lyc_dataLines.push(lyc_line.slice(5).trim());
        }
        if(!lyc_dataLines.length)continue;
        let lyc_obj;
        try{lyc_obj=JSON.parse(lyc_dataLines.join('\n'));}catch{continue;}
        if(lyc_evt==='reasoning' && lyc_obj.text){
          lyc_reasoningText+=lyc_obj.text;
          lyc_thinkBody.textContent=lyc_reasoningText;
          lyc_thinkBody.scrollTop=lyc_thinkBody.scrollHeight;
          liangChatScroll();
        }else if(lyc_evt==='answer' && lyc_obj.text){
          if(!lyc_thinkDone){
            lyc_thinkDone=true;
            const lyc_secs=Math.max(1,Math.round((Date.now()-lyc_thinkStart)/1000));
            if(lyc_reasoningText){
              lyc_thinkSummary.textContent='已思考 '+lyc_secs+' 秒';
              lyc_details.open=false;
            }else{
              lyc_details.hidden=true;
            }
            liangAskStatus(lyc_statusHint || 'AI 导购正在回复…');
          }
          lyc_answerText+=lyc_obj.text;
          lyc_ansBox.replaceChildren(liangFormatSummary(lyc_answerText));
          liangChatScroll();
        }else if(lyc_evt==='done'){
          lyc_receivedDone=true;
          lyc_model=lyc_obj.model;
          if(!lyc_thinkDone){
            if(lyc_reasoningText){lyc_thinkSummary.textContent='已深度思考';lyc_details.open=false;}
            else lyc_details.hidden=true;
          }
          if(lyc_obj.model)lyc_modelEl.textContent='模型 · '+lyc_obj.model;
          liangAskStatus('已回复');
        }else if(lyc_evt==='error'){
          console.error('导购流式错误',lyc_obj);
          throw Error(lyc_obj.msg || 'AI 服务暂时不可用');
        }
      }
    }
    if(!lyc_receivedDone)throw Error('连接中断，未收到完整回复，请重试');
  }catch(lyc_err){
    console.error('导购请求结束',lyc_err.name,lyc_err.message);
    if(lyc_err.name==='AbortError'){
      if(liangChatState.timedOut){
        liangAskStatus('AI 回复超时（120 秒），请重试');
        if(!lyc_answerText)lyc_ansBox.textContent='请求超时，未收到完整回复。';
        if(lyc_reasoningText){lyc_thinkSummary.textContent='思考超时';lyc_details.open=false;}
        else lyc_details.hidden=true;
      }else{
        liangAskStatus('已停止生成');
        if(lyc_reasoningText){lyc_thinkSummary.textContent='已停止思考';lyc_details.open=false;}
        else lyc_details.hidden=true;
        if(lyc_answerText)lyc_ansBox.append(liangNode('span','（已停止）','liang-stopped'));
        else lyc_ansBox.textContent='（已停止生成）';
      }
    }else{
      liangAskStatus(lyc_err.message);
      if(!lyc_reasoningText)lyc_details.hidden=true;
      else lyc_details.open=false;
      if(!lyc_answerText)lyc_ansBox.textContent=lyc_err.message;
    }
  }finally{
    console.log('导购流式响应',{productId: lyc_productId,model: lyc_model,reasoning:lyc_reasoningText,answer:lyc_answerText,complete:lyc_receivedDone});
    clearTimeout(lyc_timeoutId);
    liangChatState.controller=null;
    liangChatBusy(false);
  }
}

window.liangChatLoad=liangChatLoad;
window.liangChatSend=liangChatSend;

liangEl('Product').addEventListener('change',()=>liangChatLoad());
liangEl('ChatForm').onsubmit=lyc_e=>{
  lyc_e.preventDefault();
  liangChatSend(liangEl('Ask').value);
};
liangEl('Ask').onkeydown=lyc_e=>{
  if(lyc_e.key==='Enter'&&!lyc_e.shiftKey&&!lyc_e.isComposing&&lyc_e.keyCode!==229){
    lyc_e.preventDefault();
    liangEl('ChatForm').requestSubmit();
  }
};
liangEl('AskStop').onclick=()=>liangChatState.controller?.abort();
liangEl('AskClear').onclick=async()=>{
  if(liangChatState.controller)return;
  const lyc_productId=Number(liangEl('Product').value);
  if(!lyc_productId)return;
  if(!confirm('清空当前商品的 AI 导购对话记录？'))return;
  try{
    await liangApi('ask?productId='+lyc_productId,'DELETE');
    liangChatEmpty();
    liangAskStatus('已清空对话');
  }catch(lyc_err){
    liangAskStatus(lyc_err.message);
  }
};
document.querySelectorAll('#liangChips button').forEach(lyc_btn=>{
  lyc_btn.onclick=()=>liangChatSend(lyc_btn.textContent);
});
