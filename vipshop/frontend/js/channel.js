/* 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-12-07 | 大模型：GPT-6（Codex） */
(async () => {
    const [lyc_channels]=await Promise.all([liangAPI('shop/channels'),LiangContent.loaded]);
    const lyc_key = new URLSearchParams(location.search).get('tab') || 'festival';
    const lyc_config = Object.hasOwn(lyc_channels, lyc_key) ? lyc_channels[lyc_key] : null;
    const lyc_title = lyc_config ? lyc_config[0] : '大会';
    const lyc_main = document.getElementById('lyc_channel_body');
    const lyc_assets = 'img/channels/';
    const lyc_url = lyc_item => 'detail.html?id=' + Number(lyc_item.id);
    const lyc_categoryUrl = lyc_label => 'category.html?cat=' + encodeURIComponent(lyc_label);
    const lyc_channelUrl = lyc_key => 'channel.html?tab=' + lyc_key;
    document.title = lyc_title + ' · 唯品会';
    document.querySelectorAll('.lyc_channels a').forEach(lyc_link => {
        if (lyc_link.textContent === lyc_title) lyc_link.setAttribute('aria-current', 'page');
    });
    /* lyc_0817 · 2026-12-07 17:00:00 · GPT-6（Codex） · 分类快捷入口与双列商品流 */
    function lyc_grid(lyc_group) {
        if (lyc_key === 'shoes') return lyc_shoeGrid(lyc_group);
        const lyc_labels = lyc_config[2].split(' ');
        const lyc_indices = lyc_group ? lyc_config[3][lyc_group - 1] : lyc_labels.map((lyc__, lyc_i) => lyc_i);
        const lyc_groups = ['精选分类', ...lyc_config[1].split(' ')];
        return `<div class="lyc_groups">${lyc_groups.map((lyc_name, lyc_i) => `<button type="button" data-group="${lyc_i}" aria-pressed="${lyc_i === lyc_group}">${lyc_name}</button>`).join('')}</div>
            <div class="lyc_shortcuts">${lyc_indices.map(lyc_i => `<a href="category.html?cat=${encodeURIComponent(lyc_title)}&amp;q=${encodeURIComponent(lyc_labels[lyc_i])}"><i style="background-image:url('${lyc_assets}${lyc_key}-tiles.webp');background-position:${(lyc_i%5)*25}% ${Math.floor(lyc_i/5)*100/3}%"></i><span>${lyc_labels[lyc_i]}</span></a>`).join('')}</div>`;
    }
    function lyc_product(lyc_item, lyc_i) {
        const lyc_guide = lyc_i % 3 === 0;
        return `<a class="lyc_streamcard" href="${lyc_url(lyc_item)}"><div class="lyc_streamphoto"><img loading="lazy" src="${liangEscape(lyc_item.img)}" alt=""><i>特卖<br>大会</i></div><div class="lyc_streamtext">${lyc_guide ? '<small>◉ 选购指南</small>' : ''}<p>${liangEscape(lyc_item.name)}</p>${lyc_guide ? `<span>${liangEscape(lyc_item.brand)} · 精选好物</span>` : `<b>¥${Number(lyc_item.price)}</b> <em>年度惊喜价</em>`}</div></a>`;
    }
    let lyc_shoes = [];
    function lyc_shoeGrid(lyc_group) {
        const lyc_labels = ['精选分类', '女鞋', '休闲鞋', '手提包', '双肩包'];
        const lyc_terms = ['', '高跟|凉鞋', '休闲鞋', '手提包', '双肩背包'];
        const lyc_buttons = lyc_labels.map((lyc_name, lyc_i) => `<button type="button" data-group="${lyc_i}" aria-pressed="${lyc_i === lyc_group}">${lyc_name}</button>`);
        const lyc_tiles = lyc_shoes.filter(lyc_item => new RegExp(lyc_terms[lyc_group]).test(lyc_item.name)).map(lyc_item => `<a href="${lyc_url(lyc_item)}"><img src="${liangEscape(lyc_item.img)}" alt=""><span>${liangEscape(lyc_item.name)}</span></a>`);
        return `<div class="lyc_groups">${lyc_buttons.join('')}</div><div class="lyc_shortcuts lyc_shoes">${lyc_tiles.join('')}</div>`;
    }
    function lyc_renderCategory(lyc_items) {
        const lyc_local = lyc_items.filter(lyc_item => lyc_item.category === lyc_title);
        lyc_shoes = lyc_local;
        const lyc_poster = lyc_local.length > 0 && !['women','shoes'].includes(lyc_key);
        const lyc_columns = [lyc_poster ? `<a class="lyc_poster" href="${lyc_categoryUrl(lyc_title)}"><img src="${liangEscape(lyc_local[0].img)}" alt=""><span>${lyc_title}精选</span><strong>品牌特卖专场</strong></a>` : '',''];
        lyc_local.forEach((lyc_item, lyc_i) => { lyc_columns[(lyc_i + Number(lyc_poster))%2] += lyc_product(lyc_item, lyc_i); });
        lyc_main.innerHTML = `<section class="lyc_catalog">${lyc_grid(0)}</section>${lyc_key === 'beauty' ? `<a href="coupons.html" class="lyc_beautycoupon"><b>${liangEscape(LiangContent.get('channel.beautyDiscount'))} <small>折扣券</small></b><b>${liangEscape(LiangContent.get('channel.beautyAmount'))} <small>美妆个护券</small></b><strong>去看优惠</strong></a>` : ''}<section class="lyc_stream">${lyc_columns.map(lyc_column=>`<div>${lyc_column}</div>`).join('')}</section>`;
        const lyc_catalog = lyc_main.querySelector('.lyc_catalog');
        lyc_catalog.addEventListener('click', lyc_event => {
            const lyc_button = lyc_event.target.closest('[data-group]');
            if (!lyc_button) return;
            lyc_catalog.innerHTML = lyc_grid(Number(lyc_button.dataset.group));
            lyc_catalog.querySelector('[aria-pressed=true]').focus({preventScroll:true});
        });
    }
    /* lyc_0817 · 2026-12-07 17:00:00 · GPT-6（Codex） · 年度特卖会场 —— 福利、排行榜及分区品牌。 */
    function lyc_renderFestival(lyc_items) {
        lyc_main.classList.add('lyc_festival');
        function lyc_tile(lyc_item) {
            return `<a href="${lyc_url(lyc_item)}"><img loading="lazy" src="${liangEscape(lyc_item.img)}" alt=""><b>¥${Number(lyc_item.price)}</b><span>${liangEscape(lyc_item.name)}</span></a>`;
        }
        function lyc_panel(lyc_name, lyc_list) {
            return `<section class="lyc_panel"><h2><a href="seckill.html">${lyc_name}<small>更多 ›</small></a></h2><div class="lyc_deals">${lyc_list.map(lyc_tile).join('')}</div></section>`;
        }
        const lyc_areas = ['women','beauty','men','sport'];
        function lyc_area(lyc_key) {
            const lyc_name = lyc_channels[lyc_key][0];
            return `<h2>精选${lyc_name} <a href="${lyc_channelUrl(lyc_key)}">进入会场 ›</a></h2><div class="lyc_branddeals">${lyc_items.filter(lyc_item => lyc_item.category === lyc_name).slice(0,9).map(lyc_item => `<a href="${lyc_url(lyc_item)}"><img loading="lazy" src="${liangEscape(lyc_item.img)}" alt="${liangEscape(lyc_item.name)}"><b>${liangEscape(lyc_item.brand)}</b><span>进入专场</span></a>`).join('')}</div>`;
        }
        lyc_main.innerHTML = `<header class="lyc_festivalhero"><div><span>年度特卖大会</span><h1>限时让利<br>一件立省</h1></div><img src="${liangEscape(LiangContent.get('channel.hero'))}" alt="运动鞋"></header><div class="lyc_topdeals">${lyc_items.slice(0,7).map(lyc_tile).join('')}</div>
          <section class="lyc_panel lyc_benefits"><h2>超值福利中心</h2><a class="lyc_subsidy" href="coupons.html"><b>${liangEscape(LiangContent.get('channel.subsidy'))}<small>元</small></b><strong>平台补贴金 可叠万券</strong><span>查看福利</span></a><div class="lyc_vouchers">${[0,1,2,3].map(lyc_i=>liangEscape(LiangContent.get('channel.voucher'+lyc_i))).map(lyc_text=>{const [lyc_amount,lyc_label]=lyc_text.split('|');return `<a href="coupons.html"><b>${lyc_amount}</b>${lyc_label}<small>查看优惠</small></a>`;}).join('')}</div></section>
          ${lyc_panel('限量爆款',lyc_items.slice(0,4))}<div class="lyc_panelpair">${lyc_panel('年度低价',lyc_items.slice(4,6))}${lyc_panel('年度热榜',lyc_items.slice(6,8))}</div>${lyc_panel('超级保暖馆',lyc_items.filter(lyc_item=>lyc_item.category==='男装').slice(0,4))}${lyc_panel('大牌特卖 周年精选',lyc_items.slice(9,13))}
          <div class="lyc_featurelinks"><a href="orders.html"><span>年度账单</span><small>查看订单 ›</small></a><a href="favorites.html?view=discover"><span>穿上看看</span><small>浏览穿搭 ›</small></a></div>
          <section class="lyc_venues"><nav aria-label="分区会场">${lyc_areas.map((lyc_key,lyc_i)=>`<button type="button" data-venue="${lyc_key}" aria-pressed="${!lyc_i}">精选${lyc_channels[lyc_key][0]}</button>`).join('')}</nav><div class="lyc_venuebody">${lyc_area('women')}</div></section>`;
        lyc_main.querySelector('.lyc_venues nav').addEventListener('click', lyc_event=>{
            const lyc_button = lyc_event.target.closest('[data-venue]');
            if (!lyc_button) return;
            lyc_main.querySelectorAll('[data-venue]').forEach(lyc_el=>lyc_el.setAttribute('aria-pressed',String(lyc_el===lyc_button)));
            lyc_main.querySelector('.lyc_venuebody').innerHTML=lyc_area(lyc_button.dataset.venue);
        });
    }
    liangAPI('shop/products').then(lyc_result => {
        if (lyc_config) lyc_renderCategory(lyc_result); else lyc_renderFestival(lyc_result);
    }).catch(lyc_error => { console.error('频道加载失败', lyc_error); lyc_main.textContent = '商品加载失败，请刷新重试。'; });
})().catch(lyc_error=>{document.getElementById('lyc_channel_body').textContent=lyc_error.message;});
