/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
await lyc_ready;
/* lyc_0817 · 2026-12-03 16:02:21 · GPT-5（Codex） · 订单通知：返回页面时同步当前账号的模拟订单。 */
function liangRenderOrderMessages() {
    var liangOrders = liangReadList('liang_orders');
    document.getElementById('liangOrderMessages').innerHTML = liangOrders.map(function (lyc_order) {
        var lyc_items = Array.isArray(lyc_order.items) ? lyc_order.items : [];
        return '<details><summary><strong>订单' + liangEscape(lyc_order.status) + '</strong><small>' + liangEscape(lyc_order.createdAt) + '</small></summary><p>' + lyc_items.map(function (lyc_item) { return liangEscape(lyc_item.name) + ' × ' + Number(lyc_item.count); }).join('、') + '</p><p>合计 ¥' + Number(lyc_order.total).toFixed(2) + '</p></details>';
    }).join('') || '<p class="liang-empty">暂无订单通知</p>';
}
window.addEventListener('pageshow', liangRenderOrderMessages);

liangRenderOrderMessages();
