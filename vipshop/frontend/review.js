/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 评价分析交互 —— 商品选择、真实分析、取消与历史管理。 */
'use strict';
const liangEl=id=>document.getElementById('liang'+id);
const liangState={session:null,controller:null,products:[],comments:[],version:0};
const liangOwnerKey='liangReviewOwner';
let liangOwner=localStorage.getItem(liangOwnerKey);
if(!liangOwner){liangOwner=crypto.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/[x8]/g,c=>(c==='8'?8:Math.floor(Math.random()*16)).toString(16));localStorage.setItem(liangOwnerKey,liangOwner);}
function liangNode(tag,text,cls){const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;}
function liangButton(parent,text,fn){const el=liangNode('button',text);el.type='button';el.onclick=()=>Promise.resolve(fn()).catch(e=>liangStatus(e.message));parent.append(el);}
function liangStatus(msg){liangEl('Status').textContent=msg;}
async function liangApi(path,method='GET',body,signal){
  console.log('前端请求',method,path,body || '');
  let res;
  try{res=await fetch('/api/ai/'+path,{method,headers:{'X-Session-Owner':liangOwner,'Content-Type':'application/json'},body:body && JSON.stringify(body),signal});}
  catch(e){if(e.name==='AbortError')throw e; throw Error('无法连接实验服务，请检查网络和服务状态。');}
  if(!res.headers.get('content-type')?.includes('application/json'))throw Error('请启动 vipshop 实验服务后，从本机入口打开。');
  const data=await res.json();console.log('前端响应',data);
  if(!res.ok || data.code!==0)throw Error(data.msg || '请求失败');
  return data.data;
}
/* lyc_0817 · 2026-11-30 18:05:00 · Claude Opus 5.5 · 标签切换 —— 在评价分析与 AI 导购问答间切换。 */
function liangSwitchTab(tab){
  const isChat=tab==='chat';
  liangEl('PaneReview').hidden=isChat;
  liangEl('PaneChat').hidden=!isChat;
  document.querySelectorAll('#liangTabs button[data-tab]').forEach(btn=>{
    const active=btn.dataset.tab===(isChat?'chat':'review');
    btn.classList.toggle('liang-tab-active',active);
    btn.setAttribute('aria-selected',active?'true':'false');
  });
}
document.querySelectorAll('#liangTabs button[data-tab]').forEach(btn=>{
  btn.onclick=()=>liangSwitchTab(btn.dataset.tab);
});
/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 选取样例 —— 当前商品没有评价时仍可手动输入。 */
function liangChoose(){
  const id=Number(liangEl('Product').value);
  const product=liangState.products.find(p=>p.id===id);
  if(!product){liangEl('Send').disabled=true;liangStatus('当前商品目录为空');return;}
  liangEl('Photo').src='../'+product.img;
  liangEl('Content').value='';
  const box=liangEl('Samples');box.replaceChildren();
  liangState.comments.filter(c=>c.productId===id).forEach(c=>{
    const chars=Array.from(c.content);
    const label='★'+c.stars+' '+chars.slice(0,10).join('')+(chars.length>10?'…':'');
    liangButton(box,label,()=>{liangEl('Content').value=c.content;});
  });
}
function liangBusy(on){
  for(const id of ['Product','Content','Send','New'])liangEl(id).disabled=on;
  for(const b of document.querySelectorAll('#liangList button,#liangSamples button'))b.disabled=on;
  liangEl('Cancel').hidden=!on;
}
/* lyc_0817 · 2026-11-30 15:15:00 · gpt-6.2-astra · 摘要排版 —— 仅用文本节点呈现 Markdown 强调、行内代码和围栏代码块。 */
function liangFormatSummary(text){
  const box=liangNode('div','');
  text.split(/^`{3}[^\n]*$/m).forEach((part,index)=>{
    if(index%2){
      const pre=liangNode('pre','');
      pre.append(liangNode('code',part.replace(/^\r?\n|\r?\n$/g,'')));
      box.append(pre);
      return;
    }
    for(const line of part.split(/\r?\n/).filter(Boolean)){
      const p=liangNode('p','');
      for(const token of line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g)){
        if(token.startsWith('**') && token.endsWith('**'))p.append(liangNode('strong',token.slice(2,-2)));
        else if(token.startsWith('`') && token.endsWith('`'))p.append(liangNode('code',token.slice(1,-1)));
        else if(token.startsWith('*') && token.endsWith('*'))p.append(liangNode('em',token.slice(1,-1)));
        else p.append(document.createTextNode(token));
      }
      box.append(p);
    }
  });
  return box;
}
/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 渲染结果 —— 文本节点展示摘要、结构化字段和 JSON 代码块。 */
function liangRender(row){
  const r=row.result,article=liangNode('article','');
  const product=liangState.products.find(p=>p.id===(row.product_id || row.productId));
  article.append(liangNode('small',product?.name || '商品评价'),liangNode('p',row.content,'liang-user'));
  if(!/[\p{L}\p{Extended_Pictographic}]/u.test(row.content)){
    article.append(liangNode('p','这条历史输入缺少商品使用感受。'));
    liangEl('Output').append(article);
    return;
  }
  const reply=liangNode('div','','liang-result');
  reply.append(liangNode('strong',({positive:'正向评价',neutral:'中性评价',negative:'负向评价'})[r.sentiment]),
    liangFormatSummary(r.summary),liangNode('p','关注点 · '+(r.aspects.join('、') || '无明确关注点')),
    liangNode('p','实体 · '+(r.entities.map(e=>e.name).join('、') || '无明确实体')),
    liangNode('small','置信度 '+Math.round(100*r.confidence)+'% · '+(r.need_review?'建议人工复核':'无需复核')));
  article.append(reply,liangNode('small','模型 · '+row.model));
  const details=liangNode('details',''),pre=liangNode('pre','');
  pre.append(liangNode('code',JSON.stringify(r,null,2)));details.append(liangNode('summary','查看结构化 JSON'),pre);article.append(details);
  liangEl('Output').append(article);
}
async function liangHistory(){
 const rows=await liangApi('sessions'),box=liangEl('List');box.replaceChildren();
 if(!rows.length)box.append(liangNode('small','完成一次分析后，可在这里重新查看。'));
 rows.forEach(s=>{
  const row=liangNode('div','','liang-history-row');box.append(row);
  liangButton(row,s.title,async()=>{const token=++liangState.version;const history=await liangApi('sessions/'+s.id);if(token!==liangState.version)return;liangState.session=s.id;liangEl('Output').replaceChildren();history.forEach(liangRender);liangStatus('正在查看：'+s.title);});
  liangButton(row,'改名',async()=>{const title=prompt('输入会话名称',s.title);if(!title?.trim())return;await liangApi('sessions/'+s.id,'PATCH',{title});await liangHistory();});
  liangButton(row,'删除',async()=>{if(!confirm('删除此会话和其中的分析记录？'))return;await liangApi('sessions/'+s.id,'DELETE');++liangState.version;if(liangState.session===s.id){liangState.session=null;liangEl('Output').replaceChildren();}await liangHistory();liangStatus('已删除会话');});
 });
}
/* lyc_0817 · 2026-11-30 18:05:00 · Claude Opus 5.5 · 发送、转导购与取消 —— 提问自动转 AI 导购，计时与 60 秒前端超时保护。 */
liangEl('Form').onsubmit=async e=>{
 e.preventDefault();if(liangState.controller)return;
 const content=liangEl('Content').value.trim(),productId=Number(liangEl('Product').value);
 if(!content){liangStatus('请输入评价原文');return;}
 if(/[?？]\s*$/.test(content) || /(多少钱|什么价|怎么样|好不好|能不能|可以吗|有没有|吗$)/.test(content)){
   liangSwitchTab('chat');
   if(liangEl('Ask'))liangEl('Ask').value=content;
   const notice='这是商品提问，已转给 AI 导购回答';
   liangStatus(notice);
   if(typeof window.liangChatSend==='function')window.liangChatSend(content,notice);
   return;
 }
 if(!/[\p{L}\p{Extended_Pictographic}]/u.test(content)){
   liangStatus('请写一点商品使用感受，例如“穿起来有点紧”。');liangEl('Content').focus();return;
 }
 ++liangState.version;
 const ctl=new AbortController();liangState.controller=ctl;liangBusy(true);
 let sec=0,timedOut=false;
 liangStatus('AI 正在分析评价…已用 0 秒');
 const tick=setInterval(()=>{++sec;liangStatus('AI 正在分析评价…已用 '+sec+' 秒');},1000);
 const timer=setTimeout(()=>{timedOut=true;ctl.abort();},60000);
 try{const data=await liangApi('chat','POST',{productId,content,sessionId:liangState.session},ctl.signal);
  data.traces.forEach(t=>console.log(t.label,JSON.stringify(t.data,null,2)));
  liangState.session=data.sessionId;liangRender({...data,content,productId});liangStatus('已保存分析结果');await liangHistory();
 }catch(err){
  liangStatus(err.name==='AbortError'?(timedOut?'分析超时（60 秒），请稍后重试':'已取消本次分析'):err.message);
 }
 finally{clearInterval(tick);clearTimeout(timer);liangState.controller=null;liangBusy(false);}
};
liangEl('Content').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();liangEl('Form').requestSubmit();}};
liangEl('Cancel').onclick=()=>liangState.controller?.abort();
liangEl('Product').onchange=liangChoose;
liangEl('New').onclick=()=>{++liangState.version;liangState.session=null;liangEl('Output').replaceChildren();liangEl('Content').value='';liangStatus('新会话将在首次分析后保存');liangEl('Content').focus();};
async function liangInit(){
 const qs=new URLSearchParams(location.search);
 /* lyc_0817 · 2026-12-03 15:34:43 · GPT-5（Codex） · 返回来源商品：保留进入时的商品编号，不受标签或下拉选择影响。 */
 const liangOriginId=qs.get('id');
 if(!liangOriginId && qs.get('from')==='messages'){liangEl('Back').href='../messages.html';liangEl('Back').textContent='‹ 返回消息列表';}
 if(/^[1-9]\d*$/.test(liangOriginId)){
   liangEl('Back').href='../detail.html?id='+liangOriginId;
   liangEl('Back').textContent='‹ 返回商品详情';
   /* lyc_0817 · 2026-12-03 15:40:00 · GPT-5（Codex） · 原路返回：退回已有详情记录，不再叠加详情与导购页面。 */
   liangEl('Back').addEventListener('click',function(e){
     if(e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
     e.preventDefault();
     const target=new URL(this.href);
     const source=document.referrer ? new URL(document.referrer) : null;
     if(source && source.origin===target.origin && source.pathname===target.pathname &&
        (source.searchParams.get('id') || '1')===liangOriginId && history.length>1){history.back();}
     else{location.replace(target.href);}
   });
 }
 document.querySelector('a[href="#liangHistory"]').addEventListener('click',function(e){
   e.preventDefault();liangSwitchTab('review');liangEl('History').scrollIntoView();
 });
 if(qs.get('tab')==='chat' || location.hash==='#liangChat')liangSwitchTab('chat');
 if(location.protocol==='file:'){liangEl('Local').hidden=false;liangEl('Send').disabled=true;liangStatus('请通过本机实验服务运行 AI 分析。');if(typeof window.liangChatLoad==='function')window.liangChatLoad();return;}
 /* lyc_0817 · 2026-11-30 18:33:41 · gpt-6.2-sol · 商品数据 —— 记录评价分析页使用的本地数据请求。 */
 const [products,comments]=await Promise.all(['products','comments'].map(async name=>{
   const url='../data/'+name+'.json';
   console.log('商城数据请求','GET',url);
   const res=await fetch(url);
   const data=await res.json();
   console.log('商城数据响应',url,res.status,data);
   if(!res.ok)throw Error('无法读取商城数据');
   return data.data;
 }));
 liangState.products=LiangCatalog.merge(products);liangState.comments=comments;
 for(const p of liangState.products){const option=liangNode('option',p.name);option.value=p.id;liangEl('Product').append(option);}
 const id=Number(qs.get('id'));
 if(liangState.products.some(p=>p.id===id))liangEl('Product').value=id;
 liangChoose();
 if(typeof window.liangChatLoad==='function')window.liangChatLoad();
 await liangHistory();
}
liangInit().catch(e=>{liangStatus(e.message);liangEl('Local').hidden=false;liangEl('Local').href+=''+location.search;});
