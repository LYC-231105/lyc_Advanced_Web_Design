/* 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-12-10 | 大模型：GPT-6（Codex） */
/* lyc_0817 · 2026-12-10 17:20:05 · GPT-6（Codex） · 商家登录 —— 权限校验成功后再进入工作台。 */
const lyc_form=document.querySelector('#lyc_login_form');
lyc_form.addEventListener('submit',async lyc_event=>{
    lyc_event.preventDefault();
    const lyc_error=document.querySelector('#lyc_error'),lyc_button=lyc_form.querySelector('button');
    lyc_button.disabled=true;lyc_error.textContent='';
    try {
        await liangAPI('auth/merchant-login','POST',{phone:lyc_form.elements.account.value.trim(),password:lyc_form.elements.password.value});
        lyc_sessionChanged();location.replace('/merchant/');
    } catch(lyc_problem){lyc_error.textContent=lyc_problem.message;lyc_button.disabled=false;}
});
window.addEventListener('pageshow',lyc_event=>{if(lyc_event.persisted) location.reload();});
