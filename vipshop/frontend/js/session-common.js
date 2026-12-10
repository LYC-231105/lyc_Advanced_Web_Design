/* 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-12-10 | 大模型：GPT-6（Codex） */
/* lyc_0817 · 2026-12-10 17:20:05 · GPT-6（Codex） · 通用请求与显示 —— 两个入口仅共享文本转义、消息提示和接口调用。 */
function liangEscape(lyc_value) {
    return String(lyc_value == null ? "" : lyc_value).replace(/[&<>"']/g, function (lyc_c) {
        return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[lyc_c];
    });
}

function liangToast(lyc_msg, lyc_duration) {
    var lyc_el = document.querySelector(".liang-toast");
    if (!lyc_el) {
        lyc_el = document.createElement("div");
        lyc_el.className = "liang-toast";
        document.body.appendChild(lyc_el);
    }
    lyc_el.textContent = lyc_msg;
    /* 强制回流后再加类名，保证连续调用也有过渡效果 */
    void lyc_el.offsetWidth;
    lyc_el.classList.add("liang-show");
    clearTimeout(lyc_el._timer);
    lyc_el._timer = setTimeout(function () {
        lyc_el.classList.remove("liang-show");
    }, lyc_duration || 1600);
}

async function liangAPI(lyc_path, lyc_method='GET', lyc_body) {
    const lyc_res=await fetch('/api/'+lyc_path,{method:lyc_method,credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:lyc_body && JSON.stringify(lyc_body)});
    const lyc_packet=await lyc_res.json().catch(()=>({message:'请通过商城后端服务访问页面'}));
    if (!lyc_res.ok || lyc_packet.code!==0) throw Object.assign(Error(lyc_packet.msg || lyc_packet.message),{status:lyc_res.status});
    return lyc_packet.data;
}
/* lyc_0817 · 2026-12-10 17:20:05 · GPT-6（Codex） · 标签页会话同步 —— 登录退出后，已打开的页面重新经过服务器身份检查。 */
function lyc_sessionChanged(){ localStorage.setItem('lyc_session_change',crypto.randomUUID()); }
window.addEventListener('storage',lyc_event=>{if(lyc_event.key==='lyc_session_change') location.reload();});

/* lyc_0817 · 2026-12-10 17:42:00 · GPT-6（Codex） · 版本检查 —— 页面可见时检查，网络恢复后继续，避免重复加载整份数据。 */
function lyc_watchVersions(lyc_path,lyc_update){
    let lyc_previous,lyc_checking=false;
    async function lyc_check(){
        if (document.hidden || lyc_checking) return;
        lyc_checking=true;
        try {
            const lyc_next=await liangAPI(lyc_path);
            if (lyc_previous) await lyc_update(lyc_previous,lyc_next);
            lyc_previous=lyc_next;
        } catch(lyc_error){
            if (lyc_error.status===401 || lyc_error.status===403) location.reload();
            else console.error('同步检查失败',lyc_error.message);
        } finally {lyc_checking=false;}
    }
    lyc_check();
    setInterval(lyc_check,3000);
    document.addEventListener('visibilitychange',lyc_check);
    window.addEventListener('focus',lyc_check);
}
