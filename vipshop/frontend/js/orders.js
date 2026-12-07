/* 梁钰承 lyc_0817 · 24001010817 · 2026-12-07 16:30:00 · GPT-6（Codex） · 订单中心 */
(() => {
    const lyc_tabs = {all:'全部',pay:'待付款',ship:'待收货',done:'已完成',service:'退换/售后',cancel:'已取消'};
    const lyc_query = new URLSearchParams(location.search);
    let lyc_view = lyc_query.get('view') || 'all';
    if (!(Object.hasOwn(lyc_tabs,lyc_view) || lyc_view === 'review')) lyc_view = 'all';
    let lyc_demo = [], lyc_filter = '', lyc_service = '处理中', lyc_notify = true;
    const lyc_list = document.querySelector('#lyc_list'), lyc_opts = document.querySelector('#lyc_options');
    const lyc_search = document.querySelector('#lyc_search'), lyc_dialog = document.querySelector('#lyc_dialog');
    const lyc_status = {待付款:'pay',待收货:'ship',待评价:'done',已完成:'done',已签收:'done',已取消:'cancel',退款完成:'cancel',退换售后:'service'};
    function lyc_info(lyc_title,lyc_text) {
        lyc_dialog.querySelector('h2').textContent = lyc_title;
        lyc_dialog.querySelector('p').textContent = lyc_text;
        lyc_dialog.showModal();
    }
    const lyc_orders = () => [...liangReadList('liang_orders'), ...lyc_demo];
    const lyc_money = lyc_value => Number(lyc_value || 0).toFixed(2);
    function lyc_card(lyc_order) {
        const lyc_items = lyc_order.items || [], lyc_first = lyc_items[0] || {};
        const lyc_kind = lyc_status[lyc_order.status];
        const lyc_itemHTML = lyc_items.map(lyc_item => `<a class="lyc_orderitem" href="detail.html?id=${Number(lyc_item.id)}"><img src="${liangEscape(lyc_item.img)}" alt=""><span><b>${liangEscape(lyc_item.name)}</b><small>${liangEscape(lyc_item.spec || '默认规格')} · ×${Number(lyc_item.count)}</small><em>7天无理由退换</em></span></a>`).join('');
        const lyc_shipping = lyc_kind === 'done' ? '<aside>⊙ 已签收<small>商品已送达，感谢您的选购。</small></aside>' : '';
        const lyc_units = lyc_items.reduce((lyc_sum,lyc_item)=>lyc_sum+Number(lyc_item.count),0);
        const lyc_action = lyc_kind === 'done' ? `<a href="frontend/index.html?id=${Number(lyc_first.id)}">评价有礼</a>` : `<a href="detail.html?id=${Number(lyc_first.id)}">${lyc_kind==='cancel'?'再次购买':'商品详情'}</a>`;
        return `<article class="lyc_ordercard"><header><b>唯品会自营 | ${liangEscape(lyc_first.brand || '品牌特卖')} ›</b><small>${liangEscape(lyc_order.status)}</small></header><p class="lyc_orderno">${lyc_order.demo?'示例订单':'订单编号'} ${liangEscape(lyc_order.id)}</p>${lyc_shipping}${lyc_itemHTML}<p class="lyc_payment">共 ${lyc_units} 件商品　<strong>${['cancel','pay'].includes(lyc_kind)?'应付':'实付'} <em>¥${lyc_money(lyc_order.total)}</em></strong></p><div class="lyc_orderactions"><button data-lyc-detail="${liangEscape(lyc_order.id)}">订单明细</button>${lyc_action}</div></article>`;
    }
    function lyc_draw() {
        const lyc_all = lyc_orders();
        document.querySelector('.lyc_status').innerHTML = Object.entries(lyc_tabs).map(([lyc_key,lyc_name])=>`<button data-view="${lyc_key}" aria-pressed="${lyc_view===lyc_key || (lyc_key==='done' && lyc_view==='review')}">${lyc_name}</button>`).join('');
        const lyc_chips = ['我的常购','再买价优','我的第一单'];
        const lyc_bar = lyc_chips.map(lyc_name=>`<button data-filter="${lyc_name}" aria-pressed="${lyc_filter===lyc_name}">${lyc_name}</button>`).join('');
        lyc_opts.innerHTML = lyc_view === 'all' ? `<div class="lyc_orderfilters">${lyc_bar}</div><p class="lyc_delivery">ⓘ 配送进度可在订单中查看，请留意物流消息。</p>` : lyc_view === 'ship' && lyc_notify ? '<div class="lyc_orderfilters">及时接收物流消息<a href="messages.html">去查看</a><button data-dismiss aria-label="关闭提醒">×</button></div>' : lyc_view === 'service' ? `<div class="lyc_orderfilters">${['处理中','已完结'].map(lyc_name=>`<button data-service="${lyc_name}" aria-pressed="${lyc_service===lyc_name}">${lyc_name}</button>`).join('')}<span>售后记录</span></div>` : lyc_view === 'review' ? '<div class="lyc_orderfilters">待评价订单</div>' : '';
        const lyc_kw = lyc_search.value.trim().toLowerCase();
        let lyc_rows = lyc_all.filter(lyc_order => {
            if(lyc_view==='review' && !['已签收','待评价','已完成'].includes(lyc_order.status)) return false;
            if(lyc_view==='service') return (lyc_order.serviceStatus || (lyc_order.status==='退换售后'?'处理中':'')) === lyc_service;
            if(!['all','review'].includes(lyc_view) && lyc_status[lyc_order.status]!==lyc_view) return false;
            return true;
        }).filter(lyc_order=>[lyc_order.id,...lyc_order.items.map(lyc_item=>lyc_item.name+' '+lyc_item.brand)].join(' ').toLowerCase().includes(lyc_kw));
        if(lyc_view==='all' && lyc_filter==='我的第一单') lyc_rows=lyc_rows.slice(-1);
        if(lyc_view==='all' && lyc_filter==='再买价优') lyc_rows=lyc_rows.filter(lyc_order=>lyc_status[lyc_order.status]==='done');
        if(lyc_view==='all' && lyc_filter==='我的常购') {const lyc_freq=new Map();for(const lyc_order of lyc_all)for(const lyc_id of new Set(lyc_order.items.map(lyc_item=>lyc_item.id)))lyc_freq.set(lyc_id,(lyc_freq.get(lyc_id)||0)+1);lyc_rows=lyc_rows.filter(lyc_order=>lyc_order.items.some(lyc_item=>lyc_freq.get(lyc_item.id)>1));}
        const lyc_after = lyc_view==='service';
        lyc_list.innerHTML = lyc_rows.length ? lyc_rows.map(lyc_card).join('') : `<div class="lyc_orderempty ${lyc_after?'lyc_after':''}"><img src="frontend/images/${lyc_after?'after-parcel':'order-parcel'}.webp" alt=""><b>${lyc_after?'没有售后申请记录':'暂无订单'}</b>${lyc_after?'':'<p>找不到订单？试试<button data-view="all">查看全部</button>或者<button data-help>查看帮助</button></p>'}</div>`;
        document.querySelector('.lyc_feed').hidden = lyc_after || lyc_rows.length>0;
    }
    /* lyc_0817 · 2026-12-07 16:30:00 · GPT-6（Codex） · 状态切换、查询与订单明细 */
    document.querySelector('.lyc_orders').addEventListener('click',lyc_event=>{
        const lyc_btn=lyc_event.target.closest('button');if(!lyc_btn)return;
        if(lyc_btn.dataset.view){lyc_view=lyc_btn.dataset.view;lyc_filter='';lyc_search.value='';const lyc_url=new URL(location.href);lyc_url.searchParams.set('view',lyc_view);history.replaceState(null,'',lyc_url);window.scrollTo(0,0);}
        else if(lyc_btn.dataset.filter)lyc_filter=lyc_filter===lyc_btn.dataset.filter?'':lyc_btn.dataset.filter;
        else if(lyc_btn.dataset.service)lyc_service=lyc_btn.dataset.service;
        else if(lyc_btn.hasAttribute('data-dismiss'))lyc_notify=false;
        else if(lyc_btn.id==='lyc_bill'){const lyc_paid=liangReadList('liang_orders').filter(lyc_order=>['done','ship'].includes(lyc_status[lyc_order.status]));lyc_info('我的账单',`本机模拟订单实付合计 ¥${lyc_money(lyc_paid.reduce((lyc_sum,lyc_order)=>lyc_sum+Number(lyc_order.total),0))}`);return;}
        else if(lyc_btn.id==='lyc_tools'||lyc_btn.hasAttribute('data-help')){lyc_info('订单帮助','输入订单号、品牌或商品名称可搜索。购物车模拟结算后，可在待收货中查看订单。');return;}
        else if(lyc_btn.dataset.lycDetail){const lyc_order=lyc_orders().find(lyc_row=>String(lyc_row.id)===lyc_btn.dataset.lycDetail);if(lyc_order)lyc_info('订单明细',`${lyc_order.status} · ${lyc_order.createdAt || '课程示例'} · 合计 ¥${lyc_money(lyc_order.total)}`);return;}
        else return;
        lyc_draw();
    });
    lyc_search.addEventListener('input',lyc_draw);
    window.addEventListener('pageshow',lyc_draw);
    lyc_draw();
    /* lyc_0817 · 2026-12-07 16:30:00 · GPT-6（Codex） · 用商品接口生成清楚标识的展示订单 */
    liangFetchJSON('data/products.json').then(({data:lyc_goods})=>{
        lyc_demo=lyc_goods.slice(4,8).map((lyc_item,lyc_i)=>({id:`DEMO-${1001+lyc_i}`,demo:true,status:['已签收','已完成','已取消','退款完成'][lyc_i],total:lyc_item.price,items:[{...lyc_item,count:1,spec:lyc_item.specs?.[0]}]}));lyc_draw();
    }).catch(lyc_error=>console.error('订单示例商品加载失败',lyc_error));
})();
