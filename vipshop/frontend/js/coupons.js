/* 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-12-07 | 大模型：GPT-6（Codex） */
await lyc_ready;
/* lyc_0817 · 2026-12-07 17:20:00 · GPT-6（Codex） · 领券和签到，个人中心共享账号领券数量。 */
(() => {
    const lyc_key = 'lyc_claimed_coupons';
    const lyc_today = () => new Date().toLocaleDateString('sv-SE');
    function lyc_refresh() {
        document.querySelectorAll('[data-lyc-asset]').forEach(lyc_el=>lyc_el.textContent=lyc_memberData.assets[lyc_el.dataset.lycAsset]);
        const lyc_claimed = liangReadList(lyc_key);
        document.querySelectorAll('[data-lyc-coupons]').forEach(lyc_el => lyc_el.textContent = lyc_claimed.length);
        document.querySelectorAll('[data-claim]').forEach(lyc_el => {
            if (lyc_claimed.includes(lyc_el.dataset.claim)) { lyc_el.textContent = '已领取'; lyc_el.disabled = true; }
        });
        const lyc_sign = document.querySelector('[data-sign]');
        if (lyc_sign && lyc_memberData.state.lyc_sign_day === lyc_today()) { lyc_sign.textContent = '今日已签到'; lyc_sign.disabled = true; }
        const lyc_favorites = document.querySelector('[data-lyc-asset-favs]');
        if (lyc_favorites) lyc_favorites.textContent = liangReadList('lyc_saved_products').length;
    }
    document.querySelector('.lyc_couponbody')?.addEventListener('click', async lyc_event => {
        const lyc_button = lyc_event.target.closest('button');
        if (!lyc_button) return;
        /* lyc_0817 · 2026-12-10 13:52:00 · DeepSeek-V4.1-Flash · 领券与签到属于个人数据，未登录先登录 */
        if (typeof LiangAuth !== 'undefined' && !LiangAuth.require('请先登录后再领券')) return;
        if (lyc_button.dataset.claim) await lyc_saveValue(lyc_key,([...new Set([...liangReadList(lyc_key),lyc_button.dataset.claim])]));
        if (lyc_button.hasAttribute('data-sign')) await lyc_saveValue('lyc_sign_day',lyc_today());
        lyc_refresh();
    });
    const lyc_gifts = document.getElementById('lyc_gifts');
    if (lyc_gifts) liangAPI('shop/products').then(lyc_result => {
        lyc_gifts.innerHTML = lyc_result.filter(lyc_item=>lyc_item.category==='运动').slice(0,4).map(lyc_item=>`<a href="detail.html?id=${Number(lyc_item.id)}"><img src="${liangEscape(lyc_item.img)}" alt=""><span>${liangEscape(lyc_item.brand)}<small>¥${Number(lyc_item.price)}</small></span></a>`).join('');
    }).catch(lyc_error=>console.error('品牌商品读取失败',lyc_error));
    window.addEventListener('pageshow',lyc_refresh); lyc_refresh();
})();
