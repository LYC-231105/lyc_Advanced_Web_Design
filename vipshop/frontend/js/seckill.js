/* ============================================================
   唯品会特卖商城 - 唯品快抢 / 限时秒杀页脚本
   个人信息：lyc-24001010817（梁钰承）
   lyc_0817 · 2026-12-03 15:03:00 · Gemini 4 Carbon · 唯品快抢列表与时间轴交互 —— 渲染左图右文通栏抢购卡片、实时倒计时与场次时间轴切换。
   数据接口：/api/shop/seckill
   ============================================================ */

/* ---------- 场次时间轴 Tab 切换 ---------- */
var lyc_timelineEl = document.getElementById("liangSeckillTimeline");
if (lyc_timelineEl) {
    lyc_timelineEl.addEventListener("click", function (lyc_e) {
        var lyc_btn = lyc_e.target.closest(".liang-seckill-slot");
        if (!lyc_btn) return;
        lyc_timelineEl.querySelectorAll(".liang-seckill-slot").forEach(function (lyc_b) {
            lyc_b.classList.toggle("liang-active", lyc_b === lyc_btn);
        });
        var lyc_tipEl = document.getElementById("liangSeckillStageTip");
        if (lyc_tipEl) lyc_tipEl.textContent = lyc_btn.textContent.trim();
    });
}

liangAPI('shop/seckill').then(function (lyc_res) {
    const lyc_clock=String(lyc_res.hour).padStart(2,'0')+':'+String(lyc_res.minute).padStart(2,'0');
    lyc_timelineEl.querySelector('.liang-active b').textContent=lyc_clock;
    /* 渲染唯品快抢左图右文通栏卡片 */
    var lyc_html = "";
    lyc_res.data.forEach(function (lyc_item) {
        var lyc_off = liangDiscount(lyc_item.price, lyc_item.originalPrice);
        var lyc_percent = Math.min(100, Math.round(lyc_item.sold / lyc_item.total * 100));
        lyc_html += '<li class="liang-seckill-card">'
            + '<a class="liang-seckill-card-thumb" href="detail.html?id=' + lyc_item.id + '">'
            + '<img src="' + liangEscape(lyc_item.img) + '" alt="' + liangEscape(lyc_item.name) + '">'
            + '<span class="liang-goods-discount">' + lyc_off + '折</span>'
            + '</a>'
            + '<div class="liang-seckill-card-body">'
            + '<div>'
            + '<p class="liang-seckill-card-title liang-ellipsis"><span class="liang-goods-self" data-cfg="global.badge.self">自营</span>' + liangEscape(lyc_item.brand) + '</p>'
            + '<p class="liang-seckill-card-sub liang-ellipsis">' + liangEscape(lyc_item.name) + '</p>'
            + '<div class="liang-seckill-progress" style="margin-top:6px;--liang-progress:' + lyc_percent + '%"><span data-cfg="global.progress.prefix">已抢</span>' + lyc_percent + '%</div>'
            + '</div>'
            + '<div class="liang-seckill-card-foot">'
            + '<p class="liang-goods-price" style="margin-top:0"><span class="liang-goods-price-tag" data-cfg="global.badge.seckillPrice">快抢价</span><em>¥</em><strong>' + lyc_item.price + '</strong><del>¥' + lyc_item.originalPrice + '</del></p>'
            + '<a class="liang-seckill-card-cta" href="detail.html?id=' + lyc_item.id + '" data-cfg="global.cta.seckill">马上抢 ›</a>'
            + '</div>'
            + '</div>'
            + '</li>';
    });
    document.getElementById("liangSeckillList").innerHTML = lyc_html;

    /* 实时倒计时 */
    function lyc_pad(lyc_n) { return lyc_n < 10 ? "0" + lyc_n : "" + lyc_n; }
    function lyc_tick() {
        var lyc_now = new Date();
        var lyc_end = liangSaleDeadline(lyc_res);
        var lyc_diff = Math.floor((lyc_end - lyc_now) / 1000);
        document.getElementById("liangHour").textContent = lyc_pad(Math.floor(lyc_diff / 3600));
        document.getElementById("liangMinute").textContent = lyc_pad(Math.floor(lyc_diff % 3600 / 60));
        document.getElementById("liangSecond").textContent = lyc_pad(lyc_diff % 60);
    }
    lyc_tick();
    setInterval(lyc_tick, 1000);
}).catch(function (lyc_err) {
    console.error(lyc_err);
    liangToast("秒杀数据加载失败");
});
