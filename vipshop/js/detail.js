/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* ============================================================
   唯品会特卖商城 - 商品详情页脚本
   24001010817 梁钰承
   JS效果：缩略图切换主图、规格选择、数量增减、加入购物车（localStorage）
   数据接口：data/products.json（?id= 取商品）/ data/comments.json
   ============================================================ */

var goods = null;          /* 当前商品 */
var liangSpec = "默认规格";
var liangBuyCount = 1;

/* ---------- 解析地址栏商品 id ---------- */
var params = new URLSearchParams(location.search);
var goodsId = parseInt(params.get("id"), 10) || 1;

/* lyc_0817 · 2026-11-30 13:42:02 · gpt-6.2-astra · 评价入口 —— 携带当前商品编号。 */
document.getElementById("liangReviewEntry").href = "frontend/index.html?id=" + goodsId;
/* lyc_0817 · 2026-11-30 18:05:00 · Claude Opus 5.5 · 导购入口 —— 携带当前商品编号直达 AI 导购标签。 */
document.getElementById("liangAskEntry").href = "frontend/index.html?id=" + goodsId + "&tab=chat";
var barChatEl = document.getElementById("liangBarChat");
if (barChatEl) barChatEl.href = "frontend/index.html?id=" + goodsId + "&tab=chat";

/* ---------- 拉取商品数据并渲染 ---------- */
/* lyc_0817 · 2026-12-03 15:40:00 · GPT-5（Codex） · 页内定位不增加历史记录，使顶部返回仍然回到商品列表。 */
document.querySelector('.liang-detail-nav').addEventListener('click', function (lyc_e) {
    var lyc_link = lyc_e.target.closest('a[href^="#"]');
    if (!lyc_link) return;
    var lyc_section = document.getElementById(lyc_link.hash.slice(1));
    if (!lyc_section) return;
    lyc_e.preventDefault();
    this.querySelectorAll('a').forEach(function (lyc_item) {
        lyc_item.classList.toggle('liang-active', lyc_item === lyc_link);
        if (lyc_item === lyc_link) lyc_item.setAttribute('aria-current', 'location'); else lyc_item.removeAttribute('aria-current');
    });
    lyc_section.scrollIntoView();
});
(location.protocol==='file:' ? liangFetchJSON('data/products.json').then(lyc_res=>lyc_res.data.find(lyc_g=>lyc_g.id===goodsId)) : liangAPI('shop/products/'+goodsId)).then(function (lyc_product) {
    goods = lyc_product;
    if (!goods) {
        liangToast("商品不存在，已为你返回首页");
        setTimeout(function () { location.href = "index.html"; }, 1500);
        return;
    }
    /* lyc_0817 · 2026-12-07 15:20:00 · GPT-6（Codex） · 按实际加载的商品记录足迹 */
    const lyc_historyIds = liangReadList('lyc_viewed_products').map(Number);
    localStorage.setItem('lyc_viewed_products', JSON.stringify([Number(goods.id), ...lyc_historyIds.filter(lyc_old => lyc_old !== Number(goods.id))].slice(0, 200)));
    document.getElementById('lyc_save').disabled = false;
    document.title = goods.brand + " " + goods.name + "-唯品会-24001010817梁钰承";

    /* 图集 */
    var lyc_gallery = Array.from(new Set([goods.img].concat(goods.gallery || [])));
    var lyc_mainImg = document.getElementById("liangMainImg");
    var lyc_thumbsEl = document.getElementById("liangThumbs");
    var lyc_indexEl = document.getElementById("liangGalleryIndex");
    lyc_mainImg.src = lyc_gallery[0];
    lyc_mainImg.alt = goods.brand + " " + goods.name;
    if (lyc_indexEl) lyc_indexEl.textContent = "1/" + lyc_gallery.length;
    lyc_thumbsEl.innerHTML = lyc_gallery.map(function (lyc_src, lyc_i) {
        return "<button type='button' aria-label='查看商品第" + (lyc_i + 1) + "张图片'><img src='" + liangEscape(lyc_src) + "' alt='" + liangEscape(goods.name) + " 视角" + (lyc_i + 1) + "' class='" + (lyc_i === 0 ? "liang-active" : "") + "'></button>";
    }).join("");

    /* JS效果7：点击缩略图切换主图 */
    lyc_thumbsEl.addEventListener("click", function (lyc_e) {
        var lyc_button = lyc_e.target.closest("button");
        if (!lyc_button) return;
        var lyc_image = lyc_button.querySelector("img");
        lyc_mainImg.src = lyc_image.src;
        var lyc_buttons = Array.prototype.slice.call(lyc_thumbsEl.querySelectorAll("button"));
        var lyc_idx = lyc_buttons.indexOf(lyc_button);
        if (lyc_indexEl && lyc_idx >= 0) lyc_indexEl.textContent = (lyc_idx + 1) + "/" + lyc_gallery.length;
        lyc_thumbsEl.querySelectorAll("img").forEach(function (lyc_t) {
            lyc_t.classList.toggle("liang-active", lyc_t === lyc_image);
        });
    });

    /* 价格信息 */
    var lyc_off = liangDiscount(goods.price, goods.marketPrice);
    document.getElementById("liangPrice").textContent = goods.price;
    document.getElementById("liangMarketPrice").textContent = "¥" + goods.marketPrice;
    document.getElementById("liangOffTag").textContent = lyc_off + "折";
    document.getElementById("liangName").textContent = goods.brand + " " + goods.name;
    document.getElementById("liangDesc").textContent = goods.desc;
    document.getElementById("liangStock").textContent = "库存 " + goods.stock + " 件";
    document.getElementById("liangSpecName").textContent = goods.specLabel || "规格";

    /* 规格按钮（JS效果8：单选高亮） */
    var lyc_specs = goods.specs && goods.specs.length ? goods.specs : ["默认规格"];
    var lyc_specsEl = document.getElementById("liangSpecs");
    lyc_specsEl.innerHTML = lyc_specs.map(function (lyc_s, lyc_i) {
        return "<button type='button' class='" + (lyc_i === 0 ? "liang-active" : "") + "'>" + liangEscape(lyc_s) + "</button>";
    }).join("");
    liangSpec = lyc_specs[0];
    document.getElementById("liangAddCart").disabled = goods.stock <= 0;
    document.getElementById("liangBuyNow").disabled = goods.stock <= 0;
    if (goods.stock <= 0) document.getElementById("liangAddCart").textContent = "已售罄";
    lyc_specsEl.addEventListener("click", function (lyc_e) {
        if (lyc_e.target.tagName !== "BUTTON") return;
        liangSpec = lyc_e.target.textContent;
        lyc_specsEl.querySelectorAll("button").forEach(function (lyc_b) {
            lyc_b.classList.toggle("liang-active", lyc_b === lyc_e.target);
        });
    });

    /* 评价列表 */
    return (location.protocol==='file:' ? liangFetchJSON('data/comments.json').then(lyc_r=>lyc_r.data.filter(lyc_c=>lyc_c.productId===goodsId)) : liangAPI('shop/comments?productId='+goodsId)).then(function (lyc_list) {
        document.getElementById("liangReviewCount").textContent = lyc_list.length;
        var lyc_html = "";
        lyc_list.forEach(function (lyc_c) {
            lyc_html += "<li><div class='liang-review-user'>"
                + "<span class='liang-review-avatar'>" + liangEscape(lyc_c.user.charAt(0)) + "</span>"
                + "<b>" + liangEscape(lyc_c.user) + "</b><time>" + liangEscape(lyc_c.time) + "</time></div>"
                + "<p class='liang-review-stars'>" + "★".repeat(lyc_c.stars) + "☆".repeat(5 - lyc_c.stars) + "</p>"
                + "<p class='liang-review-text'>" + liangEscape(lyc_c.content) + "</p></li>";
        });
        document.getElementById("liangReviews").innerHTML = lyc_html || "<li style='color:#999;font-size:13px'>暂无评价</li>";
    });
}).catch(function (lyc_err) {
    console.error(lyc_err);
    liangToast("商品数据加载失败");
});

/* ---------- 数量增减（JS效果9） ---------- */
var countEl = document.getElementById("liangCount");
document.getElementById("liangCountMinus").addEventListener("click", function () {
    liangBuyCount = Math.max(1, liangBuyCount - 1);
    countEl.textContent = liangBuyCount;
});
document.getElementById("liangCountPlus").addEventListener("click", function () {
    if (!goods || goods.stock <= 0) return;
    liangBuyCount = Math.min(99, goods.stock, liangBuyCount + 1);
    countEl.textContent = liangBuyCount;
});

/* ---------- 加入购物车（JS效果10：localStorage 本地持久化 + 弹层） ---------- */
var mask = document.getElementById("liangSheetMask");
var sheet = document.getElementById("liangSheet");

function openSheet(lyc_msg) {
    document.getElementById("liangSheetMsg").textContent = lyc_msg;
    mask.classList.add("liang-show");
    sheet.classList.add("liang-show");
}
function closeSheet() {
    mask.classList.remove("liang-show");
    sheet.classList.remove("liang-show");
}
document.getElementById("liangSheetClose").addEventListener("click", closeSheet);
mask.addEventListener("click", closeSheet);

document.getElementById("liangAddCart").addEventListener("click", function () {
    if (!goods) return;
    var lyc_added = LiangCart.add({
        id: goods.id,
        spec: liangSpec,
        count: liangBuyCount,
        name: goods.name,
        brand: goods.brand,
        price: goods.price,
        img: goods.img,
        stock: goods.stock
    });
    if (!lyc_added) return;
    openSheet(goods.brand + " " + goods.name + " × " + liangBuyCount + "（" + liangSpec + "）已加入购物车");
});

document.getElementById("liangBuyNow").addEventListener("click", function () {
    if (!goods) return;
    var lyc_added = LiangCart.add({
        id: goods.id,
        spec: liangSpec,
        count: liangBuyCount,
        name: goods.name,
        brand: goods.brand,
        price: goods.price,
        img: goods.img,
        stock: goods.stock
    });
    if (!lyc_added) return;
    location.href = "cart.html";
});
