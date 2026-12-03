/* ============================================================
   唯品会特卖商城 - 唯品快抢 / 限时秒杀页脚本
   个人信息：lyc-24001010817（梁钰承）
   lyc_0817 · 2026-12-03 15:03:00 · Gemini 4 Carbon · 唯品快抢列表与时间轴交互 —— 渲染左图右文通栏抢购卡片、实时倒计时与场次时间轴切换。
   数据接口：data/seckill.json
   ============================================================ */

/* ---------- 场次时间轴 Tab 切换 ---------- */
var timelineEl = document.getElementById("liangSeckillTimeline");
if (timelineEl) {
    timelineEl.addEventListener("click", function (e) {
        var btn = e.target.closest(".liang-seckill-slot");
        if (!btn) return;
        timelineEl.querySelectorAll(".liang-seckill-slot").forEach(function (b) {
            b.classList.toggle("liang-active", b === btn);
        });
        var tipEl = document.getElementById("liangSeckillStageTip");
        if (tipEl) tipEl.textContent = btn.getAttribute("data-slot") || "正在疯抢中";
    });
}

liangFetchJSON("data/seckill.json").then(function (res) {
    /* 渲染唯品快抢左图右文通栏卡片 */
    var html = "";
    res.data.forEach(function (item) {
        var off = liangDiscount(item.price, item.originalPrice);
        var percent = Math.min(100, Math.round(item.sold / item.total * 100));
        html += '<li class="liang-seckill-card">'
            + '<a class="liang-seckill-card-thumb" href="detail.html?id=' + item.id + '">'
            + '<img src="' + liangEscape(item.img) + '" alt="' + liangEscape(item.name) + '">'
            + '<span class="liang-goods-discount">' + off + '折</span>'
            + '</a>'
            + '<div class="liang-seckill-card-body">'
            + '<div>'
            + '<p class="liang-seckill-card-title liang-ellipsis"><span class="liang-goods-self">自营</span>' + liangEscape(item.brand) + '</p>'
            + '<p class="liang-seckill-card-sub liang-ellipsis">' + liangEscape(item.name) + '</p>'
            + '<div class="liang-seckill-progress" style="margin-top:6px;--liang-progress:' + percent + '%">已抢' + percent + '%</div>'
            + '</div>'
            + '<div class="liang-seckill-card-foot">'
            + '<p class="liang-goods-price" style="margin-top:0"><span class="liang-goods-price-tag">快抢价</span><em>¥</em><strong>' + item.price + '</strong><del>¥' + item.originalPrice + '</del></p>'
            + '<a class="liang-seckill-card-cta" href="detail.html?id=' + item.id + '">马上抢 ›</a>'
            + '</div>'
            + '</div>'
            + '</li>';
    });
    document.getElementById("liangSeckillList").innerHTML = html;

    /* 实时倒计时 */
    function pad(n) { return n < 10 ? "0" + n : "" + n; }
    function tick() {
        var now = new Date();
        var end = liangSaleDeadline(res);
        var diff = Math.floor((end - now) / 1000);
        document.getElementById("liangHour").textContent = pad(Math.floor(diff / 3600));
        document.getElementById("liangMinute").textContent = pad(Math.floor(diff % 3600 / 60));
        document.getElementById("liangSecond").textContent = pad(diff % 60);
    }
    tick();
    setInterval(tick, 1000);
}).catch(function (err) {
    console.error(err);
    liangToast("秒杀数据加载失败");
});
