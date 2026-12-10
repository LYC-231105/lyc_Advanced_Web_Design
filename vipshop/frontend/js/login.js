/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-10 | 模型：DeepSeek-V4.1-Flash */
/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 账号表单：注册和登录共享校验，身份由服务器决定。 */
/* lyc_0817 · 2026-12-10 13:40:00 · DeepSeek-V4.1-Flash · 账号规则 —— 登录接受 11 位手机号或 root（唯一管理员）；注册只接受手机号，root 为保留账号。 */
/* lyc_0817 · 2026-12-10 13:52:00 · DeepSeek-V4.1-Flash · 登录回跳 —— 支持页面守卫传入的 next（仓库内相对路径），登录后原路返回。 */
const liangQs = new URLSearchParams(location.search);
const liangRegister = location.pathname.endsWith('/register.html');
/* 只接受「本站相对路径 + .html」形式，挡住 //evil.com 与 http(s):// 这类站外跳转 */
const liangNextRaw = liangQs.get('next') || '';
const liangNext = /^[\w\-./]+\.html(\?[\w%&=.\-]*)?$/.test(liangNextRaw) && liangNextRaw.indexOf('//') < 0 ? liangNextRaw : '';
for (const btn of document.querySelectorAll('[data-tab]')) btn.onclick = () => location.assign(btn.dataset.tab + '.html' + (liangNext ? '?next=' + encodeURIComponent(liangNext) : ''));
const liangForm = document.getElementById('liangLoginForm'), liangErr = document.getElementById('liangErr');
/* 被守卫拦下来的用户，一进登录页就能知道「是为了继续刚才的操作」 */
if (liangNext) liangErr.textContent = '请先登录（或注册）后继续操作';
liangForm.onsubmit = async lyc_e => {
  lyc_e.preventDefault();
  const lyc_phone = document.getElementById('liangPhone').value.trim(), lyc_password = document.getElementById('liangPwd').value;
  const lyc_isPhone = /^1[3-9]\d{9}$/.test(lyc_phone), lyc_isRoot = !liangRegister && lyc_phone === 'root';
  if (!(lyc_isPhone || lyc_isRoot) || lyc_password.length < 6 || lyc_password.length > 64) { liangErr.textContent = liangRegister ? '请输入正确的11位手机号和6至64位密码' : '请输入11位手机号（或 root 管理员账号）和6至64位密码'; return; }
  if (!document.getElementById('liangAgree').checked) { liangErr.textContent = '请先同意服务条款'; return; }
  const lyc_btn = document.getElementById('liangSubmitBtn'); lyc_btn.disabled = true; liangErr.textContent = '';
  try {
    const lyc_result = await liangAPI('auth/' + (liangRegister ? 'register' : 'login'), 'POST', { phone: lyc_phone, password: lyc_password });
    sessionStorage.setItem('liang_token', lyc_result.token);
    /* lyc_0817 · 2026-12-10 13:52:00 · DeepSeek-V4.1-Flash · 登录成功先落用户缓存，否则页面守卫会把刚登录的人又弹回登录页 */
    await liangCurrentUser();
    /* 有 next 就回到原来被打断的页面，否则按角色落到后台或个人中心 */
    const lyc_target = liangNext || (lyc_result.user.role === 'admin' ? 'admin.html' : 'profile.html');
    location.replace(lyc_target);
  } catch (lyc_e) { liangErr.textContent = lyc_e.message; } finally { lyc_btn.disabled = false; }
};
