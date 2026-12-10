/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* ============================================================
   唯品会特卖商城 - 公共脚本
   24001010817 梁钰承
   功能：fetch 封装、Toast 提示、底部购物车角标、返回顶部、
        会员数据读写与登录权限
   ============================================================ */

/* lyc_0817 · 2026-12-10 16:00:00 · GPT-6（Codex） · 会员状态 —— 页面启动时读取当前会话，写操作等待服务器确认。 */
let lyc_memberData={user:null,state:{},profile:{},revision:0};
function liangReadList(lyc_key) {
    const lyc_list=lyc_memberData.state[lyc_key];
    return Array.isArray(lyc_list) ? structuredClone(lyc_list) : [];
}
async function lyc_memberWrite(lyc_action,lyc_payload) {
    try {
        const lyc_response=await liangAPI('member/'+lyc_action,'POST',{...lyc_payload,userId:lyc_memberData.user?.id,revision:lyc_memberData.revision});
        Object.assign(lyc_memberData,lyc_response);
        LiangCart.refreshBadge();
    } catch (lyc_error) {
        liangToast(lyc_error.message,3000);
        throw lyc_error;
    }
}
function lyc_saveValue(lyc_key,lyc_value) {
    return lyc_memberWrite('state',{changes:{[lyc_key]:lyc_value}});
}

function liangDiscount(lyc_price, lyc_marketPrice) {
    return lyc_marketPrice > 0 ? Math.min(10, lyc_price / lyc_marketPrice * 10).toFixed(1).replace(/\.0$/, "") : "10";
}

/* lyc_0817 · 2026-12-03 14:55:00 · Gemini 4 Carbon · 双列特卖商品卡片模板 —— 渲染唯品会品牌自营标签、单行省略标题、特卖价与折扣角标。 */
function liangProductCard(lyc_g) {
    return '<li class="liang-goods-card"><a href="detail.html?id=' + lyc_g.id + '">' +
        '<img loading="lazy" src="' + liangEscape(lyc_g.img) + '" alt="' + liangEscape(lyc_g.name) + '">' +
        '<span class="liang-goods-discount">' + liangDiscount(lyc_g.price, lyc_g.marketPrice) + '折</span>' +
        '<div class="liang-goods-info"><p class="liang-goods-brand"><span class="liang-goods-self" data-cfg="global.badge.self">自营</span>' + liangEscape(lyc_g.brand) + '</p>' +
        '<p class="liang-goods-name">' + liangEscape(lyc_g.name) + '</p>' +
        '<p class="liang-goods-price"><span class="liang-goods-price-tag" data-cfg="global.badge.priceTag">特卖价</span><em>¥</em><strong>' + lyc_g.price + '</strong><del>¥' +
        lyc_g.marketPrice + '</del></p></div></a></li>';
}

/* 当日 20 点结束；过点切换到下一场，首页与秒杀页语义一致。 */
function liangSaleDeadline(lyc_res) {
    var lyc_now = new Date();
    var lyc_end = new Date();
    lyc_end.setHours(lyc_res.hour, lyc_res.minute, 0, 0);
    if (lyc_now >= lyc_end) lyc_end.setDate(lyc_end.getDate() + 1);
    return lyc_end;
}

/* ---------- Toast 轻提示 ---------- */

/* ---------- 购物车接口状态 ---------- */
var LiangCart = {
    KEY: "liang_cart_list",
    read: function () {
        try {
            return liangReadList(this.KEY).filter(function (lyc_g) {
                return lyc_g && Number.isFinite(lyc_g.id) && typeof lyc_g.spec === "string" &&
                    Number.isInteger(lyc_g.count) && lyc_g.count > 0 && Number.isFinite(lyc_g.price);
            });
        } catch (lyc_e) {
            return [];
        }
    },
    write: function (lyc_list) {
        return lyc_saveValue(this.KEY,lyc_list);
    },
    add: async function (lyc_item) {
        var lyc_list = this.read();
        var lyc_inCart = lyc_list.filter(function (lyc_g) { return lyc_g.id === lyc_item.id; })
            .reduce(function (lyc_n, lyc_g) { return lyc_n + lyc_g.count; }, 0);
        if (lyc_inCart + lyc_item.count > Math.min(99, lyc_item.stock)) {
            liangToast("已达到库存或单款99件的上限");
            return false;
        }
        var lyc_old = lyc_list.find(function (lyc_g) {
            return lyc_g.id === lyc_item.id && lyc_g.spec === lyc_item.spec;
        });
        if (lyc_old) {
            lyc_old.count += lyc_item.count;
        } else {
            lyc_list.push(lyc_item);
        }
        await this.write(lyc_list);
        return true;
    },
    remove: function (lyc_id, lyc_spec) {
        var lyc_list = this.read().filter(function (lyc_g) {
            return !(lyc_g.id === lyc_id && lyc_g.spec === lyc_spec);
        });
        return this.write(lyc_list);
    },
    count: function () {
        return this.read().reduce(function (lyc_sum, lyc_g) { return lyc_sum + lyc_g.count; }, 0);
    },
    /* 刷新底部 tabbar 购物车角标 */
    refreshBadge: function () {
        document.querySelectorAll(".liang-cart-badge").forEach(function (lyc_b) {
            var lyc_n = LiangCart.count();
            lyc_b.textContent = lyc_n > 99 ? "99+" : lyc_n;
            lyc_b.style.display = lyc_n > 0 ? "block" : "none";
        });
    }
};

/* ---------- 返回顶部按钮 ---------- */
function liangInitBacktop() {
    var lyc_btn = document.querySelector(".liang-backtop");
    if (!lyc_btn) return;
    window.addEventListener("scroll", function () {
        lyc_btn.classList.toggle("liang-show", window.scrollY > 300);
    }, { passive: true });
    lyc_btn.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
}

/* ---------- 顶部返回按钮 ---------- */
/* lyc_0817 · 2026-12-03 18:35:01 · GPT-5（Codex） · 快捷导航：在现有顶栏增加可收起的页面入口，地址相对于商城根目录。 */
function liangInitQuickNavigation() {
    if (document.body.matches(".lyc_cart, .lyc_profile")) return;
    var lyc_host = document.querySelector('.liang-home-brand-top, .liang-header-top, .liang-login-topbar, .liang-profile-head, .liang-review header');
    if (!lyc_host) return;
    var lyc_entries = [['首页','index.html'],['分类','category.html'],['商品频道','channel.html'],['领券中心','coupons.html'],['收藏','favorites.html'],['我的订单','orders.html'],['秒杀','seckill.html'],['商品详情','detail.html?id=1'],['消息','messages.html'],['购物车','cart.html'],['个人中心','profile.html'],['登录','login.html'],['注册','register.html'],['设置','settings.html'],['评价分析与 AI 导购','ai.html']];
    var lyc_menu = document.createElement('details'); lyc_menu.className = 'liang-quick-nav';
    var lyc_trigger = document.createElement('summary'); lyc_trigger.textContent = '•••'; lyc_trigger.setAttribute('aria-label','更多页面'); lyc_trigger.title = '更多页面'; lyc_menu.appendChild(lyc_trigger);
    var lyc_nav = document.createElement('nav'); lyc_nav.setAttribute('aria-label','更多页面');
    lyc_entries.forEach(function (lyc_item) { var lyc_a = document.createElement('a'); lyc_a.href = lyc_item[1]; lyc_a.textContent = lyc_item[0]; lyc_nav.appendChild(lyc_a); });
    lyc_menu.appendChild(lyc_nav); lyc_host.appendChild(lyc_menu);
    document.addEventListener('click', function (lyc_e) { if (!lyc_menu.contains(lyc_e.target)) lyc_menu.open = false; });
    document.addEventListener('keydown', function (lyc_e) { if (lyc_menu.open && lyc_e.key === 'Escape') {lyc_menu.open = false; lyc_trigger.focus();} });
    window.addEventListener('pageshow', function () {lyc_menu.open = false;});
}

function liangInitHeaderBack() {
    var lyc_btn = document.querySelector(".liang-header-back");
    if (!lyc_btn) return;
    lyc_btn.addEventListener("click", function () {
        if (history.length > 1) {
            history.back();
        } else {
            location.href = "index.html";
        }
    });
}

/* ---------- 当前登录用户读取 ---------- */
var LiangUser = {
    read() {
        const lyc_user=lyc_memberData.user;
        if (!lyc_user) return null;
        const lyc_profile=lyc_memberData.profile;
        return {...lyc_profile,...lyc_user,nickname:lyc_profile.nickname || (lyc_user.role==='admin'?'管理员':'用户'+lyc_user.phone.slice(-4))};
    }
};

/* lyc_0817 · 2026-12-10 13:50:00 · DeepSeek-V4.1-Flash · 登录守卫 —— 浏览页保持开放，凡是涉及个人数据与写操作的地方一律先要求登录。
 * 守卫分三档：guardPage 进页即拦截；require 在动作发生前拦截；loginURL 负责回跳到来源页。 */
var LiangAuth = {
    /* 当前会话用户 */
    user: function () { return LiangUser.read(); },
    isLogged: function () { return !!LiangUser.read(); },
    /* lyc_0817 · 2026-12-10 15:05:00 · DeepSeek-V4.1-Flash · 角色判断 —— 仅 root 管理员返回 true，普通用户拿不到后台入口 */
    isAdmin: function () { var lyc_u = LiangUser.read(); return !!lyc_u && lyc_u.role === 'admin'; },
    /* lyc_0817 · 2026-12-10 14:30:00 · DeepSeek-V4.1-Flash · 登录页地址 —— 所有页面与 login.html 同在 frontend/ 根目录，按当前目录拼绝对路径，本机 Express、静态托管和 file:// 预览都能正确回跳 */
    loginURL: function () {
        var lyc_file = location.pathname.split('/').pop() || 'index.html';
        var lyc_dir = location.pathname.slice(0, location.pathname.length - lyc_file.length);
        var lyc_here = lyc_file + location.search;
        return lyc_dir + 'login.html?next=' + encodeURIComponent(lyc_here);
    },
    /* 动作拦截：返回 false 表示已拦下，调用方应直接 return */
    require: function (lyc_reason) {
        if (this.isLogged()) return true;
        liangToast(lyc_reason || '请先登录后再操作');
        setTimeout(function () { location.assign(LiangAuth.loginURL()); }, 700);
        return false;
    },
    /* 进页拦截：未登录直接替换当前地址，避免先渲染出个人数据再跳走 */
    guardPage: function () {
        if (this.isLogged()) return true;
        location.replace(this.loginURL());
        return false;
    }
};

const lyc_ready=liangAPI('member').then(lyc_response=>{
    lyc_memberData=lyc_response;
    const lyc_private=['cart','profile','settings','messages','orders','favorites','admin'];
    if (lyc_private.includes(location.pathname.split('/').pop().replace(/\.html$/,'')) && !LiangAuth.guardPage()) return;
    LiangCart.refreshBadge();
    document.dispatchEvent(new CustomEvent('liang:user',{detail:LiangUser.read()}));
}).catch(lyc_error=>{liangToast('无法连接商城服务，请通过 start.bat 启动后刷新',5000);throw lyc_error;});
function liangCurrentUser(){return lyc_ready.then(()=>LiangUser.read());}
window.addEventListener('pageshow',lyc_event=>{if(lyc_event.persisted) location.reload();});

/* lyc_0817 · 2026-12-07 14:05:00 · DeepSeek-V4.1-Flash · 页面内容配置 —— 从后台读取本页文案覆盖值，按 data-cfg 属性回填，接口不可用时保留静态 HTML 原文。 */
var LiangContent = (function () {
    var lyc_values = {};
    function lyc_pageKey() {
        var lyc_parts = location.pathname.split("/").filter(Boolean);

        var lyc_last = lyc_parts[lyc_parts.length - 1] || "index.html";
        /* lyc_0817 · 2026-12-10 14:15:00 · DeepSeek-V4.1-Flash · 页面键映射 —— AI 页已独立为 ai.html，仍沿用后台既有的 frontend 内容页键，并兼容旧的 frontend/index.html 地址 */
        if (lyc_last === "ai.html") return "frontend";
        if (lyc_parts.includes("frontend") && lyc_last === "index.html") return "frontend";
        if (!/\.html?$/i.test(lyc_last)) return "index";
        return lyc_last.replace(/\.html?$/i, "");
    }
    function lyc_fill(lyc_root) {
        var lyc_scope = lyc_root || document;
        var lyc_list = lyc_scope.querySelectorAll ? lyc_scope : document;
        if (lyc_scope.nodeType === 1 && lyc_scope.matches && lyc_scope.matches("[data-cfg-leading],[data-cfg],[data-cfg-href],[data-cfg-src],[data-cfg-placeholder]")) {
            lyc_applyOne(lyc_scope);
        }
        lyc_list.querySelectorAll("[data-cfg-leading],[data-cfg],[data-cfg-href],[data-cfg-src],[data-cfg-placeholder]").forEach(lyc_applyOne);
    }
    function lyc_applyOne(lyc_el) {
        var lyc_v;
        if (lyc_el.hasAttribute('data-cfg-leading')) {
            const lyc_marker=Array.from(lyc_el.childNodes).find(lyc_node=>lyc_node.nodeType===8 && lyc_node.data==='lyc:文案');
            const lyc_value=lyc_values[lyc_el.dataset.cfgLeading];
            if (lyc_marker && lyc_value && !lyc_el.disabled) {
                const lyc_text=lyc_marker.nextSibling;
                if (lyc_text?.nodeType===3) lyc_text.nodeValue=lyc_value;
                else lyc_marker.after(document.createTextNode(lyc_value));
            }
        }
        if (lyc_el.hasAttribute("data-cfg")) {
            lyc_v = lyc_values[lyc_el.getAttribute("data-cfg")];
            if (lyc_v != null && lyc_v !== "") lyc_el.textContent = lyc_v;
        }
        if (lyc_el.hasAttribute("data-cfg-href")) {
            lyc_v = lyc_values[lyc_el.getAttribute("data-cfg-href")];
            if (lyc_v) lyc_el.setAttribute("href", lyc_v);
        }
        if (lyc_el.hasAttribute("data-cfg-src")) {
            lyc_v = lyc_values[lyc_el.getAttribute("data-cfg-src")];
            if (lyc_el.dataset.lycLegacy) {
                lyc_el.hidden = !lyc_v || lyc_v === lyc_el.dataset.lycLegacy;
                if (lyc_el.hidden) lyc_el.removeAttribute('src');
                else lyc_el.setAttribute('src', lyc_v);
            } else if (lyc_v) lyc_el.setAttribute("src", lyc_v);
        }
        if (lyc_el.hasAttribute("data-cfg-placeholder")) {
            lyc_v = lyc_values[lyc_el.getAttribute("data-cfg-placeholder")];
            if (lyc_v) lyc_el.setAttribute("placeholder", lyc_v);
        }
    }
    function lyc_load() {
        return liangAPI('shop/content/'+lyc_pageKey()).then(lyc_data=>{lyc_values=lyc_data.values;}).catch(lyc_error=>{console.error('页面配置读取失败',lyc_error);liangToast('页面配置读取失败，请刷新重试');});
    }
    /* 脚本渲染出的片段（如商品卡片）也带配置键，监听新增节点后补齐 */
    function lyc_watch() {
        if (!window.MutationObserver) return;
        new MutationObserver(function (lyc_list) {
            lyc_list.forEach(function (lyc_m) {
                Array.prototype.forEach.call(lyc_m.addedNodes, function (lyc_node) {
                    if (lyc_node.nodeType === 1) lyc_fill(lyc_node);
                });
            });
        }).observe(document.documentElement, { childList: true, subtree: true });
    }
    const lyc_loaded=lyc_load();
    return {
        loaded:lyc_loaded,
        apply: lyc_fill,
        refresh: async function(){await lyc_load();lyc_fill(document);},
        get: function (lyc_key) { return lyc_values[lyc_key]; },
        ready: function (lyc_fn) { lyc_loaded.then(function () { lyc_fill(document); lyc_fn && lyc_fn(); }); lyc_watch(); }
    };
})();

document.addEventListener("DOMContentLoaded", function () { LiangContent.ready(); });
window.addEventListener("load", function () { LiangContent.apply(document); });


document.addEventListener("DOMContentLoaded", function () {
    LiangCart.refreshBadge();
    liangInitBacktop();
    liangInitHeaderBack();
    liangInitQuickNavigation();
});

/* lyc_0817 · 2026-12-10 17:42:00 · GPT-6（Codex） · 商城同步 —— 更新页面配置和业务数据，编辑中的输入由用户决定何时刷新。 */
const lyc_pageName=location.pathname.split('/').pop().replace(/\.html$/,'') || 'index';
if (!['login','register'].includes(lyc_pageName)) {
    let lyc_hasInput=false;
    const lyc_markInput=()=>{lyc_hasInput=true;};
    document.addEventListener('input',lyc_markInput);
    document.addEventListener('click',lyc_event=>{
        if (lyc_event.target.closest('#liangSpecs, #liangCountPlus, #liangCountMinus')) lyc_markInput();
    });
    lyc_watchVersions('shop/versions',async(lyc_before,lyc_now)=>{
        if (lyc_before.reviews!==lyc_now.reviews) document.dispatchEvent(new Event('lyc_reviews_changed'));
        const lyc_configChanged=lyc_before.content!==lyc_now.content;
        if (lyc_configChanged) await LiangContent.refresh();
        const lyc_memberPage=['profile','settings','cart','orders','favorites','messages','coupons'].includes(lyc_pageName);
        const lyc_catalogPage=!['settings','login','register'].includes(lyc_pageName);
        const lyc_changed=lyc_before.instance!==lyc_now.instance || (lyc_catalogPage && lyc_before.catalog!==lyc_now.catalog) ||
            (lyc_memberPage && lyc_before.revision!==lyc_now.revision && lyc_now.revision!==lyc_memberData.revision) ||
            (lyc_configChanged && ['channel','favorites','seckill','cart','index'].includes(lyc_pageName));
        if (!lyc_changed) return;
        if (lyc_hasInput || document.querySelector('dialog[open], .liang-sheet.liang-show') || lyc_pageName==='ai') liangToast('数据已更新，刷新页面可查看最新内容',4000);
        else location.reload();
    });
}
