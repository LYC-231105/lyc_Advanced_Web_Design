/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* ============================================================
   唯品会特卖商城 - 首页脚本
   24001010817 梁钰承
   JS效果：
          2.秒杀倒计时
          3.猜你喜欢商品渲染 + 关键词搜索过滤
   数据接口：data/seckill.json / data/products.json
   ============================================================ */

/* ---------- JS效果2：秒杀倒计时 ---------- */
function liangInitSeckill() {
    var lyc_hourEl = document.getElementById("liangHour");
    var lyc_minuteEl = document.getElementById("liangMinute");
    var lyc_secondEl = document.getElementById("liangSecond");
    var lyc_labelEl = document.getElementById("liangSeckillLabel");

    function lyc_pad(lyc_n) { return lyc_n < 10 ? "0" + lyc_n : "" + lyc_n; }

    liangFetchJSON("data/seckill.json").then(function (lyc_res) {
        lyc_labelEl.textContent = lyc_res.hour + "点结束";

        function lyc_tick() {
            var lyc_now = new Date();
            var lyc_end = liangSaleDeadline(lyc_res);
            var lyc_diff = Math.floor((lyc_end - lyc_now) / 1000);
            lyc_hourEl.textContent = lyc_pad(Math.floor(lyc_diff / 3600));
            lyc_minuteEl.textContent = lyc_pad(Math.floor(lyc_diff % 3600 / 60));
            lyc_secondEl.textContent = lyc_pad(lyc_diff % 60);
        }
        lyc_tick();
        setInterval(lyc_tick, 1000);

        /* 渲染秒杀商品 */
        var lyc_html = "";
        /* 首页按唯品会移动端“今日特卖”四列爆款带展示，四列均完整落在当前视口内。 */
        lyc_res.data.slice(0, 4).forEach(function (lyc_item) {
            var lyc_percent = Math.min(100, Math.round(lyc_item.sold / lyc_item.total * 100));
            lyc_html += '<li class="liang-seckill-item">'
                + '<a href="detail.html?id=' + lyc_item.id + '">'
                + '<img src="' + lyc_item.img + '" alt="' + liangEscape(lyc_item.name) + '">'
                + '<p class="liang-seckill-name">' + liangEscape(lyc_item.name) + '</p>'
                + '<div class="liang-price-pill"><span class="liang-price-pill-tag" data-cfg="global.badge.flash">特卖⚡</span><span class="liang-price-pill-val">¥' + lyc_item.price + '</span></div>'
                + '</a>'
                + '<del>¥' + lyc_item.originalPrice + '</del>'
                + '<div class="liang-seckill-progress" style="--liang-progress:' + lyc_percent + '%"><span data-cfg="global.progress.prefix">已抢</span>' + lyc_percent + '%</div>'
                + '</li>';
        });
        document.getElementById("liangSeckillList").innerHTML = lyc_html;
    }).catch(function (lyc_err) { console.error(lyc_err); });
}

/* ---------- JS效果3：猜你喜欢 + 搜索过滤 ---------- */
function liangInitGoods() {
    var lyc_listEl = document.getElementById("liangGoodsList");
    var lyc_countEl = document.getElementById("liangGoodsCount");
    var lyc_inputEl = document.getElementById("liangSearchInput");
    var lyc_btnEl = document.getElementById("liangSearchBtn");
    var lyc_allGoods = [];

    function lyc_render(lyc_list) {
        if (lyc_list.length === 0) {
            lyc_listEl.innerHTML = '<li style="width:100%;text-align:center;color:#999;padding:30px 0">没有找到相关商品~</li>';
            lyc_countEl.textContent = "";
            return;
        }
        lyc_listEl.innerHTML = lyc_list.map(liangProductCard).join("");
        lyc_countEl.textContent = "共" + lyc_list.length + "件";
    }

    liangFetchJSON("data/products.json").then(function (lyc_res) {
        lyc_allGoods = lyc_res.data;
        lyc_render(lyc_allGoods);
    }).catch(function (lyc_err) {
        console.error(lyc_err);
        liangToast("商品数据加载失败");
    });

    async function lyc_doSearch() {
        var lyc_kw = lyc_inputEl.value.trim().toLowerCase();
        if (!lyc_kw) {
            lyc_render(lyc_allGoods);
            return;
        }
        if(location.protocol!=='file:'){
            try {const lyc_items=await liangAPI('shop/products?q='+encodeURIComponent(lyc_kw));
                if(lyc_inputEl.value.trim().toLowerCase()!==lyc_kw)return;lyc_render(lyc_items);
            }catch(lyc_e){liangToast('搜索失败，请重试');return;}
        }else lyc_render(lyc_allGoods.filter(function (lyc_g) {
            return [lyc_g.name, lyc_g.brand, lyc_g.category].join(" ").toLowerCase().indexOf(lyc_kw) > -1;
        }));
        lyc_listEl.closest("section").scrollIntoView({ behavior: "smooth", block: "start" });
        liangToast(lyc_kw ? "搜索：" + lyc_kw : "");
    }

    lyc_inputEl.addEventListener("input", function () { if (!lyc_inputEl.value.trim()) lyc_render(lyc_allGoods); });
    lyc_btnEl.addEventListener("click", lyc_doSearch);
    lyc_inputEl.addEventListener("keyup", function (lyc_e) {
        if (lyc_e.key === "Enter") lyc_doSearch();
    });
}


liangInitSeckill();
liangInitGoods();
