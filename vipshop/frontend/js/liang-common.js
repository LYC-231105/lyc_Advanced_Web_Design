/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* ============================================================
   唯品会特卖商城 - 公共脚本
   24001010817 梁钰承
   功能：fetch 封装、Toast 提示、底部购物车角标、返回顶部、
        购物车数据读写（localStorage 模拟本地数据库）
   ============================================================ */

/* ---------- fetch 数据接口封装（mock 数据统一入口） ----------
 * 正常运行时通过 fetch 访问 data/*.json 本地接口；
 * 当页面以 file:// 协议直接打开导致 fetch 被浏览器拦截时，
 * 自动回退到内嵌的 LiangMockData，保证离线也能完整浏览。
 * ---------------------------------------------------------- */
function liangLoadJSON(lyc_url) {
    var lyc_table = /^data\/(products|categories|comments)\.json$/.exec(lyc_url);
    if(lyc_table && location.protocol !== 'file:') return liangAPI('shop/'+lyc_table[1]).then(lyc_data=>({data:lyc_data}));
    if (location.protocol === "file:" && window.LiangMockData && LiangMockData[lyc_url]) {
        return Promise.resolve(JSON.parse(JSON.stringify(LiangMockData[lyc_url])));
    }
    return fetch(lyc_url).then(function (lyc_res) {
        if (!lyc_res.ok) {
            throw new Error("接口请求失败：" + lyc_url + " (" + lyc_res.status + ")");
        }
        return lyc_res.json();
    }).catch(function (lyc_err) {
        if (location.protocol === "file:" && window.LiangMockData && LiangMockData[lyc_url]) {
            console.warn("[liang] fetch 被拦截，已回退到内嵌数据：", lyc_url);
            return Promise.resolve(JSON.parse(JSON.stringify(LiangMockData[lyc_url])));
        }
        throw lyc_err;
    });
}

function liangReadList(lyc_key) {
    try {
        var lyc_value = JSON.parse(localStorage.getItem(lyc_key));
        return Array.isArray(lyc_value) ? lyc_value : [];
    } catch (lyc_err) { return []; }
}

var LiangCatalog = {
    merge: function (lyc_base) {
        if(location.protocol !== 'file:') return lyc_base;
        var lyc_deleted = liangReadList("liang_admin_deleted");
        return lyc_base.concat(liangReadList("liang_admin_extra")).filter(function (lyc_g) {
            return lyc_g && Number.isFinite(lyc_g.id) && typeof lyc_g.name === "string" &&
                typeof lyc_g.brand === "string" && lyc_g.price > 0 &&
                /^img\/[a-zA-Z0-9_./-]+$/.test(lyc_g.img) && lyc_deleted.indexOf(lyc_g.id) === -1;
        });
    }
};

/* 前后台共用同一商品视图，秒杀也按 id 读取最新名称、图片和售价。 */
function liangFetchJSON(lyc_url) {
    return liangLoadJSON(lyc_url).then(function (lyc_res) {
        if (lyc_url === "data/products.json") lyc_res.data = LiangCatalog.merge(lyc_res.data);
        if (lyc_url !== "data/seckill.json") return lyc_res;
        return liangFetchJSON("data/products.json").then(function (lyc_catalog) {
            lyc_res.data = lyc_res.data.map(function (lyc_sale) {
                var lyc_product = lyc_catalog.data.find(function (lyc_g) { return lyc_g.id === lyc_sale.id; });
                if (!lyc_product || lyc_product.stock <= 0) return null;
                return Object.assign({}, lyc_sale, {
                    img: lyc_product.img, name: lyc_product.name, brand: lyc_product.brand,
                    price: lyc_product.price, originalPrice: lyc_product.marketPrice
                });
            }).filter(Boolean);
            return lyc_res;
        });
    });
}

function liangEscape(lyc_value) {
    return String(lyc_value == null ? "" : lyc_value).replace(/[&<>"']/g, function (lyc_c) {
        return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[lyc_c];
    });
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
function liangToast(lyc_msg, lyc_duration) {
    var lyc_el = document.querySelector(".liang-toast");
    if (!lyc_el) {
        lyc_el = document.createElement("div");
        lyc_el.className = "liang-toast";
        document.body.appendChild(lyc_el);
    }
    lyc_el.textContent = lyc_msg;
    /* 强制回流后再加类名，保证连续调用也有过渡效果 */
    void lyc_el.offsetWidth;
    lyc_el.classList.add("liang-show");
    clearTimeout(lyc_el._timer);
    lyc_el._timer = setTimeout(function () {
        lyc_el.classList.remove("liang-show");
    }, lyc_duration || 1600);
}

/* ---------- 购物车本地数据（localStorage 模拟数据库表） ---------- */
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
        localStorage.setItem(this.KEY, JSON.stringify(lyc_list));
        this.refreshBadge();
    },
    add: function (lyc_item) {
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
        this.write(lyc_list);
        return true;
    },
    remove: function (lyc_id, lyc_spec) {
        var lyc_list = this.read().filter(function (lyc_g) {
            return !(lyc_g.id === lyc_id && lyc_g.spec === lyc_spec);
        });
        this.write(lyc_list);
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
    var lyc_entries = [['首页','index.html'],['分类','category.html'],['商品频道','channel.html'],['领券中心','coupons.html'],['收藏','favorites.html'],['我的订单','orders.html'],['秒杀','seckill.html'],['商品详情','detail.html?id=1'],['消息','messages.html'],['购物车','cart.html'],['个人中心','profile.html'],['登录','login.html'],['注册','register.html'],['设置','settings.html'],['商品管理','admin.html'],['评价分析与 AI 导购','ai.html']];
    var lyc_menu = document.createElement('details'); lyc_menu.className = 'liang-quick-nav';
    var lyc_trigger = document.createElement('summary'); lyc_trigger.textContent = '•••'; lyc_trigger.setAttribute('aria-label','更多页面'); lyc_trigger.title = '更多页面'; lyc_menu.appendChild(lyc_trigger);
    var lyc_nav = document.createElement('nav'); lyc_nav.setAttribute('aria-label','更多页面');
    lyc_entries.forEach(function (lyc_item) { var lyc_a = document.createElement('a'); lyc_a.href = lyc_item[1]; lyc_a.textContent = lyc_item[0]; if (lyc_item[1] === 'admin.html') lyc_a.setAttribute('data-lyc-admin', ''); lyc_nav.appendChild(lyc_a); });
    lyc_menu.appendChild(lyc_nav); lyc_host.appendChild(lyc_menu);
    /* lyc_0817 · 2026-12-10 15:05:00 · DeepSeek-V4.1-Flash · 后台入口分角色 —— 「商品管理」只对管理员展示，普通用户登录后不显示，登录状态刷新时同步更新 */
    function lyc_syncAdmin() { var lyc_a = lyc_nav.querySelector('[data-lyc-admin]'); if (lyc_a) lyc_a.style.display = LiangAuth.isAdmin() ? '' : 'none'; }
    lyc_syncAdmin();
    document.addEventListener('liang:user', lyc_syncAdmin);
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
    KEY: "liang_user_info",
    read: function () {
        try {
            return JSON.parse(localStorage.getItem(this.KEY)) || null;
        } catch (lyc_e) {
            return null;
        }
    },
    write: function (lyc_user) {
        localStorage.setItem(this.KEY, JSON.stringify(lyc_user));
        if (lyc_user.phone) localStorage.setItem("liang_profile_" + lyc_user.phone, JSON.stringify(lyc_user));
    }
};

/* lyc_0817 · 2026-12-09 11:36:20 · DeepSeek-V4.1-Flash · 静态托管只读兜底 —— 部署到 GitHub Pages 等纯静态环境后
   /api 无人应答，此处改用同目录 data/*.json 就地组装接口数据，保证商品列表、详情、评价、分类仍可浏览；
   仅当接口出现 404/405 或网络中断时启用，本机运行 Express 后端（node backend/server.js）时完全不触发。 */
var LiangStaticApi = (function () {
    var lyc_cache = {};
    function lyc_read(lyc_name) {
        if (!lyc_cache[lyc_name]) {
            /* 页面既可能在站点根目录，也可能在 frontend/ 子目录，两种相对路径依次尝试 */
            var lyc_urls = ['data/' + lyc_name + '.json', '../data/' + lyc_name + '.json'];
            function lyc_try(lyc_i) {
                if (lyc_i >= lyc_urls.length) throw Error('静态数据缺失：data/' + lyc_name + '.json');
                return fetch(lyc_urls[lyc_i], { cache: 'no-store' }).then(function (lyc_res) {
                    if (!lyc_res.ok) return lyc_try(lyc_i + 1);
                    return lyc_res.json();
                }, function () { return lyc_try(lyc_i + 1); });
            }
            lyc_cache[lyc_name] = lyc_try(0)
                /* 本地 JSON 是 {code,msg,data} 信封结构，取出 data 与后端返回保持一致 */
                .then(function (lyc_packet) { return lyc_packet && lyc_packet.data ? lyc_packet.data : lyc_packet; })
                .catch(function (lyc_err) { delete lyc_cache[lyc_name]; throw lyc_err; });
        }
        return lyc_cache[lyc_name];
    }
    function lyc_fail(lyc_status, lyc_msg) {
        return Promise.reject(Object.assign(Error(lyc_msg), { status: lyc_status }));
    }
    function lyc_list(lyc_name) { return lyc_read(lyc_name).then(function (lyc_data) { return LiangCatalog.merge(lyc_data); }); }
    return {
        resolve: function (lyc_path) {
            var lyc_route = String(lyc_path).split('?')[0];
            var lyc_query = String(lyc_path).split('?')[1] || '';
            var lyc_params = new URLSearchParams(lyc_query);
            var lyc_head = lyc_route.split('/')[0];
            if (lyc_head === 'shop') {
                var lyc_rest = lyc_route.slice('shop/'.length);
                if (lyc_rest === 'products') {
                    return lyc_list('products').then(function (lyc_data) {
                        var lyc_q = String(lyc_params.get('q') || '').trim().toLowerCase();
                        if (!lyc_q) return lyc_data;
                        return lyc_data.filter(function (lyc_g) {
                            return (lyc_g.name + ' ' + lyc_g.brand).toLowerCase().indexOf(lyc_q) > -1;
                        });
                    });
                }
                if (lyc_rest.indexOf('products/') === 0) {
                    var lyc_id = Number(lyc_rest.slice('products/'.length));
                    return lyc_list('products').then(function (lyc_data) {
                        var lyc_hit = lyc_data.find(function (lyc_g) { return lyc_g.id === lyc_id; });
                        return lyc_hit || lyc_fail(404, '商品不存在：' + lyc_id);
                    });
                }
                if (lyc_rest === 'comments') {
                    return lyc_list('comments').then(function (lyc_data) {
                        var lyc_pid = Number(lyc_params.get('productId'));
                        if (!lyc_pid) return lyc_data;
                        return lyc_data.filter(function (lyc_c) { return Number(lyc_c.productId) === lyc_pid; });
                    });
                }
                if (lyc_rest === 'categories') return lyc_list('categories');
                /* 页面文案覆盖值留空，静态 HTML 原文即为默认文案 */
                if (lyc_rest.indexOf('content/') === 0) return Promise.resolve({ values: {} });
                return lyc_fail(404, '静态演示版无此接口：' + lyc_path);
            }
            if (lyc_head === 'auth') return lyc_fail(401, '静态演示版未接入登录服务');
            if (lyc_head === 'admin') return lyc_fail(401, '静态演示版未接入后台管理服务');
            if (lyc_head === 'ai') return lyc_fail(503, '静态演示版未接入 AI 服务，请在本机运行后端体验');
            return lyc_fail(503, '静态演示版无此接口：' + lyc_path);
        }
    };
})();

/* lyc_0817 · 2026-12-10 13:50:00 · DeepSeek-V4.1-Flash · 登录守卫 —— 浏览页保持开放，凡是涉及个人数据与写操作的地方一律先要求登录。
 * 守卫分三档：guardPage 进页即拦截；require 在动作发生前拦截；loginURL 负责回跳到来源页。 */
var LiangAuth = {
    /* 当前用户（localStorage 缓存，登录成功由 liangCurrentUser 写入） */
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

/* 这些页面的全部内容都属于「已登录用户」，一进来就拦 */
(function () {
    var lyc_private = ['cart.html', 'profile.html', 'settings.html', 'messages.html', 'orders.html', 'favorites.html'];
    var lyc_name = location.pathname.split('/').pop() || 'index.html';
    if (lyc_private.indexOf(lyc_name) > -1 && !LiangAuth.isLogged()) location.replace(LiangAuth.loginURL());
})();


/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · JSON 请求与鉴权：向本站接口发送会话，读接口对匿名开放，写接口由页面守卫拦截。 */
async function liangAPI(lyc_path, lyc_method, lyc_body) {
    const lyc_token=sessionStorage.getItem('liang_token'),lyc_headers={'Content-Type':'application/json'};
    if(lyc_token) lyc_headers.Authorization='Bearer '+lyc_token;
    let lyc_res=null,lyc_packet=null,lyc_offline=false;
    try{
        lyc_res=await fetch('/api/'+lyc_path,{method:lyc_method||'GET',headers: lyc_headers,body:lyc_body && JSON.stringify(lyc_body),cache:'no-store'});
        if(lyc_res.ok) lyc_packet=await lyc_res.json();
        else if(lyc_res.status!==404 && lyc_res.status!==405) lyc_packet=await lyc_res.json().catch(()=>({message:'接口异常（'+lyc_res.status+'）'}));
    }catch(lyc_e){lyc_offline=true;}
    /* 纯静态托管（GitHub Pages）没有 /api，回退到本地 JSON 只读数据 */
    if(lyc_offline||!lyc_res||lyc_res.status===404||lyc_res.status===405) return LiangStaticApi.resolve(lyc_path);
    if(!lyc_res.ok){
        if(lyc_res.status===401 && (lyc_path==='auth/me'||lyc_path.startsWith('admin/'))){
            sessionStorage.removeItem('liang_token');localStorage.removeItem(LiangUser.KEY);
            if(lyc_path.startsWith('admin/'))location.replace('login.html?next=admin');
        }
        throw Object.assign(Error(lyc_packet.message||lyc_packet.msg),{status:lyc_res.status});
    }
    return lyc_packet.data;
}
async function liangCurrentUser(){
    try {const lyc_account=await liangAPI('auth/me');let profile={};
        try {profile=JSON.parse(localStorage.getItem('liang_profile_'+lyc_account.phone))||{};}catch(lyc_e){}
        /* lyc_0817 · 2026-12-10 13:40:00 · DeepSeek-V4.1-Flash · root 显示为管理员，其余按手机号后四位 */
        const lyc_user=Object.assign({nickname: lyc_account.phone==='root' ? '管理员' : '用户'+lyc_account.phone.slice(-4)},profile,lyc_account);LiangUser.write(lyc_user);
        /* lyc_0817 · 2026-12-10 15:05:00 · DeepSeek-V4.1-Flash · 用户就绪通知 —— 角色确定后广播，后台入口按管理员身份重新显示或隐藏 */
        document.dispatchEvent(new CustomEvent('liang:user',{detail: lyc_user}));
        return lyc_user;
    } catch(lyc_e){if(lyc_e.status!==401)liangToast('无法读取登录状态');return null;}
}

/* lyc_0817 · 2026-12-07 14:05:00 · DeepSeek-V4.1-Flash · 页面内容配置 —— 从后台读取本页文案覆盖值，按 data-cfg 属性回填，接口不可用时保留静态 HTML 原文。 */
var LiangContent = (function () {
    var lyc_values = {};
    function lyc_pageKey() {
        var lyc_parts = location.pathname.split("/").filter(Boolean);
        if (['favorites.html','orders.html','channel.html','coupons.html'].includes(lyc_parts.at(-1))) return 'global';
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
        if (lyc_scope.nodeType === 1 && lyc_scope.matches && lyc_scope.matches("[data-cfg],[data-cfg-href],[data-cfg-src],[data-cfg-placeholder]")) {
            lyc_applyOne(lyc_scope);
        }
        lyc_list.querySelectorAll("[data-cfg],[data-cfg-href],[data-cfg-src],[data-cfg-placeholder]").forEach(lyc_applyOne);
    }
    function lyc_applyOne(lyc_el) {
        var lyc_v;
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
        if (location.protocol === "file:") return Promise.resolve();
        return fetch("/api/shop/content/" + lyc_pageKey(), { cache: "no-store" })
            .then(function (lyc_res) { return lyc_res.ok ? lyc_res.json() : null; })
            .then(function (lyc_packet) {
                lyc_values = (lyc_packet && lyc_packet.data && lyc_packet.data.values) || {};
            })
            .catch(function () { lyc_values = {}; });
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
    return {
        load: lyc_load,
        apply: lyc_fill,
        get: function (lyc_key) { return lyc_values[lyc_key]; },
        ready: function (lyc_fn) { lyc_load().then(function () { lyc_fill(document); lyc_fn && lyc_fn(); }); lyc_watch(); }
    };
})();

document.addEventListener("DOMContentLoaded", function () { LiangContent.ready(); });
window.addEventListener("load", function () { LiangContent.apply(document); });


document.addEventListener("DOMContentLoaded", function () {
    LiangCart.refreshBadge();
    liangInitBacktop();
    liangInitHeaderBack();
    liangInitQuickNavigation();
    /* lyc_0817 · 2026-12-10 13:52:00 · DeepSeek-V4.1-Flash · 会话兜底 —— 有令牌却没有用户缓存时补齐，避免守卫误判为未登录 */
    if (sessionStorage.getItem('liang_token') && !LiangUser.read()) liangCurrentUser();
});
