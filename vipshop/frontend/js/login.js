/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-10 | 模型：DeepSeek-V4.1-Flash */
/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 账号表单：注册和登录共享校验，身份由服务器决定。 */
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
  if (lyc_phone==='root') {liangErr.textContent='管理员请使用商家登录入口';return;}
  if (!/^1[3-9]\d{9}$/.test(lyc_phone) || lyc_password.length<6 || lyc_password.length>64) {liangErr.textContent='请输入正确的11位手机号和6至64位密码';return;}
  if (!document.getElementById('liangAgree').checked) { liangErr.textContent = '请先同意服务条款'; return; }
  const lyc_btn = document.getElementById('liangSubmitBtn'); lyc_btn.disabled = true; liangErr.textContent = '';
  try {
    await liangAPI('auth/' + (liangRegister ? 'register' : 'login'), 'POST', { phone: lyc_phone, password: lyc_password });
    lyc_sessionChanged();
    const lyc_target = (/admin(?:\.html)?(?:\?|$)/i.test(liangNext) ? 'profile.html' : liangNext || 'profile.html');
    location.replace(lyc_target);
  } catch (lyc_e) { liangErr.textContent = lyc_e.message; } finally { lyc_btn.disabled = false; }
};
