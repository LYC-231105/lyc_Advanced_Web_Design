/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* ============================================================
   唯品会特卖商城 - 购物车脚本
   24001010817 梁钰承
   JS效果：列表渲染、全选联动、数量增减、删除、合计实时计算（localStorage）
   ============================================================ */

var lyc_priceSort = false;
document.getElementById('lyc_sort').addEventListener('click', function () { lyc_priceSort = !lyc_priceSort; this.setAttribute('aria-pressed', String(lyc_priceSort)); lyc_render(); });
/* lyc_0817 · 2026-12-07 17:20:00 · GPT-6（Codex） · 购物车管理与对比。 */
let lyc_stockSort = false;
let lyc_checkoutChecks = {};
const lyc_manage = document.getElementById('lyc_manage');
const lyc_dialog = document.getElementById('lyc_compare_sheet');
const lyc_key = lyc_item => lyc_item.id + '-' + lyc_item.spec;
function lyc_selected() { return LiangCart.read().filter(lyc_item => liangChecked[lyc_key(lyc_item)] !== false); }
function lyc_syncBulk() {
    document.querySelectorAll('[data-bulk]:not([data-bulk=clean])').forEach(lyc_button => { lyc_button.disabled = !lyc_selected().length; });
}
lyc_manage.addEventListener('click', () => {
    const lyc_on = document.body.classList.toggle('lyc_managing');
    document.querySelector('.lyc_bulk').hidden = !lyc_on;
    lyc_settleEl.hidden = lyc_on;
    lyc_totalEl.parentElement.hidden = lyc_on;
    if (lyc_on) {
        lyc_checkoutChecks = Object.assign({}, liangChecked);
        liangChecked = Object.fromEntries(LiangCart.read().map(lyc_item => [lyc_key(lyc_item), false]));
    } else { liangChecked = lyc_checkoutChecks; }
    lyc_manage.textContent = lyc_on ? '完成' : '管理';
    lyc_manage.setAttribute('aria-pressed', String(lyc_on));
    document.querySelector('.lyc_cart h1').textContent = lyc_on ? '商品管理' : '购物车';
    lyc_render();
});
document.getElementById('lyc_stock').addEventListener('click', function () {
    lyc_stockSort = !lyc_stockSort;
    this.setAttribute('aria-pressed',String(lyc_stockSort));
    lyc_render();
});
const lyc_address = LiangUser.read()?.address;
if (lyc_address) document.getElementById('lyc_delivery').textContent = '配送至 ' + lyc_address + ' ﹀';
document.getElementById('lyc_compare').addEventListener('click', () => {
    const lyc_items = lyc_selected();
    lyc_dialog.querySelector('div').innerHTML = lyc_items.map(lyc_item => `<article><b>${liangEscape(lyc_item.name)}</b><p>${liangEscape(lyc_item.spec)} · 库存 ${Number(lyc_item.stock)} · ¥${Number(lyc_item.price)}</p></article>`).join('') || '先在购物车中勾选要对比的商品';
    lyc_dialog.showModal();
});
document.querySelector('.lyc_bulk').addEventListener('click', async lyc_event => {
    const lyc_action = lyc_event.target.closest('button')?.dataset.bulk;
    const lyc_items = lyc_selected();
    if (lyc_action === 'clean') {
        const lyc_list = LiangCart.read();
        const lyc_unavailable = lyc_list.filter(lyc_item => lyc_item.stock <= 0);
        if (lyc_unavailable.length) LiangCart.write(lyc_list.filter(lyc_item => lyc_item.stock > 0));
        liangToast(lyc_unavailable.length ? '已清理失效商品' : '当前没有失效商品');
        lyc_render(); return;
    }
    if (!lyc_items.length || !lyc_action) return;
    if (lyc_action === 'share') {
        const lyc_text = lyc_items.map(lyc_item => lyc_item.name + ' ' + new URL('detail.html?id=' + lyc_item.id, location.href)).join('\n');
        try { await navigator.clipboard.writeText(lyc_text); liangToast('已复制商品链接'); }
        catch { lyc_dialog.querySelector('h2').textContent='分享购物车商品'; lyc_dialog.querySelector('div').textContent=lyc_text; lyc_dialog.showModal(); }
        return;
    }
    if (lyc_action === 'delete' && !confirm('删除已选的购物车商品？')) return;
    if (lyc_action === 'save') localStorage.setItem('lyc_saved_products',JSON.stringify([...new Set([...liangReadList('lyc_saved_products'),...lyc_items.map(lyc_item=>lyc_item.id)])]));
    const lyc_keys = new Set(lyc_items.map(lyc_key));
    LiangCart.write(LiangCart.read().filter(lyc_item=>!lyc_keys.has(lyc_key(lyc_item))));
    liangToast(lyc_action === 'save' ? '已移入收藏' : '已删除'); lyc_render();
});

var liangChecked = {};   /* 选中状态表：key = id-spec */

var lyc_listEl = document.getElementById("liangCartList");
var lyc_totalEl = document.getElementById("liangCartTotal");
var lyc_settleEl = document.getElementById("liangSettleBtn");
var lyc_checkAllEl = document.getElementById("liangCheckAll");
var lyc_shipNoticeEl = document.getElementById("liangCartShipNotice");
var lyc_shipTextEl = document.getElementById("liangCartShipText");
const lyc_cartQuery = document.getElementById('lyc_cart_query');
const lyc_filterButton = document.getElementById('lyc_filter');
lyc_filterButton.addEventListener('click', () => {
    const lyc_panel = document.querySelector('.lyc_cartsearch');
    lyc_panel.hidden = !lyc_panel.hidden;
    lyc_filterButton.setAttribute('aria-pressed', String(!lyc_panel.hidden));
    if (lyc_panel.hidden) { lyc_cartQuery.value = ''; lyc_render(); } else lyc_cartQuery.focus();
});
lyc_cartQuery.addEventListener('input', lyc_render);
function lyc_referenceSaving(lyc_item) {
    return Math.max(0, Math.round((Number(lyc_item.marketPrice) || lyc_item.price) * 100) - Math.round(lyc_item.price * 100));
}

/* ---------- 渲染购物车 ---------- */
function lyc_render() {
    var list = LiangCart.read();
    lyc_syncBulk();
    if (lyc_shipNoticeEl) lyc_shipNoticeEl.hidden = list.length === 0;
    document.getElementById('lyc_cart_offer').hidden = !list.length;
    const lyc_deals = list.filter(lyc_item => lyc_referenceSaving(lyc_item) > 0).length;
    document.getElementById('lyc_offer_summary').textContent = lyc_deals ? `车内 ${lyc_deals} 款商品享特卖价` : '车内商品可查看优惠券';
    if (list.length === 0) {
        lyc_listEl.innerHTML =
            '<li class="liang-cart-empty">'
            + '<svg class="liang-svg-icon" aria-hidden="true"><use href="#liang-icon-cart"></use></svg>'
            + '<p>购物袋还是空的，大牌特卖等你来逛~</p>'
            + '<a href="index.html" style="display:inline-block;margin-top:14px;padding:8px 28px;color:#fff;background:linear-gradient(90deg,var(--liang-crimson),var(--liang-pink));border-radius:18px;font-weight:600">去逛逛</a>'
            + '</li>';
        lyc_totalEl.textContent = "¥0";
        document.getElementById('lyc_selected_label').textContent = document.body.classList.contains('lyc_managing') ? '全选' : '已选(0)';
        document.getElementById('lyc_cart_saving').textContent = '';
        lyc_checkAllEl.checked = false;
        lyc_checkAllEl.indeterminate = false;
        lyc_settleEl.disabled = true;
        return;
    }

    const lyc_groups = new Map();
    if (lyc_priceSort) list.sort((lyc_a, lyc_b) => lyc_a.price - lyc_b.price);
    if (lyc_stockSort) list.sort((lyc_a, lyc_b) => lyc_a.stock - lyc_b.stock);
    const lyc_query = lyc_cartQuery.value.trim().toLowerCase();
    const lyc_visible = list.filter(lyc_item => `${lyc_item.brand} ${lyc_item.name}`.toLowerCase().includes(lyc_query));
    lyc_visible.forEach(lyc_item => { const lyc_brand = lyc_item.brand || '唯品会'; if (!lyc_groups.has(lyc_brand)) lyc_groups.set(lyc_brand, []); lyc_groups.get(lyc_brand).push(lyc_item); });
    var lyc_html = "";
    lyc_groups.forEach(function (lyc_items, lyc_brand) {
        lyc_html += '<li class="lyc_shopname"><input type="checkbox" class="lyc_shopcheck" data-brand="' + liangEscape(lyc_brand) + '" aria-label="选择店铺商品" ' + (lyc_items.every(lyc_item => liangChecked[lyc_item.id + '-' + lyc_item.spec] !== false) ? 'checked' : '') + '><em>自营</em> · ' + '<span class="lyc_brandtitle">' + liangEscape(lyc_brand) + ' 官方特卖店 ›</span></li>';
        lyc_items.forEach(function (lyc_g) {
        var key = lyc_g.id + "-" + lyc_g.spec;
        var lyc_checked = liangChecked[key] !== false;   /* 默认全选 */
        lyc_html += '<li class="liang-cart-item">'
            + '<input type="checkbox" aria-label="勾选商品" class="liang-cart-check liang-cart-item-check" data-key="' + liangEscape(key) + '"' + (lyc_checked ? " checked" : "") + '>'
            + '<a href="detail.html?id=' + lyc_g.id + '"><img src="' + liangEscape(lyc_g.img) + '" alt="' + liangEscape(lyc_g.name) + '"></a>'
            + '<div class="liang-cart-body">'
            + '<h4 class="liang-ellipsis"><small class="lyc_sale_tag">特卖大会</small> ' + liangEscape(lyc_g.name) + '</h4>'
            + '<p class="liang-cart-spec">' + liangEscape(lyc_g.spec) + ' <span class="lyc_qty">×' + lyc_g.count + '</span></p>'
            + (lyc_referenceSaving(lyc_g) ? '<small class="lyc_itemdeal">比参考价省¥' + (lyc_referenceSaving(lyc_g)/100).toFixed(2) + '</small>' : '') + '<small class="lyc_priceguard">10天价保</small>'
            + '<div class="liang-cart-price-row">'
            + '<p class="liang-cart-price"><em>¥</em>' + lyc_g.price + '</p>'
            + '<div class="liang-cart-count-box">'
            + '<button type="button" data-act="minus" data-key="' + liangEscape(key) + '">−</button>'
            + '<span>' + lyc_g.count + '</span>'
            + '<button type="button" data-act="plus" data-key="' + liangEscape(key) + '">+</button>'
            + '</div></div></div>'
            + '<button class="liang-cart-del" type="button" data-act="del" data-key="' + liangEscape(key) + '" aria-label="删除商品"><svg class="liang-svg-icon" aria-hidden="true"><use href="#liang-icon-delete"></use></svg></button>'
            + '</li>';
    });
    });
    lyc_listEl.innerHTML = lyc_html || '<li class="liang-cart-empty">没有匹配的商品</li>';
    lyc_calcTotal();
    lyc_syncCheckAll();
}

/* ---------- 合计计算（只统计勾选项，JS效果11） ---------- */
function lyc_calcTotal() {
    var list = LiangCart.read();
    var lyc_total = 0;
    var lyc_count = 0;
    list.forEach(function (lyc_g) {
        var key = lyc_g.id + "-" + lyc_g.spec;
        if (liangChecked[key] !== false) {
            lyc_total += Math.round(lyc_g.price * 100) * lyc_g.count;
            lyc_count += lyc_g.count;
        }
    });
    var lyc_yuan = lyc_total / 100;
    lyc_totalEl.textContent = "¥" + lyc_yuan.toFixed(2);
    document.getElementById('lyc_selected_label').textContent = document.body.classList.contains('lyc_managing') ? '全选' : `已选(${lyc_count})`;
    const lyc_saving = lyc_selected().reduce((lyc_sum, lyc_item) => lyc_sum + lyc_referenceSaving(lyc_item) * lyc_item.count, 0);
    document.getElementById('lyc_cart_saving').textContent = lyc_saving ? `比参考价省¥${(lyc_saving / 100).toFixed(2)}` : '';
    lyc_settleEl.disabled = lyc_count === 0;
    if (lyc_shipTextEl) {
        lyc_shipTextEl.textContent = lyc_yuan >= 88
            ? "已享自营满88元顺丰包邮 · 极速发货"
            : "再买 ¥" + Math.max(0, 88 - lyc_yuan).toFixed(2) + " 即享自营满88元顺丰免邮";
    }
}

/* ---------- 事件委托：增减 / 删除 / 勾选 ---------- */
lyc_listEl.addEventListener("click", function (lyc_e) {
    var lyc_btn = lyc_e.target.closest("button");
    if (!lyc_btn) return;
    var key = lyc_btn.getAttribute("data-key");
    var lyc_act = lyc_btn.getAttribute("data-act");
    var lyc_id = parseInt(key.split("-")[0], 10);
    var lyc_spec = key.split("-").slice(1).join("-");

    if (lyc_act === "del") {
        LiangCart.remove(lyc_id, lyc_spec);
        liangToast("已从购物车移除");
        lyc_render();
        return;
    }

    var list = LiangCart.read();
    var item = list.find(function (lyc_g) { return lyc_g.id === lyc_id && lyc_g.spec === lyc_spec; });
    if (!item) return;
    if (lyc_act === "plus") {
        var lyc_totalCount = list.filter(function (lyc_g) { return lyc_g.id === lyc_id; }).reduce(function (sum, lyc_g) { return sum + lyc_g.count; }, 0);
        if (lyc_totalCount >= Math.min(99, item.stock || 0)) { liangToast("已达到库存或单款99件的上限"); return; }
        item.count += 1;
    }
    if (lyc_act === "minus") {
        item.count -= 1;
        if (item.count <= 0) {
            LiangCart.remove(lyc_id, lyc_spec);
            liangToast("已从购物车移除");
        } else {
            LiangCart.write(list);
        }
    } else {
        LiangCart.write(list);
    }
    lyc_render();
});

lyc_listEl.addEventListener("change", function (lyc_e) {
    if (lyc_e.target.matches('.lyc_shopcheck')) {
        LiangCart.read().filter(lyc_item => (lyc_item.brand || '唯品会') === lyc_e.target.dataset.brand).forEach(lyc_item => { liangChecked[lyc_item.id + '-' + lyc_item.spec] = lyc_e.target.checked; });
        lyc_render();
        return;
    }
    if (lyc_e.target.classList.contains("liang-cart-item-check")) {
        liangChecked[lyc_e.target.getAttribute("data-key")] = lyc_e.target.checked;
        lyc_render();
    }
});

/* ---------- 全选 / 取消全选 ---------- */
function lyc_syncCheckAll() {
    var list = LiangCart.read();
    lyc_checkAllEl.checked = list.length > 0 && list.every(function (lyc_g) {
        return liangChecked[lyc_g.id + "-" + lyc_g.spec] !== false;
    });
    lyc_checkAllEl.indeterminate = !lyc_checkAllEl.checked && list.some(function (lyc_g) {
        return liangChecked[lyc_g.id + "-" + lyc_g.spec] !== false;
    });
}

lyc_checkAllEl.addEventListener("change", function () {
    LiangCart.read().forEach(function (lyc_g) {
        liangChecked[lyc_g.id + "-" + lyc_g.spec] = lyc_checkAllEl.checked;
    });
    lyc_render();
});

/* ---------- 去结算 ---------- */
lyc_settleEl.addEventListener("click", function () {
    /* lyc_0817 · 2026-12-10 13:52:00 · DeepSeek-V4.1-Flash · 结算必须已登录（页面守卫之外再兜一层） */
    if (typeof LiangAuth !== 'undefined' && !LiangAuth.require("请先登录后再结算")) return;
    if (LiangCart.read().length === 0) {
        liangToast("购物车是空的，先去逛逛吧");
        return;
    }
    var selected = LiangCart.read().filter(function (lyc_g) { return liangChecked[lyc_g.id + "-" + lyc_g.spec] !== false; });
    if (!selected.length) { liangToast("请先选择要结算的商品"); return; }
    var lyc_orders = liangReadList("liang_orders");
    lyc_orders.unshift({ id: Date.now(), createdAt: new Date().toLocaleString("zh-CN"),
        status: "待收货", items: selected,
        total: selected.reduce(function (sum, lyc_g) { return sum + Math.round(lyc_g.price * 100) * lyc_g.count; }, 0) / 100 });
    localStorage.setItem("liang_orders", JSON.stringify(lyc_orders));
    liangToast("模拟结算完成，未勾选的商品已保留");
    LiangCart.write(LiangCart.read().filter(function (lyc_g) { return liangChecked[lyc_g.id + "-" + lyc_g.spec] === false; }));
    liangChecked = {};
    lyc_render();
});

/* 校正旧版本购物车的图文、规格与库存；后台删除的商品不再参与结算。 */
lyc_settleEl.disabled = true;
liangFetchJSON("data/products.json").then(function (lyc_res) {
    var lyc_counts = {};
    var list = LiangCart.read().map(function (item) {
        var lyc_product = lyc_res.data.find(function (lyc_g) { return lyc_g.id === item.id; });
        if (!lyc_product || lyc_product.stock <= 0) return null;
        var lyc_count = Math.min(item.count, 99 - (lyc_counts[item.id] || 0), lyc_product.stock - (lyc_counts[item.id] || 0));
        lyc_counts[item.id] = (lyc_counts[item.id] || 0) + lyc_count;
        if (lyc_count <= 0) return null;
        return Object.assign({}, item, {
            name: lyc_product.name, brand: lyc_product.brand, img: lyc_product.img,
            price: lyc_product.price, marketPrice: lyc_product.marketPrice, stock: lyc_product.stock, count: lyc_count,
            spec: lyc_product.specs && lyc_product.specs.indexOf(item.spec) === -1 ? lyc_product.specs[0] : item.spec
        });
    }).filter(Boolean);
    var lyc_merged = [];
    list.forEach(function (item) {
        var lyc_previous = lyc_merged.find(function (lyc_g) { return lyc_g.id === item.id && lyc_g.spec === item.spec; });
        if (lyc_previous) lyc_previous.count += item.count; else lyc_merged.push(item);
    });
    LiangCart.write(lyc_merged);
    lyc_render();
}).catch(function (lyc_err) {
    console.error(lyc_err);
    liangToast("无法核对商品信息，请刷新后重试");
});
