/* 姓名：lyc 梁钰承 | 学号：24001010817 | 时间：2026-12-07 | 大模型：GPT-6（Codex） */
await Promise.all([lyc_ready,LiangContent.loaded]);
(() => {
    const lyc_favoritesKey = 'lyc_saved_products';
    const lyc_historyKey = 'lyc_viewed_products';
    const lyc_readKey = 'lyc_notice_read';
    const lyc_saved = lyc_key => liangReadList(lyc_key).map(Number).filter(Number.isFinite);
    function lyc_remember(lyc_key, lyc_ids) {
        return lyc_saveValue(lyc_key,[...new Set(lyc_ids)].slice(0,200));
    }
    /* lyc_0817 · 2026-12-07 15:20:00 · GPT-6（Codex） · 商品收藏与浏览足迹 */
    const lyc_save = document.getElementById('lyc_save');
    const lyc_id = Number(new URLSearchParams(location.search).get('id') || 1);
    if (lyc_save) {
        function lyc_updateButton() {
            const lyc_on = lyc_saved(lyc_favoritesKey).includes(lyc_id);
            lyc_save.setAttribute('aria-pressed', String(lyc_on));
            lyc_save.lastElementChild.textContent = lyc_on ? '已收藏' : '收藏';
        }
        lyc_save.addEventListener('click', async () => {
            /* lyc_0817 · 2026-12-10 13:52:00 · DeepSeek-V4.1-Flash · 商品收藏属于个人数据，未登录先登录 */
            if (typeof LiangAuth !== 'undefined' && !LiangAuth.require('请先登录后再收藏')) return;
            const lyc_ids = lyc_saved(lyc_favoritesKey);
            await lyc_remember(lyc_favoritesKey, lyc_ids.includes(lyc_id) ? lyc_ids.filter(lyc_item => lyc_item !== lyc_id) : [lyc_id, ...lyc_ids]);
            lyc_updateButton();
        });
        lyc_updateButton();
        window.addEventListener('pageshow', lyc_updateButton);
    }
    /* lyc_0817 · 2026-12-07 15:20:00 · GPT-6（Codex） · 商品推荐、年度橱窗与收藏分类 */
    const lyc_feed = document.querySelector('[data-lyc-feed]');
    const lyc_showcase = document.querySelector('.lyc_showcase');
    const lyc_state = document.querySelector('.lyc_favstate');
    const lyc_params = new URLSearchParams(location.search);
    let lyc_view = lyc_params.get('view') || 'goods';
    let lyc_products = [];
    function lyc_card(lyc_item) {
        const lyc_name = liangEscape(lyc_item.name);
        const lyc_price = Number(lyc_item.price);
        return `<a class="lyc_product" href="detail.html?id=${Number(lyc_item.id)}"><div class="lyc_productphoto"><img loading="lazy" src="${liangEscape(lyc_item.img)}" alt="${lyc_name}"><i>特卖<br>大会</i></div><div class="lyc_productinfo"><p>${liangEscape(lyc_item.brand)} ${lyc_name}</p><strong>¥${lyc_price}</strong><em> 年度惊喜价</em> <del>¥${Number(lyc_item.marketPrice)}</del><small>自营特卖 · ${liangEscape(lyc_item.category)}</small></div></a>`;
    }
    /* lyc_0817 · 2026-12-07 16:00:00 · GPT-6（Codex） · 品牌订阅与穿搭收藏 */
    const lyc_brandsKey = 'lyc_brand_subscriptions';
    const lyc_looksKey = 'lyc_saved_looks';
    const lyc_looks = [0,1,2,3].map(lyc_i=>liangEscape(LiangContent.get('favorites.look'+lyc_i)));
    let lyc_onlySubscribed = false;
    const lyc_rail = document.querySelector('.lyc_brandrail');
    function lyc_empty(lyc_title, lyc_hint = '') {
        return `<span class="lyc_parcel" aria-hidden="true"><i>空</i></span><div><b>${lyc_title}</b>${lyc_hint ? `<small>${lyc_hint}</small>` : ''}</div>`;
    }
    function lyc_brands() {
        const lyc_groups = new Map();
        lyc_products.forEach(lyc_product => {
            if (!lyc_product.brand) return;
            if (!lyc_groups.has(lyc_product.brand)) lyc_groups.set(lyc_product.brand, []);
            lyc_groups.get(lyc_product.brand).push(lyc_product);
        });
        const lyc_names = [...lyc_groups.keys()].sort((lyc_a, lyc_b) => lyc_groups.get(lyc_b).length - lyc_groups.get(lyc_a).length);
        const lyc_following = liangReadList(lyc_brandsKey);
        const lyc_badge = lyc_name => `<span class="lyc_brandmark">${liangEscape(lyc_name.slice(0, 6))}</span>`;
        const lyc_toggle = (lyc_name, lyc_short) => {
            const lyc_on = lyc_following.includes(lyc_name);
            return `<button type="button" data-lyc-brand="${liangEscape(lyc_name)}" aria-label="${lyc_on?'取消订阅':'订阅'}${liangEscape(lyc_name)}" aria-pressed="${lyc_on}">${lyc_short ? `${lyc_badge(lyc_name)}<i>${lyc_on?'✓':'+'}</i><small>${liangEscape(lyc_name)}</small>` : (lyc_on?'已订阅':'订阅')}</button>`;
        };
        lyc_rail.innerHTML = `<button type="button" data-lyc-followed aria-pressed="${lyc_onlySubscribed}"><span class="lyc_brandmark">▦</span><small>全部订阅</small></button>` + lyc_names.slice(0,5).map(lyc_name => lyc_toggle(lyc_name,true)).join('');
        lyc_state.innerHTML = lyc_empty(lyc_following.length ? `已订阅 ${lyc_following.length} 个品牌` : '您还没有订阅任何品牌～','「订阅」喜欢的品牌，获取品牌最新动态');
        const lyc_visible = lyc_names.filter(lyc_name => !lyc_onlySubscribed || lyc_following.includes(lyc_name));
        lyc_feed.innerHTML = lyc_visible.map(lyc_name => {
            const lyc_tiles = lyc_groups.get(lyc_name).slice(0,3).map(lyc_product => `<a href="detail.html?id=${Number(lyc_product.id)}"><img loading="lazy" src="${liangEscape(lyc_product.img)}" alt="${liangEscape(lyc_product.name)}"><b>¥${Number(lyc_product.price)}</b><small>限量抢</small></a>`).join('');
            return `<article class="lyc_brandstory">${lyc_badge(lyc_name)}<div><header><strong>${liangEscape(lyc_name)}</strong><small>推荐 · 今天</small>${lyc_toggle(lyc_name,false)}</header><p><em>特卖大会</em> 精选超值好物，强势来袭！</p><div class="lyc_brandtiles">${lyc_tiles}</div></div></article>`;
        }).join('') || '<button type="button" data-lyc-followed>去看看推荐品牌 ›</button>';
    }
    function lyc_outfits() {
        const lyc_ids = lyc_saved(lyc_looksKey);
        lyc_state.innerHTML = `<div>${lyc_empty(lyc_ids.length ? `已收藏 ${lyc_ids.length} 套穿搭` : '还没有收藏穿搭哦，快去逛逛吧～')}</div><a data-lyc-browse href="favorites.html?view=discover">去逛穿搭</a>`;
        const lyc_outfit = lyc_i => `<article class="lyc_lookcard"><img loading="lazy" src="${liangEscape(LiangContent.get('favorites.photo'+lyc_i))}" alt="${lyc_looks[lyc_i]}"><div><span>${lyc_looks[lyc_i]}</span><button type="button" data-lyc-look="${lyc_i}" aria-label="收藏${lyc_looks[lyc_i]}" aria-pressed="${lyc_ids.includes(lyc_i)}"><img src="img/icons/collect.svg" alt=""></button></div></article>`;
        if (lyc_view === 'discover') {
            lyc_state.innerHTML = '<a href="favorites.html?view=looks">‹ 穿搭收藏</a><h1>逛穿搭</h1>';
            const lyc_style = ['男装','女装','男装','运动'];
            lyc_feed.innerHTML = lyc_looks.map((lyc_title, lyc_i) => {
                const lyc_matches = lyc_products.filter(lyc_item => lyc_item.category === lyc_style[lyc_i]);
                const lyc_start = lyc_i === 2 ? 3 : 0;
                return '<section class="lyc_style_story">' + lyc_outfit(lyc_i) + '<h2>搭配好物</h2><div class="lyc_style_goods">' + lyc_matches.slice(lyc_start, lyc_start + 3).map(lyc_card).join('') + '</div></section>';
            }).join('');
            return;
        }
        const lyc_section = (lyc_label,lyc_items,lyc_id) => `<h2 id="${lyc_id}">– ${lyc_label} –</h2><div class="lyc_lookgrid">${lyc_items.map(lyc_outfit).join('')}</div>`;
        lyc_feed.innerHTML = (lyc_ids.length ? lyc_section('我的穿搭',lyc_ids.filter(lyc_i => lyc_i in lyc_looks),'lyc_mylooks') : '') + lyc_section('穿搭推荐',[0,1,2,3],'lyc_looklist');
    }
    if (lyc_state) document.addEventListener('click', async lyc_event => {
        const lyc_btn = lyc_event.target.closest('button');
        if (!lyc_btn) return;
        if ('lycFollowed' in lyc_btn.dataset) { lyc_onlySubscribed = !lyc_onlySubscribed; lyc_brands(); return; }
        if ('lycBrand' in lyc_btn.dataset) {
            /* lyc_0817 · 2026-12-10 13:52:00 · DeepSeek-V4.1-Flash · 品牌订阅属于个人数据，未登录先登录 */
            if (typeof LiangAuth !== 'undefined' && !LiangAuth.require('请先登录后再订阅品牌')) return;
            const lyc_name = lyc_btn.dataset.lycBrand, lyc_list = liangReadList(lyc_brandsKey);
            await lyc_saveValue(lyc_brandsKey, (lyc_list.includes(lyc_name) ? lyc_list.filter(lyc_old => lyc_old !== lyc_name) : [...lyc_list, lyc_name]));
            lyc_brands();
        }
        if ('lycLook' in lyc_btn.dataset) {
            /* lyc_0817 · 2026-12-10 13:52:00 · DeepSeek-V4.1-Flash · 穿搭收藏属于个人数据，未登录先登录 */
            if (typeof LiangAuth !== 'undefined' && !LiangAuth.require('请先登录后再收藏穿搭')) return;
            const lyc_i = Number(lyc_btn.dataset.lycLook), lyc_ids = lyc_saved(lyc_looksKey);
            await lyc_remember(lyc_looksKey, lyc_ids.includes(lyc_i) ? lyc_ids.filter(lyc_old => lyc_old !== lyc_i) : [lyc_i,...lyc_ids]);
            lyc_outfits();
        }
    });

    function lyc_drawFeed() {
        if (!lyc_feed) return;
        let lyc_list = lyc_products;
        if (lyc_state) {
            const lyc_history = lyc_view === 'history';
            const lyc_ids = lyc_saved(lyc_history ? lyc_historyKey : lyc_favoritesKey);
            const lyc_selected = ['goods','history'].includes(lyc_view) ? lyc_ids.map(lyc_id => lyc_products.find(lyc_item => lyc_item.id === lyc_id)).filter(Boolean) : [];
            const lyc_label = ({goods:'商品收藏',brands:'品牌订阅',looks:'穿搭收藏',history:'浏览足迹'})[lyc_view] || '商品收藏';
            document.querySelectorAll('[data-lyc-view]').forEach(lyc_btn => lyc_btn.setAttribute('aria-pressed', String((lyc_view === 'discover' ? 'looks' : lyc_view) === lyc_btn.dataset.lycView)));
            document.body.dataset.view = lyc_view;
            lyc_rail.hidden = lyc_view !== 'brands';
            if (lyc_view === 'brands') { lyc_brands(); return; }
            if (['looks','discover'].includes(lyc_view)) { lyc_outfits(); return; }
            const lyc_note = {goods:'收藏你喜欢的商品，下次回来继续逛',brands:'暂无已订阅的品牌，逛逛下方推荐',looks:'浏览下方商品，发现喜欢的穿搭',history:'你浏览过的商品会出现在这里'};
            lyc_state.innerHTML = `<span class="lyc_emptybox" aria-hidden="true">♡</span><div><b>${lyc_selected.length ? lyc_label+' · '+lyc_selected.length+'件' : '暂无'+lyc_label}</b><small>${lyc_note[lyc_view] || lyc_note.goods}</small></div>`;
            if (lyc_selected.length) lyc_list = lyc_selected;
        }
        const lyc_offset = Math.min(Number(lyc_feed.dataset.lycFeed), lyc_list.length);
        lyc_feed.innerHTML = lyc_list.slice(lyc_offset).concat(lyc_list.slice(0,lyc_offset)).map(lyc_card).join('');
    }
    window.addEventListener('pageshow', lyc_event => { if (lyc_event.persisted && lyc_state) lyc_drawFeed(); });
    function lyc_drawShowcase() {
        if (!lyc_showcase) return;
        const lyc_fashion = lyc_products.filter(lyc_item => ['男装','女装','运动'].includes(lyc_item.category));
        const lyc_items = [...new Map([...lyc_fashion,...lyc_products].map(lyc_item => [lyc_item.id, lyc_item])).values()];
        const lyc_tile = lyc_item => `<a href="detail.html?id=${Number(lyc_item.id)}"><img src="${liangEscape(lyc_item.img)}" alt="${liangEscape(lyc_item.name)}"><small>${liangEscape(lyc_item.brand)}</small><b>¥${Number(lyc_item.price)}</b></a>`;
        const lyc_event = document.querySelector('.lyc_eventgrid');
        if (lyc_event) {
            const lyc_categories = [...new Map(lyc_products.map(lyc_item => [lyc_item.category, lyc_item])).values()].slice(0,4);
            lyc_event.innerHTML = '<h2>年度特卖大会</h2>' + lyc_categories.map(lyc_item => `<a href="detail.html?id=${Number(lyc_item.id)}"><img src="${liangEscape(lyc_item.img)}" alt="${liangEscape(lyc_item.name)}"><span>${liangEscape(lyc_item.category)}</span><b>¥${Number(lyc_item.price)}</b></a>`).join('');
        }
        lyc_showcase.innerHTML = [['年度低价',0,1],['✦ 限量爆款 ✦',1,3],['平台补贴金',3,4]].map(([lyc_title,lyc_start,lyc_end]) => `<article><h2>${lyc_title}</h2><div>${lyc_items.slice(lyc_start,lyc_end).map(lyc_tile).join('')}</div></article>`).join('');
    }
    if (lyc_feed || lyc_showcase) {
        liangAPI('shop/products').then(lyc_result => {
            lyc_products = lyc_result;
            lyc_drawFeed(); lyc_drawShowcase();
            if (document.querySelector('.lyc_trail')) lyc_refresh();
        }).catch(lyc_error => { console.error('推荐商品读取失败', lyc_error); (lyc_feed || lyc_showcase).textContent = '商品暂时无法加载，请刷新重试'; });
    }
    document.querySelectorAll('[data-lyc-view]').forEach(lyc_btn => lyc_btn.addEventListener('click', async () => {
        lyc_view = lyc_btn.dataset.lycView;
        const lyc_url = new URL(location.href);
        lyc_url.searchParams.set('view', lyc_view);
        history.replaceState(history.state, '', lyc_url);
        lyc_drawFeed();
    }));
    /* lyc_0817 · 2026-12-07 15:20:00 · GPT-6（Codex） · 消息未读与跨页状态 */
    function lyc_refresh() {
        const lyc_orderCount = liangReadList('liang_orders').length;
        const lyc_readThrough = Number(lyc_memberData.state[lyc_readKey] || 0);
        const lyc_unread = Math.max(0, 1 + lyc_orderCount - lyc_readThrough);
        document.querySelectorAll('.lyc_unread').forEach(lyc_badge => { lyc_badge.hidden = !lyc_unread; lyc_badge.textContent = String(lyc_unread); });
        const lyc_marker = document.querySelector('.lyc_readflag');
        if (lyc_marker) lyc_marker.textContent = lyc_unread ? '未读' : '已读';
        for (const [lyc_selector,lyc_key] of [['[data-lyc-favcount]',lyc_favoritesKey],['[data-lyc-historycount]',lyc_historyKey]]) {
            const lyc_counter = document.querySelector(lyc_selector); if (lyc_counter) lyc_counter.textContent = lyc_saved(lyc_key).length;
        }
        const lyc_count = document.querySelector('[data-lyc-brandcount]');
        if (lyc_count) lyc_count.textContent = liangReadList(lyc_brandsKey).length;
        const lyc_thumb = document.querySelector('.lyc_trail img');
        if (lyc_thumb) {
            const lyc_recent = lyc_products.find(lyc_item => lyc_item.id === lyc_saved(lyc_historyKey)[0]);
            lyc_thumb.hidden = !lyc_recent;
            if (lyc_recent) lyc_thumb.src = lyc_recent.img;
        }
        if (lyc_products.length && lyc_state) lyc_drawFeed();
    }
    document.getElementById('lyc_markread')?.addEventListener('click', async () => { await lyc_saveValue(lyc_readKey, String(1 + liangReadList('liang_orders').length)); lyc_refresh(); });
    const lyc_booking = document.getElementById('lyc_booking');
    if (lyc_booking) {
        const lyc_panel = document.getElementById('lyc_reservations');
        function lyc_togglePanel() {
            lyc_panel.hidden = !lyc_panel.hidden;
            lyc_booking.setAttribute('aria-expanded', String(!lyc_panel.hidden));
        }
        lyc_booking.addEventListener('click', lyc_togglePanel);
        lyc_panel.querySelector('button').addEventListener('click', async () => { lyc_togglePanel(); lyc_booking.focus(); });
    }
    window.addEventListener('pageshow', lyc_refresh);
    window.addEventListener('storage', lyc_refresh);
    lyc_refresh();
})();
