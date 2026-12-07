/* 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-12-07 | 大模型：GPT-6（Codex） */
(() => {
    const lyc_channels = {
        shoes: ['鞋包', '女鞋 男鞋 女包 双肩包'],
        beauty: ['美妆', '面部护肤 彩妆香水 国际美妆', '男士护肤 洗面奶 面膜 爽肤水 乳液 护肤套装 香水 面霜 口红 防晒霜 润唇膏 粉底液 卸妆 水乳套装 眼霜 精华液 定妆 眉笔 底妆 化妆工具', [[1,2,3,4,7,9,13,14,15],[6,8,10,11,12,16,17,18,19],[0,5,6,8,13]]],
        sport: ['运动', '女士运动 男士运动 儿童运动 户外出行', '运动休闲鞋 运动休闲裤 运动鞋 男士运动裤 运动卫衣 户外雪地靴 运动长裤 跑步鞋 户外服 户外鞋 运动T恤 运动裤 减震鞋 运动功能袜 板鞋 篮球鞋 运动帽 跑鞋 瑜伽服 抓绒衣', [[0,1,7,12,18],[2,3,4,6,10,15],[0,2,4,7,14],[5,8,9,13,16,19]]],
        men: ['男装', '上装 下装 居家内搭', '卫衣 裤子 上衣 外套 羽绒服 牛仔裤 加绒卫衣 休闲裤 毛衣 棉衣 正装 T恤 运动卫衣 直筒裤 速干裤 爸爸装 针织衫 长袖T恤 羊毛衫 工装裤', [[0,2,3,4,6,8,9,12,16],[1,5,7,13,14,19],[11,16,17,18]]],
        women: ['女装', '上装 下装 裙装 内搭', '休闲裤 羽绒服 运动裤 打底衫 长袖上衣 毛衣 直筒裤 中长款羽绒 外套 牛仔裤 设计感上衣 羊毛衫 阔腿裤 短款羽绒 针织衫 女式棉衣 大码女装 连衣裙 马甲 秋冬外套', [[1,4,5,7,8,10,13,15,19],[0,2,6,9,12],[17],[3,11,14,18]]]
    };
    const lyc_key = new URLSearchParams(location.search).get('tab') || 'festival';
    const lyc_config = Object.hasOwn(lyc_channels, lyc_key) ? lyc_channels[lyc_key] : null;
    const lyc_title = lyc_config ? lyc_config[0] : '大会';
    const lyc_main = document.getElementById('lyc_channel_body');
    const lyc_assets = 'frontend/images/channels/';
    const lyc_url = lyc_item => 'detail.html?id=' + Number(lyc_item.id);
    const lyc_categoryUrl = lyc_label => 'category.html?cat=' + encodeURIComponent(lyc_label);
    const lyc_channelUrl = lyc_key => 'frontend/channel.html?tab=' + lyc_key;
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
        lyc_main.innerHTML = `<section class="lyc_catalog">${lyc_grid(0)}</section>${lyc_key === 'beauty' ? '<a href="frontend/coupons.html" class="lyc_beautycoupon"><b>9折 <small>折扣券</small></b><b>¥10 <small>美妆个护券</small></b><strong>去看优惠</strong></a>' : ''}<section class="lyc_stream">${lyc_columns.map(lyc_column=>`<div>${lyc_column}</div>`).join('')}</section>`;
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
        lyc_main.innerHTML = `<header class="lyc_festivalhero"><div><span>年度特卖大会</span><h1>限时让利<br>一件立省</h1></div><img src="img/products/product-8-1.webp" alt="运动鞋"></header><div class="lyc_topdeals">${lyc_items.slice(0,7).map(lyc_tile).join('')}</div>
          <section class="lyc_panel lyc_benefits"><h2>超值福利中心</h2><a class="lyc_subsidy" href="frontend/coupons.html"><b>288<small>元</small></b><strong>平台补贴金 可叠万券</strong><span>查看福利</span></a><div class="lyc_vouchers">${['40元|全品类券','9折|折扣券','375元|美妆个护券','30元|护肤洗护券'].map(lyc_text=>{const [lyc_amount,lyc_label]=lyc_text.split('|');return `<a href="frontend/coupons.html"><b>${lyc_amount}</b>${lyc_label}<small>查看优惠</small></a>`;}).join('')}</div></section>
          ${lyc_panel('限量爆款',lyc_items.slice(0,4))}<div class="lyc_panelpair">${lyc_panel('年度低价',lyc_items.slice(4,6))}${lyc_panel('年度热榜',lyc_items.slice(6,8))}</div>${lyc_panel('超级保暖馆',lyc_items.filter(lyc_item=>lyc_item.category==='男装').slice(0,4))}${lyc_panel('大牌特卖 周年精选',lyc_items.slice(9,13))}
          <div class="lyc_featurelinks"><a href="frontend/orders.html"><span>年度账单</span><small>查看订单 ›</small></a><a href="frontend/favorites.html?view=discover"><span>穿上看看</span><small>浏览穿搭 ›</small></a></div>
          <section class="lyc_venues"><nav aria-label="分区会场">${lyc_areas.map((lyc_key,lyc_i)=>`<button type="button" data-venue="${lyc_key}" aria-pressed="${!lyc_i}">精选${lyc_channels[lyc_key][0]}</button>`).join('')}</nav><div class="lyc_venuebody">${lyc_area('women')}</div></section>`;
        lyc_main.querySelector('.lyc_venues nav').addEventListener('click', lyc_event=>{
            const lyc_button = lyc_event.target.closest('[data-venue]');
            if (!lyc_button) return;
            lyc_main.querySelectorAll('[data-venue]').forEach(lyc_el=>lyc_el.setAttribute('aria-pressed',String(lyc_el===lyc_button)));
            lyc_main.querySelector('.lyc_venuebody').innerHTML=lyc_area(lyc_button.dataset.venue);
        });
    }
    liangFetchJSON('data/products.json').then(lyc_result => {
        if (lyc_config) lyc_renderCategory(lyc_result.data); else lyc_renderFestival(lyc_result.data);
    }).catch(lyc_error => { console.error('频道加载失败', lyc_error); lyc_main.textContent = '商品加载失败，请刷新重试。'; });
})();
