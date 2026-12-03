/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 账号表单：注册和登录共享校验，身份由服务器决定。 */
const liangRegister=location.pathname.endsWith('/register.html'),liangNext=new URLSearchParams(location.search).get('next')==='admin';
for(const btn of document.querySelectorAll('[data-tab]'))btn.onclick=()=>location.assign(btn.dataset.tab+'.html'+(liangNext?'?next=admin':''));
const liangForm=document.getElementById('liangLoginForm'),liangErr=document.getElementById('liangErr');
liangForm.onsubmit=async e=>{
 e.preventDefault();const phone=document.getElementById('liangPhone').value.trim(),password=document.getElementById('liangPwd').value;
 if(!/^1[3-9]\d{9}$/.test(phone)||password.length<8||password.length>64){liangErr.textContent='请输入正确的11位手机号和8至64位密码';return;}
 if(!document.getElementById('liangAgree').checked){liangErr.textContent='请先同意服务条款';return;}
 const btn=document.getElementById('liangSubmitBtn');btn.disabled=true;liangErr.textContent='';
 try{const result=await liangAPI('auth/'+(liangRegister?'register':'login'),'POST',{phone,password});sessionStorage.setItem('liang_token',result.token);
 location.replace(liangNext&&result.user.role==='admin'?'admin.html':'profile.html');}catch(e){liangErr.textContent=e.message;}finally{btn.disabled=false;}
};
