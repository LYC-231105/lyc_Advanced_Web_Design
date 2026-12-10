/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 评价分析交互 —— 商品选择、真实分析、取消与历史管理。 */
'use strict';
const liangEl=lyc_id=>document.getElementById('liang'+lyc_id);
const liangState={session:null,controller:null,products:[],comments:[],version:0};
const liangOwnerKey='liangReviewOwner';
let liangOwner=localStorage.getItem(liangOwnerKey);
if(!liangOwner){liangOwner=crypto.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/[x8]/g,lyc_c=>(lyc_c==='8'?8:Math.floor(Math.random()*16)).toString(16));localStorage.setItem(liangOwnerKey,liangOwner);}
function liangNode(lyc_tag,lyc_text,lyc_cls){const lyc_el=document.createElement(lyc_tag);lyc_el.textContent=lyc_text;if(lyc_cls)lyc_el.className=lyc_cls;return lyc_el;}
function liangButton(lyc_parent,lyc_text,lyc_fn){const lyc_el=liangNode('button',lyc_text);lyc_el.type='button';lyc_el.onclick=()=>Promise.resolve(lyc_fn()).catch(lyc_e=>liangStatus(lyc_e.message));lyc_parent.append(lyc_el);}
function liangStatus(lyc_msg){liangEl('Status').textContent=lyc_msg;}
async function liangApi(lyc_path,lyc_method='GET',lyc_body,lyc_signal){
  console.log('前端请求',lyc_method,lyc_path,lyc_body || '');
  let lyc_res;
  try{lyc_res=await fetch('/api/ai/'+lyc_path,{method: lyc_method,headers:{'X-Session-Owner':liangOwner,'Content-Type':'application/json'},body:lyc_body && JSON.stringify(lyc_body),signal: lyc_signal});}
  catch(lyc_e){if(lyc_e.name==='AbortError')throw lyc_e; throw Error('无法连接实验服务，请检查网络和服务状态。');}
  if(!lyc_res.headers.get('content-type')?.includes('application/json'))throw Error('请启动 vipshop 实验服务后，从本机入口打开。');
  const lyc_data=await lyc_res.json();console.log('前端响应',lyc_data);
  if(!lyc_res.ok || lyc_data.code!==0)throw Error(lyc_data.msg || '请求失败');
  return lyc_data.data;
}
/* lyc_0817 · 2026-11-30 18:05:00 · Claude Opus 5.5 · 标签切换 —— 在评价分析与 AI 导购问答间切换。 */
function liangSwitchTab(lyc_tab){
  const lyc_isChat=lyc_tab==='chat';
  liangEl('PaneReview').hidden=lyc_isChat;
  liangEl('PaneChat').hidden=!lyc_isChat;
  document.querySelectorAll('#liangTabs button[data-tab]').forEach(lyc_btn=>{
    const lyc_active=lyc_btn.dataset.tab===(lyc_isChat?'chat':'review');
    lyc_btn.classList.toggle('liang-tab-active',lyc_active);
    lyc_btn.setAttribute('aria-selected',lyc_active?'true':'false');
  });
}
document.querySelectorAll('#liangTabs button[data-tab]').forEach(lyc_btn=>{
  lyc_btn.onclick=()=>liangSwitchTab(lyc_btn.dataset.tab);
});
/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 选取样例 —— 当前商品没有评价时仍可手动输入。 */
function liangChoose(){
  const lyc_id=Number(liangEl('Product').value);
  const lyc_product=liangState.products.find(lyc_p=>lyc_p.id===lyc_id);
  if(!lyc_product){liangEl('Send').disabled=true;liangStatus('当前商品目录为空');return;}
  liangEl('Photo').src='../'+lyc_product.img;
  liangEl('Content').value='';
  const lyc_box=liangEl('Samples');lyc_box.replaceChildren();
  liangState.comments.filter(lyc_c=>lyc_c.productId===lyc_id).forEach(lyc_c=>{
    const lyc_chars=Array.from(lyc_c.content);
    const lyc_label='★'+lyc_c.stars+' '+lyc_chars.slice(0,10).join('')+(lyc_chars.length>10?'…':'');
    liangButton(lyc_box,lyc_label,()=>{liangEl('Content').value=lyc_c.content;});
  });
}
function liangBusy(lyc_on){
  for(const lyc_id of ['Product','Content','Send','New'])liangEl(lyc_id).disabled=lyc_on;
  for(const lyc_b of document.querySelectorAll('#liangList button,#liangSamples button'))lyc_b.disabled=lyc_on;
  liangEl('Cancel').hidden=!lyc_on;
}
/* lyc_0817 · 2026-11-30 15:15:00 · gpt-6.2-astra · 摘要排版 —— 仅用文本节点呈现 Markdown 强调、行内代码和围栏代码块。 */
function liangFormatSummary(lyc_text){
  const lyc_box=liangNode('div','');
  lyc_text.split(/^`{3}[^\n]*$/m).forEach((lyc_part,lyc_index)=>{
    if(lyc_index%2){
      const lyc_pre=liangNode('pre','');
      lyc_pre.append(liangNode('code',lyc_part.replace(/^\r?\n|\r?\n$/g,'')));
      lyc_box.append(lyc_pre);
      return;
    }
    for(const lyc_line of lyc_part.split(/\r?\n/).filter(Boolean)){
      const lyc_p=liangNode('p','');
      for(const lyc_token of lyc_line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g)){
        if(lyc_token.startsWith('**') && lyc_token.endsWith('**'))lyc_p.append(liangNode('strong',lyc_token.slice(2,-2)));
        else if(lyc_token.startsWith('`') && lyc_token.endsWith('`'))lyc_p.append(liangNode('code',lyc_token.slice(1,-1)));
        else if(lyc_token.startsWith('*') && lyc_token.endsWith('*'))lyc_p.append(liangNode('em',lyc_token.slice(1,-1)));
        else lyc_p.append(document.createTextNode(lyc_token));
      }
      lyc_box.append(lyc_p);
    }
  });
  return lyc_box;
}
/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 渲染结果 —— 文本节点展示摘要、结构化字段和 JSON 代码块。 */
function liangRender(lyc_row){
  const lyc_r=lyc_row.result,lyc_article=liangNode('article','');
  const lyc_product=liangState.products.find(lyc_p=>lyc_p.id===(lyc_row.product_id || lyc_row.productId));
  lyc_article.append(liangNode('small',lyc_product?.name || '商品评价'),liangNode('p',lyc_row.content,'liang-user'));
  if(!/[\p{L}\p{Extended_Pictographic}]/u.test(lyc_row.content)){
    lyc_article.append(liangNode('p','这条历史输入缺少商品使用感受。'));
    liangEl('Output').append(lyc_article);
    return;
  }
  const lyc_reply=liangNode('div','','liang-result');
  lyc_reply.append(liangNode('strong',({positive:'正向评价',neutral:'中性评价',negative:'负向评价'})[lyc_r.sentiment]),
    liangFormatSummary(lyc_r.summary),liangNode('p','关注点 · '+(lyc_r.aspects.join('、') || '无明确关注点')),
    liangNode('p','实体 · '+(lyc_r.entities.map(lyc_e=>lyc_e.name).join('、') || '无明确实体')),
    liangNode('small','置信度 '+Math.round(100*lyc_r.confidence)+'% · '+(lyc_r.need_review?'建议人工复核':'无需复核')));
  lyc_article.append(lyc_reply,liangNode('small','模型 · '+lyc_row.model));
  const lyc_details=liangNode('details',''),lyc_pre=liangNode('pre','');
  lyc_pre.append(liangNode('code',JSON.stringify(lyc_r,null,2)));lyc_details.append(liangNode('summary','查看结构化 JSON'),lyc_pre);lyc_article.append(lyc_details);
  liangEl('Output').append(lyc_article);
}
async function liangHistory(){
 const lyc_rows=await liangApi('sessions'),lyc_box=liangEl('List');lyc_box.replaceChildren();
 if(!lyc_rows.length)lyc_box.append(liangNode('small','完成一次分析后，可在这里重新查看。'));
 lyc_rows.forEach(lyc_s=>{
  const lyc_row=liangNode('div','','liang-history-row');lyc_box.append(lyc_row);
  liangButton(lyc_row,lyc_s.title,async()=>{const lyc_token=++liangState.version;const lyc_history=await liangApi('sessions/'+lyc_s.id);if(lyc_token!==liangState.version)return;liangState.session=lyc_s.id;liangEl('Output').replaceChildren();lyc_history.forEach(liangRender);liangStatus('正在查看：'+lyc_s.title);});
  liangButton(lyc_row,'改名',async()=>{const lyc_title=prompt('输入会话名称',lyc_s.title);if(!lyc_title?.trim())return;await liangApi('sessions/'+lyc_s.id,'PATCH',{title: lyc_title});await liangHistory();});
  liangButton(lyc_row,'删除',async()=>{if(!confirm('删除此会话和其中的分析记录？'))return;await liangApi('sessions/'+lyc_s.id,'DELETE');++liangState.version;if(liangState.session===lyc_s.id){liangState.session=null;liangEl('Output').replaceChildren();}await liangHistory();liangStatus('已删除会话');});
 });
}
/* lyc_0817 · 2026-11-30 18:05:00 · Claude Opus 5.5 · 发送、转导购与取消 —— 提问自动转 AI 导购，计时与 60 秒前端超时保护。 */
liangEl('Form').onsubmit=async lyc_e=>{
 lyc_e.preventDefault();if(liangState.controller)return;
 /* lyc_0817 · 2026-12-10 13:52:00 · DeepSeek-V4.1-Flash · AI 分析按会话记账，未登录先登录 */
 if(typeof LiangAuth!=='undefined' && !LiangAuth.require('请先登录后再使用 AI 评价分析'))return;
 const lyc_content=liangEl('Content').value.trim(),lyc_productId=Number(liangEl('Product').value);
 if(!lyc_content){liangStatus('请输入评价原文');return;}
 if(/[?？]\s*$/.test(lyc_content) || /(多少钱|什么价|怎么样|好不好|能不能|可以吗|有没有|吗$)/.test(lyc_content)){
   liangSwitchTab('chat');
   if(liangEl('Ask'))liangEl('Ask').value=lyc_content;
   const lyc_notice='这是商品提问，已转给 AI 导购回答';
   liangStatus(lyc_notice);
   if(typeof window.liangChatSend==='function')window.liangChatSend(lyc_content,lyc_notice);
   return;
 }
 if(!/[\p{L}\p{Extended_Pictographic}]/u.test(lyc_content)){
   liangStatus('请写一点商品使用感受，例如“穿起来有点紧”。');liangEl('Content').focus();return;
 }
 ++liangState.version;
 const lyc_ctl=new AbortController();liangState.controller=lyc_ctl;liangBusy(true);
 let lyc_sec=0,lyc_timedOut=false;
 liangStatus('AI 正在分析评价…已用 0 秒');
 const lyc_tick=setInterval(()=>{++lyc_sec;liangStatus('AI 正在分析评价…已用 '+lyc_sec+' 秒');},1000);
 const lyc_timer=setTimeout(()=>{lyc_timedOut=true;lyc_ctl.abort();},60000);
 try{const lyc_data=await liangApi('chat','POST',{productId: lyc_productId,content: lyc_content,sessionId:liangState.session},lyc_ctl.signal);
  lyc_data.traces.forEach(lyc_t=>console.log(lyc_t.label,JSON.stringify(lyc_t.data,null,2)));
  liangState.session=lyc_data.sessionId;liangRender({...lyc_data,content: lyc_content,productId: lyc_productId});liangStatus('已保存分析结果');await liangHistory();
 }catch(lyc_err){
  liangStatus(lyc_err.name==='AbortError'?(lyc_timedOut?'分析超时（60 秒），请稍后重试':'已取消本次分析'):lyc_err.message);
 }
 finally{clearInterval(lyc_tick);clearTimeout(lyc_timer);liangState.controller=null;liangBusy(false);}
};
liangEl('Content').onkeydown=lyc_e=>{if(lyc_e.key==='Enter'&&!lyc_e.shiftKey&&!lyc_e.isComposing&&lyc_e.keyCode!==229){lyc_e.preventDefault();liangEl('Form').requestSubmit();}};
liangEl('Cancel').onclick=()=>liangState.controller?.abort();
liangEl('Product').onchange=liangChoose;
liangEl('New').onclick=()=>{++liangState.version;liangState.session=null;liangEl('Output').replaceChildren();liangEl('Content').value='';liangStatus('新会话将在首次分析后保存');liangEl('Content').focus();};
async function liangInit(){
 const lyc_qs=new URLSearchParams(location.search);
 /* lyc_0817 · 2026-12-03 15:34:43 · GPT-5（Codex） · 返回来源商品：保留进入时的商品编号，不受标签或下拉选择影响。 */
 const liangOriginId=lyc_qs.get('id');
 if(!liangOriginId && lyc_qs.get('from')==='messages'){liangEl('Back').href='../messages.html';liangEl('Back').textContent='‹ 返回消息列表';}
 if(/^[1-9]\d*$/.test(liangOriginId)){
   liangEl('Back').href='../detail.html?id='+liangOriginId;
   liangEl('Back').textContent='‹ 返回商品详情';
   /* lyc_0817 · 2026-12-03 15:40:00 · GPT-5（Codex） · 原路返回：退回已有详情记录，不再叠加详情与导购页面。 */
   liangEl('Back').addEventListener('click',function(lyc_e){
     if(lyc_e.button!==0 || lyc_e.ctrlKey || lyc_e.metaKey || lyc_e.shiftKey || lyc_e.altKey)return;
     lyc_e.preventDefault();
     const lyc_target=new URL(this.href);
     const lyc_source=document.referrer ? new URL(document.referrer) : null;
     if(lyc_source && lyc_source.origin===lyc_target.origin && lyc_source.pathname===lyc_target.pathname &&
        (lyc_source.searchParams.get('id') || '1')===liangOriginId && history.length>1){history.back();}
     else{location.replace(lyc_target.href);}
   });
 }
 document.querySelector('a[href="#liangHistory"]').addEventListener('click',function(lyc_e){
   lyc_e.preventDefault();liangSwitchTab('review');liangEl('History').scrollIntoView();
 });
 if(lyc_qs.get('tab')==='chat' || location.hash==='#liangChat')liangSwitchTab('chat');
 if(location.protocol==='file:'){liangEl('Local').hidden=false;liangEl('Send').disabled=true;liangStatus('请通过本机实验服务运行 AI 分析。');if(typeof window.liangChatLoad==='function')window.liangChatLoad();return;}
 /* lyc_0817 · 2026-11-30 18:33:41 · gpt-6.2-sol · 商品数据 —— 记录评价分析页使用的本地数据请求。 */
 const [lyc_products,lyc_comments]=await Promise.all(['products','comments'].map(async lyc_name=>{
   const lyc_url='/api/shop/'+lyc_name;
   console.log('商城数据请求','GET',lyc_url);
   try{
     const lyc_res=await fetch(lyc_url);
     const lyc_data=await lyc_res.json();
     console.log('商城数据响应',lyc_url,lyc_res.status,lyc_data);
     if(!lyc_res.ok)throw Error('无法读取商城数据');
     return lyc_data.data;
   }catch(lyc_err){
     /* lyc_0817 · 2026-12-09 11:36:40 · DeepSeek-V4.1-Flash · 静态托管兜底 —— 无 /api 时改读 data/*.json。 */
     console.log('商城数据回退本地 JSON',lyc_url);
     return await liangAPI('shop/'+lyc_name);
   }
 }));
 liangState.products=LiangCatalog.merge(lyc_products);liangState.comments=lyc_comments;
 for(const lyc_p of liangState.products){const lyc_option=liangNode('option',lyc_p.name);lyc_option.value=lyc_p.id;liangEl('Product').append(lyc_option);}
 const lyc_id=Number(lyc_qs.get('id'));
 if(liangState.products.some(lyc_p=>lyc_p.id===lyc_id))liangEl('Product').value=lyc_id;
 liangChoose();
 if(typeof window.liangChatLoad==='function')window.liangChatLoad();
 await liangHistory();
}
liangInit().catch(lyc_e=>{liangStatus(lyc_e.message);liangEl('Local').hidden=false;liangEl('Local').href+=''+location.search;});
