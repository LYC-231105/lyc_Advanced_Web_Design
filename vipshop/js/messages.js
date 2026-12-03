/* lyc_0817 · 2026-12-03 16:02:21 · GPT-5（Codex） · 订单通知：返回页面时同步本机模拟订单。 */
function liangRenderOrderMessages() {
    var liangOrders = liangReadList('liang_orders');
    document.getElementById('liangOrderMessages').innerHTML = liangOrders.map(function (order) {
        var items = Array.isArray(order.items) ? order.items : [];
        return '<details><summary><strong>订单' + liangEscape(order.status) + '</strong><small>' + liangEscape(order.createdAt) + '</small></summary><p>' + items.map(function (item) { return liangEscape(item.name) + ' × ' + Number(item.count); }).join('、') + '</p><p>合计 ¥' + Number(order.total).toFixed(2) + '</p></details>';
    }).join('') || '<p class="liang-empty">暂无订单通知</p>';
}
window.addEventListener('pageshow', liangRenderOrderMessages);
