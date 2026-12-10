/* 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-12-07 | 大模型：GPT-6（Codex） */
/* lyc_0817 · 2026-12-07 17:20:00 · GPT-6（Codex） · 设置分组、偏好开关及资料编辑入口。 */
(() => {
    const lyc_menu = document.getElementById('lyc_settings_menu');
    const lyc_edit = new URLSearchParams(location.search).get('edit');
    const lyc_groups = [
        [['个人资料管理','profile'],['后台管理','admin']], [['收货地址','address'],['账户与安全','profile']], [['支付服务设置','本商城使用模拟结算，可在订单中心查看记录。']], [['消息推送设置','messages']],
        [['截屏分享',true],['我的桌面组件','可通过浏览器菜单将商城添加到主屏幕。'],['深浅外观切换',['浅色','跟随系统']],['模式切换',['时尚版','标准版']],['个性皮肤','商城使用年度特卖主题。'],['省流量流畅版',false],['清除缓存','clear'],['底部tab按键震动',true],['WLAN信号弱使用移动网络改善浏览体验',true]],
        [['直播设置','直播与媒体偏好保存在当前浏览器。'],['列表视频自动播放',['移动网络和WiFi','仅WiFi','关闭']],['商品详情打开视频时默认静音',true]],
        [['隐私设置','个人资料可在账户设置中查看和修改。'],['个人信息收集和使用清单','会员资料包含手机号、昵称、头像与收货地址。'],['个人信息第三方共享清单','AI 导购会提交你输入的问题。'],['隐私政策摘要','购物车、收藏和浏览足迹保存在当前浏览器。'],['APP版本','课程网页版'],['关于唯品会','移动端特卖商城 · 高级网页设计课程项目']]
    ];
    let lyc_prefs = {};
    try { lyc_prefs = JSON.parse(localStorage.getItem('lyc_preferences') || '{}') || {}; } catch {}
    function lyc_row([lyc_label,lyc_value]) {
        const lyc_href = {admin:'admin.html',profile:'settings.html?edit=profile',address:'settings.html?edit=address',messages:'messages.html'}[lyc_value];
        if (lyc_href) return `<a href="${lyc_href}"${lyc_value === 'admin' ? ' data-lyc-admin' : ''}>${lyc_label}<i>›</i></a>`;
        if (typeof lyc_value === 'boolean') return `<label>${lyc_label}<input data-pref="${lyc_label}" type="checkbox" ${lyc_prefs[lyc_label] ?? lyc_value ? 'checked' : ''}></label>`;
        return `<button type="button" data-label="${lyc_label}">${lyc_label}<i>${Array.isArray(lyc_value) ? liangEscape(lyc_prefs[lyc_label] || lyc_value[0]) + '　' : ''}›</i></button>`;
    }
    function lyc_draw() {
        lyc_menu.innerHTML = `<a class="lyc_memberrow" href="settings.html?edit=profile"><img src="img/member-avatar.webp" alt=""><span><b data-lyc-member>唯品会会员</b><small>白银会员</small></span><i>查看个人资料　›</i></a>` + lyc_groups.map(lyc_group=>`<div class="lyc_prefgroup">${lyc_group.map(lyc_row).join('')}</div>`).join('');
        lyc_syncAdmin();
    }
    /* lyc_0817 · 2026-12-10 15:05:00 · DeepSeek-V4.1-Flash · 后台入口分角色 —— 普通用户登录后隐藏「后台管理」，只有 root 管理员可见，登录状态刷新时同步 */
    function lyc_syncAdmin() {
        const lyc_admin = lyc_menu.querySelector('[data-lyc-admin]');
        if (lyc_admin) lyc_admin.style.display = (typeof LiangAuth !== 'undefined' && LiangAuth.isAdmin()) ? '' : 'none';
    }
    document.addEventListener('liang:user', lyc_syncAdmin);
    lyc_draw();
    lyc_menu.hidden = Boolean(lyc_edit);
    document.getElementById('lyc_edit_profile').hidden = !lyc_edit;
    if (lyc_edit) { document.querySelector('.liang-header-title').textContent = lyc_edit === 'address' ? '收货地址' : '个人资料'; if (lyc_edit==='address') document.getElementById('liangAddress').focus(); }
    const lyc_logout = document.getElementById('liangLogout');
    if (!LiangUser.read() && !sessionStorage.getItem('liang_token')) { lyc_logout.href='login.html'; lyc_logout.textContent='登录 / 注册'; }
    lyc_menu.addEventListener('change',lyc_event=>{ const lyc_pref=lyc_event.target.dataset.pref; if(lyc_pref){lyc_prefs[lyc_pref]=lyc_event.target.checked;localStorage.setItem('lyc_preferences',JSON.stringify(lyc_prefs));} });
    lyc_menu.addEventListener('click',lyc_event=>{
        const lyc_button=lyc_event.target.closest('button[data-label]'); if(!lyc_button)return;
        const lyc_label=lyc_button.dataset.label;
        const [,lyc_value]=lyc_groups.flat().find(lyc_row=>lyc_row[0]===lyc_label);
        if(Array.isArray(lyc_value)){const lyc_next=lyc_value[(lyc_value.indexOf(lyc_prefs[lyc_label]||lyc_value[0])+1)%lyc_value.length];lyc_prefs[lyc_label]=lyc_next;localStorage.setItem('lyc_preferences',JSON.stringify(lyc_prefs));lyc_button.querySelector('i').textContent=lyc_next+'　›';}
        else if(lyc_value==='clear'){if(confirm('清除本机浏览足迹？')){localStorage.removeItem('lyc_viewed_products');liangToast('浏览足迹已清除');}}
        else liangToast(lyc_value,3000);
    });
})();
