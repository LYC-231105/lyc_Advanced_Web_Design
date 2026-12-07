/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 账号表单：注册和登录共享校验，身份由服务器决定。 */
const liangRegister=location.pathname.endsWith('/register.html'),liangNext=new URLSearchParams(location.search).get('next')==='admin';
for(const btn of document.querySelectorAll('[data-tab]'))btn.onclick=()=>location.assign(btn.dataset.tab+'.html'+(liangNext?'?next=admin':''));
const liangForm=document.getElementById('liangLoginForm'),liangErr=document.getElementById('liangErr');
liangForm.onsubmit=async lyc_e=>{
 lyc_e.preventDefault();const lyc_phone=document.getElementById('liangPhone').value.trim(),lyc_password=document.getElementById('liangPwd').value;
 if(!/^1[3-9]\d{9}$/.test(lyc_phone)||lyc_password.length<6||lyc_password.length>64){liangErr.textContent='请输入正确的11位手机号和6至64位密码';return;}
 if(!document.getElementById('liangAgree').checked){liangErr.textContent='请先同意服务条款';return;}
 const lyc_btn=document.getElementById('liangSubmitBtn');lyc_btn.disabled=true;liangErr.textContent='';
 try{const lyc_result=await liangAPI('auth/'+(liangRegister?'register':'login'),'POST',{phone: lyc_phone,password: lyc_password});sessionStorage.setItem('liang_token',lyc_result.token);
 location.replace(liangNext&&lyc_result.user.role==='admin'?'admin.html':'profile.html');}catch(lyc_e){liangErr.textContent=lyc_e.message;}finally{lyc_btn.disabled=false;}
};
