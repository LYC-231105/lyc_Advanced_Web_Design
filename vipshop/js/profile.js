/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* ============================================================
   唯品会特卖商城 - 个人中心脚本
   24001010817 梁钰承
   JS效果：登录态读取与展示（localStorage）、关于弹层
   ============================================================ */

liangCurrentUser().then(function(lyc_user){

if (lyc_user) {
    document.getElementById("liangNickname").textContent = lyc_user.nickname || "唯品会用户";
    var lyc_phone = lyc_user.phone || "";
    /* lyc_0817 · 2026-12-10 13:40:00 · DeepSeek-V4.1-Flash · root 是管理员账号，不按手机号掩码显示 */
    document.getElementById("liangUserPhone").textContent =
        !lyc_phone ? "欢迎回来~"
            : lyc_phone === "root" ? "管理员账号：root"
            : "手机号：" + lyc_phone.slice(0, 3) + "****" + lyc_phone.slice(7);
    var lyc_levelEl = document.getElementById("liangLevel");
    lyc_levelEl.setAttribute("aria-label", "个人资料");
    lyc_levelEl.href = "settings.html?edit=profile";
    if (lyc_user.avatar) {
        document.getElementById("liangAvatar").src = lyc_user.avatar;
    }
} });

/* lyc_0817 · 2026-12-07 16:30:00 · GPT-6（Codex） · 按入口直达订单中心状态页 */
const lyc_orderViews = {'全部':'all','待付款':'pay','待收货':'ship','待评价':'review','退换售后':'service'};
document.querySelectorAll('[data-orders]').forEach(lyc_button => {
    lyc_button.addEventListener('click', () => {
        location.assign('frontend/orders.html?view=' + lyc_orderViews[lyc_button.dataset.orders]);
    });
});
