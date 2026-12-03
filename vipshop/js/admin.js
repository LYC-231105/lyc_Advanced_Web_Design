/* ============================================================
   唯品会特卖商城 - 后台管理脚本
   24001010817 梁钰承
   JS效果：fetch渲染列表、实体切换、关键词搜索、分页、
          新增/编辑/删除（localStorage 本地持久化）、
          canvas 仪表盘图表（柱状图 + 环形图，数据由接口实时计算）
   数据接口：data/products.json、data/categories.json、data/comments.json
   ============================================================ */

/* lyc_0817 · 2026-12-01 16:40:00 · DeepSeek-V4.1-Flash · 后台仪表盘与三实体管理 —— 按实体切换数据源，分页与增删改统一走 localStorage，图表由商品接口实时汇总绘制。 */

var LiangAdmin = {
    ent: "goods",      /* 当前实体：goods / category / comment */
    kw: "",            /* 搜索关键词 */
    page: 1,           /* 当前页 */
    size: 5,           /* 每页条数 */
    editing: null      /* 正在编辑的记录，null 表示新增 */
};

/* localStorage 键名：每类实体分别保存新增、删除、编辑三份变更 */
var ADMIN_KEYS = {
    goodsAdd: "liang_admin_extra",
    goodsDel: "liang_admin_deleted",
    goodsEdit: "liang_admin_goods_edit",
    catAdd: "liang_admin_cat_add",
    catDel: "liang_admin_cat_del",
    catEdit: "liang_admin_cat_edit",
    cmtAdd: "liang_admin_cmt_add",
    cmtDel: "liang_admin_cmt_del",
    cmtEdit: "liang_admin_cmt_edit"
};

/* 接口原始数据 */
var adminBase = { goods: [], categories: [], comments: [] };

/* ---------- localStorage 读写 ---------- */
function adminReadList(key) { return liangReadList(key); }
function adminWriteList(key, arr) { localStorage.setItem(key, JSON.stringify(arr)); }
function adminReadMap(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; }
}
function adminWriteMap(key, map) { localStorage.setItem(key, JSON.stringify(map)); }

/* ---------- 商品数据：接口数据 + 本地新增 - 本地删除 + 本地编辑 ---------- */
function adminGoods() {
    var edits = adminReadMap(ADMIN_KEYS.goodsEdit);
    return LiangCatalog.merge(adminBase.goods).map(function (g) {
        var patch = edits[g.id];
        if (!patch) return g;
        return Object.assign({}, g, patch);
    });
}

/* ---------- 分类数据：接口数据 + 本地变更，并统计该分类下的商品数与销量 ---------- */
function adminCategories() {
    var del = adminReadList(ADMIN_KEYS.catDel);
    var edits = adminReadMap(ADMIN_KEYS.catEdit);
    var goods = adminGoods();
    var list = adminBase.categories.concat(adminReadList(ADMIN_KEYS.catAdd))
        .filter(function (c) { return c && typeof c.name === "string" && del.indexOf(c.name) === -1; })
        .map(function (c) {
            return edits[c.name] ? Object.assign({}, c, { name: edits[c.name] }) : c;
        });
    return list.map(function (c) {
        var own = goods.filter(function (g) { return g.category === c.name; });
        return {
            name: c.name,
            count: own.length,
            sales: own.reduce(function (s, g) { return s + (g.sales || 0); }, 0),
            sort: c.sections ? c.sections.length : 0
        };
    });
}

/* ---------- 评价数据：接口数据 + 本地变更 ---------- */
function adminComments() {
    var del = adminReadList(ADMIN_KEYS.cmtDel);
    var edits = adminReadMap(ADMIN_KEYS.cmtEdit);
    var list = adminBase.comments.map(function (c, i) {
        return Object.assign({ id: "c" + i }, c);
    }).concat(adminReadList(ADMIN_KEYS.cmtAdd));
    return list.filter(function (c) { return del.indexOf(c.id) === -1; }).map(function (c) {
        return edits[c.id] ? Object.assign({}, c, edits[c.id]) : c;
    });
}

/* ---------- 按实体取当前数据 ---------- */
function adminRows() {
    if (LiangAdmin.ent === "goods") return adminGoods();
    if (LiangAdmin.ent === "category") return adminCategories();
    return adminComments();
}

/* ---------- 关键词过滤（三个实体各按自己的字段搜索） ---------- */
function adminFilter(rows) {
    var kw = LiangAdmin.kw;
    if (!kw) return rows;
    if (LiangAdmin.ent === "goods") {
        return rows.filter(function (g) {
            return g.name.indexOf(kw) > -1 || g.brand.indexOf(kw) > -1 || (g.category || "").indexOf(kw) > -1;
        });
    }
    if (LiangAdmin.ent === "category") {
        return rows.filter(function (c) { return c.name.indexOf(kw) > -1; });
    }
    return rows.filter(function (c) {
        return c.content.indexOf(kw) > -1 || (c.user || "").indexOf(kw) > -1;
    });
}

/* ---------- 表格渲染 ---------- */
var adminListEl = document.getElementById("liangAdminList");
var adminHeadEl = document.getElementById("liangAdminHead");
var adminSearchEl = document.getElementById("liangAdminSearch");
var adminAddBtn = document.getElementById("liangAdminAddBtn");

var ADMIN_HEAD = {
    goods: '<span style="width:44px"></span><span class="liang-admin-name">商品名称</span>'
        + '<span class="liang-admin-price">售价</span><span class="liang-admin-stock">库存</span>'
        + '<span class="liang-admin-act">操作</span>',
    category: '<span class="liang-admin-name">分类名称</span><span class="liang-admin-price">商品数</span>'
        + '<span class="liang-admin-stock">栏目</span><span class="liang-admin-act">操作</span>',
    comment: '<span class="liang-admin-name">评价内容</span><span class="liang-admin-price">星级</span>'
        + '<span class="liang-admin-act">操作</span>'
};

var ADMIN_PLACEHOLDER = {
    goods: "按商品名/品牌/分类搜索",
    category: "按分类名称搜索",
    comment: "按评价内容/昵称搜索"
};

function adminRowHTML(row) {
    var id = liangEscape(String(row.id || row.name));
    var act = '<span class="liang-admin-act">'
        + '<button type="button" class="liang-admin-edit" data-act="edit" data-id="' + id + '">编辑</button>'
        + '<button type="button" class="liang-admin-del" data-act="del" data-id="' + id + '">删除</button>'
        + '</span>';

    if (LiangAdmin.ent === "goods") {
        return "<div class='liang-admin-row'>"
            + "<img src='" + liangEscape(row.img) + "' alt='" + liangEscape(row.name) + "'>"
            + "<div class='liang-admin-name'><a href='detail.html?id=" + row.id + "'><span>"
            + liangEscape(row.brand) + " " + liangEscape(row.name) + "</span></a>"
            + "<small>" + liangEscape(row.category || "未分类") + " · 销量" + (row.sales || 0) + "</small></div>"
            + "<span class='liang-admin-price'>¥" + row.price + "</span>"
            + "<span class='liang-admin-stock'>" + (row.stock || 0) + "</span>"
            + act + "</div>";
    }
    if (LiangAdmin.ent === "category") {
        return "<div class='liang-admin-row liang-admin-row-plain'>"
            + "<div class='liang-admin-name'><span>" + liangEscape(row.name) + "</span>"
            + "<small>累计销量 " + row.sales + "</small></div>"
            + "<span class='liang-admin-price'>" + row.count + "</span>"
            + "<span class='liang-admin-stock'>" + row.sort + "</span>"
            + act + "</div>";
    }
    var stars = "";
    for (var i = 0; i < 5; i++) stars += i < row.stars ? "★" : "☆";
    return "<div class='liang-admin-row liang-admin-row-plain'>"
        + "<div class='liang-admin-name'><span>" + liangEscape(row.content) + "</span>"
        + "<small>" + liangEscape(row.user || "匿名") + " · 商品 " + row.productId + " · " + liangEscape(row.time || "") + "</small></div>"
        + "<span class='liang-admin-price liang-admin-stars'>" + stars + "</span>"
        + act + "</div>";
}

function adminRender() {
    /* 统计卡与仪表盘始终按全部商品计算，不受搜索影响 */
    var all = adminGoods();
    document.getElementById("liangStatCount").textContent = all.length;
    document.getElementById("liangStatStock").textContent = all.reduce(function (s, g) { return s + (g.stock || 0); }, 0);
    document.getElementById("liangStatSales").textContent = all.reduce(function (s, g) { return s + (g.sales || 0); }, 0);

    adminHeadEl.innerHTML = ADMIN_HEAD[LiangAdmin.ent];
    adminSearchEl.placeholder = ADMIN_PLACEHOLDER[LiangAdmin.ent];

    var rows = adminFilter(adminRows());
    var totalPage = Math.max(1, Math.ceil(rows.length / LiangAdmin.size));
    if (LiangAdmin.page > totalPage) LiangAdmin.page = totalPage;
    var start = (LiangAdmin.page - 1) * LiangAdmin.size;
    var pageRows = rows.slice(start, start + LiangAdmin.size);

    if (!pageRows.length) {
        adminListEl.innerHTML = '<p class="liang-admin-empty">没有匹配的记录</p>';
    } else {
        adminListEl.innerHTML = pageRows.map(adminRowHTML).join("");
    }

    document.getElementById("liangPageInfo").textContent = LiangAdmin.page + " / " + totalPage;
    document.getElementById("liangAdminTip").textContent = "共 " + rows.length + " 条记录，每页 " + LiangAdmin.size + " 条";
    document.getElementById("liangPagePrev").disabled = LiangAdmin.page <= 1;
    document.getElementById("liangPageNext").disabled = LiangAdmin.page >= totalPage;

    drawCharts();
}

/* ---------- 仪表盘图表：canvas 手绘，数据来自商品接口 ---------- */
var CHART_COLORS = ["#f10180", "#ff5bac", "#ffa6c9", "#c2185b", "#ffc1d6"];

function chartCanvas(el) {
    var dpr = window.devicePixelRatio || 1;
    var w = Math.max(200, el.parentNode.clientWidth - 24);
    var h = 150;
    el.style.width = w + "px";
    el.style.height = h + "px";
    el.width = w * dpr;
    el.height = h * dpr;
    var ctx = el.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h };
}

/* 柱状图：各分类在售商品数（canvas + requestAnimationFrame 生长动画） */
function drawBarChart(animate) {
    var el = document.getElementById("liangChartBar");
    if (!el) return;
    var data = adminCategories();
    var peak = Math.max.apply(null, data.map(function (d) { return d.count; }).concat([1]));
    var max = Math.ceil(peak * 1.15);   /* 顶部留白，避免柱顶数字与刻度重叠 */
    var box = chartCanvas(el), ctx = box.ctx;
    var padL = 22, padB = 20, padT = 10;
    var barW = (box.w - padL) / Math.max(1, data.length);

    function frame(progress) {
        ctx.clearRect(0, 0, box.w, box.h);
        /* 参考线与刻度 */
        ctx.font = "10px sans-serif";
        for (var i = 0; i <= 2; i++) {
            var y = padT + (box.h - padT - padB) * i / 2;
            ctx.strokeStyle = "#ededed";
            ctx.beginPath();
            ctx.moveTo(padL, y);
            ctx.lineTo(box.w, y);
            ctx.stroke();
            ctx.fillStyle = "#999";
            ctx.fillText(String(Math.round(max - max * i / 2)), 0, y + 3);
        }
        data.forEach(function (d, i) {
            var bh = (box.h - padT - padB) * (d.count / max) * progress;
            var x = padL + barW * i + barW * 0.22;
            var w = barW * 0.56;
            var y = box.h - padB - bh;
            ctx.fillStyle = CHART_COLORS[i % CHART_COLORS.length];
            ctx.fillRect(x, y, w, bh);
            ctx.fillStyle = "#222";
            ctx.font = "bold 11px sans-serif";
            if (progress > 0.55) ctx.fillText(String(d.count), x + w / 2 - 5, y - 4);
            ctx.fillStyle = "#666";
            ctx.font = "11px sans-serif";
            ctx.fillText(d.name, padL + barW * i + barW * 0.2, box.h - 5);
        });
    }

    /* 非动画重绘（窗口尺寸变化、截图）：直接绘制最终状态 */
    if (animate === false) { frame(1); return; }

    /* 动画：600ms 内柱体从 0 生长到实际高度（定时器驱动，并设兜底直接绘制最终状态） */
    var t0 = Date.now();
    var timer = setInterval(function () {
        var p = Math.min(1, (Date.now() - t0) / 600);
        frame(p * p * (3 - 2 * p));
        if (p >= 1) { clearInterval(timer); timer = null; }
    }, 16);
    setTimeout(function () {
        if (timer) { clearInterval(timer); timer = null; }
        frame(1);
    }, 760);
}

/* 环形图：各分类累计销量占比 */
function drawRingChart() {
    var el = document.getElementById("liangChartRing");
    if (!el) return;
    var data = adminCategories();
    var box = chartCanvas(el), ctx = box.ctx;
    var total = data.reduce(function (s, d) { return s + d.sales; }, 0) || 1;
    var cx = 58, cy = box.h / 2, r = 46, r2 = 26;
    var start = -Math.PI / 2;

    data.forEach(function (d, i) {
        var angle = Math.PI * 2 * (d.sales / total);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, start, start + angle);
        ctx.closePath();
        ctx.fillStyle = CHART_COLORS[i % CHART_COLORS.length];
        ctx.fill();
        start += angle;
    });
    /* 中心留白形成环形 */
    ctx.beginPath();
    ctx.arc(cx, cy, r2, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();

    /* 图例 */
    var lx = 118, ly = 20;
    data.forEach(function (d, i) {
        ctx.fillStyle = CHART_COLORS[i % CHART_COLORS.length];
        ctx.fillRect(lx, ly - 8, 9, 9);
        ctx.fillStyle = "#333";
        ctx.font = "11px sans-serif";
        ctx.fillText(d.name + " " + (d.sales / total * 100).toFixed(1) + "%", lx + 14, ly);
        ly += 19;
    });
}

function drawCharts() {
    drawBarChart(true);
    drawRingChart();
}

/* 窗口尺寸变化时重绘：跳过生长动画，只保留最终状态 */
function redrawCharts() {
    drawBarChart(false);
    drawRingChart();
}

/* ---------- 弹层表单：字段按实体动态生成 ---------- */
var sheetMask = document.getElementById("liangSheetMask");
var sheet = document.getElementById("liangSheet");
var sheetForm = document.getElementById("liangSheetForm");

function adminFormFields() {
    var catNames = adminCategories().map(function (c) { return c.name; });
    if (LiangAdmin.ent === "goods") {
        return [
            { key: "brand", label: "品牌", type: "text", placeholder: "如：PUMA 彪马" },
            { key: "name", label: "商品名", type: "text", placeholder: "请输入商品名称" },
            { key: "price", label: "售价(¥)", type: "number", placeholder: "如：199" },
            { key: "stock", label: "库存(件)", type: "number", placeholder: "如：100" },
            { key: "category", label: "分类", type: "select", options: catNames },
            {
                key: "img", label: "商品图", type: "select",
                options: adminBase.goods.map(function (g) { return g.img; }),
                labels: adminBase.goods.map(function (g) { return g.brand + " " + g.name; }),
                skipOnEdit: true
            }
        ];
    }
    if (LiangAdmin.ent === "category") {
        return [{ key: "name", label: "分类名称", type: "text", placeholder: "如：童装" }];
    }
    return [
        {
            key: "productId", label: "所属商品", type: "select",
            options: adminBase.goods.map(function (g) { return String(g.id); }),
            labels: adminBase.goods.map(function (g) { return g.name; })
        },
        { key: "user", label: "昵称", type: "text", placeholder: "如：林*夏" },
        { key: "stars", label: "星级", type: "select", options: ["5", "4", "3", "2", "1"] },
        { key: "content", label: "评价内容", type: "textarea", placeholder: "请输入评价内容" },
        { key: "time", label: "日期", type: "text", placeholder: "如：2026-12-01" }
    ];
}

function adminOpenSheet(row) {
    LiangAdmin.editing = row || null;
    var isEdit = !!row;
    var nameMap = { goods: "商品", category: "分类", comment: "评价" };
    document.getElementById("liangSheetTitle").textContent = (isEdit ? "编辑" : "新增") + nameMap[LiangAdmin.ent];

    var fields = adminFormFields().filter(function (f) { return !(isEdit && f.skipOnEdit); });
    sheetForm.innerHTML = fields.map(function (f) {
        var val = isEdit && row[f.key] != null ? row[f.key] : (f.options ? f.options[0] : "");
        var input;
        if (f.type === "select") {
            input = '<select id="liangF_' + f.key + '">' + f.options.map(function (o, i) {
                var label = f.labels ? f.labels[i] : o;
                return '<option value="' + liangEscape(o) + '"' + (String(o) === String(val) ? " selected" : "") + '>'
                    + liangEscape(label) + "</option>";
            }).join("") + "</select>";
        } else if (f.type === "textarea") {
            input = '<textarea id="liangF_' + f.key + '" rows="3" placeholder="' + f.placeholder + '">' + liangEscape(val) + "</textarea>";
        } else {
            input = '<input id="liangF_' + f.key + '" type="' + f.type + '" value="' + liangEscape(val)
                + '" placeholder="' + (f.placeholder || "") + '">';
        }
        return '<div class="liang-form-item"><label for="liangF_' + f.key + '">' + f.label + "</label>" + input + "</div>";
    }).join("");

    sheetMask.classList.add("liang-show");
    sheet.classList.add("liang-show");
}

function adminCloseSheet() {
    sheetMask.classList.remove("liang-show");
    sheet.classList.remove("liang-show");
    LiangAdmin.editing = null;
}

function adminFieldValue(key) {
    var el = document.getElementById("liangF_" + key);
    return el ? el.value.trim() : "";
}

/* ---------- 保存：按实体分别校验并写入 localStorage ---------- */
function adminSave() {
    var ent = LiangAdmin.ent;
    var row = LiangAdmin.editing;

    if (ent === "goods") {
        var brand = adminFieldValue("brand");
        var name = adminFieldValue("name");
        var price = Number(adminFieldValue("price"));
        var stock = Number(adminFieldValue("stock"));
        if (brand.length < 2) { liangToast("请输入品牌名称"); return; }
        if (name.length < 2) { liangToast("请输入商品名称"); return; }
        if (!Number.isFinite(price) || price <= 0 || price > 999999) { liangToast("售价应大于 0 且不超过 999999"); return; }
        if (!Number.isInteger(stock) || stock < 0 || stock > 999999) { liangToast("库存须为 0 到 999999 的整数"); return; }

        var patch = { brand: brand, name: name, price: price, stock: stock, category: adminFieldValue("category") };
        if (row) {
            var edits = adminReadMap(ADMIN_KEYS.goodsEdit);
            edits[row.id] = patch;
            adminWriteMap(ADMIN_KEYS.goodsEdit, edits);
            liangToast("商品已更新");
        } else {
            var img = adminFieldValue("img");
            var source = adminBase.goods.find(function (g) { return g.img === img; });
            if (!source) { liangToast("请选择有效的本地商品图"); return; }
            var extra = adminReadList(ADMIN_KEYS.goodsAdd);
            extra.push(Object.assign({
                id: Math.max(Date.now(), 1001), marketPrice: Math.round(price * 2.5), img: img, sales: 0,
                gallery: source.gallery.slice(), specs: source.specs.slice(),
                specLabel: source.specLabel || "规格", desc: name
            }, patch));
            adminWriteList(ADMIN_KEYS.goodsAdd, extra);
            liangToast("新增成功！");
        }
    } else if (ent === "category") {
        var catName = adminFieldValue("name");
        if (catName.length < 2) { liangToast("请输入分类名称"); return; }
        if (row) {
            if (catName !== row.name) {
                var catEdits = adminReadMap(ADMIN_KEYS.catEdit);
                catEdits[row.name] = catName;
                adminWriteMap(ADMIN_KEYS.catEdit, catEdits);
            }
            liangToast("分类已更新");
        } else {
            var catAdd = adminReadList(ADMIN_KEYS.catAdd);
            catAdd.push({ name: catName, sections: [] });
            adminWriteList(ADMIN_KEYS.catAdd, catAdd);
            liangToast("分类已新增");
        }
    } else {
        var content = adminFieldValue("content");
        if (content.length < 4) { liangToast("评价内容至少 4 个字"); return; }
        var cmt = {
            productId: Number(adminFieldValue("productId")),
            user: adminFieldValue("user") || "匿名",
            stars: Number(adminFieldValue("stars")),
            content: content,
            time: adminFieldValue("time") || new Date().toISOString().slice(0, 10)
        };
        if (row) {
            var cmtEdits = adminReadMap(ADMIN_KEYS.cmtEdit);
            cmtEdits[row.id] = cmt;
            adminWriteMap(ADMIN_KEYS.cmtEdit, cmtEdits);
            liangToast("评价已更新");
        } else {
            cmt.id = "n" + Date.now();
            var cmtAdd = adminReadList(ADMIN_KEYS.cmtAdd);
            cmtAdd.push(cmt);
            adminWriteList(ADMIN_KEYS.cmtAdd, cmtAdd);
            liangToast("评价已新增");
        }
    }
    adminCloseSheet();
    adminSearchEl.value = "";
    LiangAdmin.kw = "";
    adminRender();
}

/* ---------- 删除 ---------- */
function adminDelete(id) {
    var ent = LiangAdmin.ent;
    if (ent === "goods") {
        var numId = parseInt(id, 10);
        var extra = adminReadList(ADMIN_KEYS.goodsAdd);
        if (extra.some(function (g) { return g.id === numId; })) {
            adminWriteList(ADMIN_KEYS.goodsAdd, extra.filter(function (g) { return g.id !== numId; }));
        } else {
            var deleted = adminReadList(ADMIN_KEYS.goodsDel);
            if (deleted.indexOf(numId) === -1) deleted.push(numId);
            adminWriteList(ADMIN_KEYS.goodsDel, deleted);
        }
        liangToast("商品已删除");
    } else if (ent === "category") {
        var catDel = adminReadList(ADMIN_KEYS.catDel);
        catDel.push(id);
        adminWriteList(ADMIN_KEYS.catDel, catDel);
        liangToast("分类已删除");
    } else {
        var cmtDel = adminReadList(ADMIN_KEYS.cmtDel);
        cmtDel.push(id);
        adminWriteList(ADMIN_KEYS.cmtDel, cmtDel);
        liangToast("评价已删除");
    }
    adminRender();
}

function adminFindRow(id) {
    return adminRows().find(function (r) { return String(r.id || r.name) === String(id); });
}

/* ---------- 事件绑定 ---------- */
document.getElementById("liangAdminTabs").addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-ent]");
    if (!btn) return;
    LiangAdmin.ent = btn.getAttribute("data-ent");
    LiangAdmin.page = 1;
    LiangAdmin.kw = "";
    adminSearchEl.value = "";
    Array.prototype.forEach.call(this.querySelectorAll("button"), function (b) {
        b.classList.toggle("liang-on", b === btn);
    });
    adminRender();
});

adminSearchEl.addEventListener("input", function () {
    LiangAdmin.kw = this.value.trim();
    LiangAdmin.page = 1;
    adminRender();
});

adminAddBtn.addEventListener("click", function () { adminOpenSheet(null); });

adminListEl.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-act]");
    if (!btn) return;
    var id = btn.getAttribute("data-id");
    if (btn.getAttribute("data-act") === "del") {
        adminDelete(id);
    } else {
        var row = adminFindRow(id);
        if (row) adminOpenSheet(row);
    }
});

document.getElementById("liangSheetClose").addEventListener("click", adminCloseSheet);
sheetMask.addEventListener("click", adminCloseSheet);
document.getElementById("liangSheetSave").addEventListener("click", adminSave);

document.getElementById("liangPagePrev").addEventListener("click", function () {
    if (LiangAdmin.page > 1) { LiangAdmin.page--; adminRender(); }
});
document.getElementById("liangPageNext").addEventListener("click", function () {
    LiangAdmin.page++;
    adminRender();
});

window.addEventListener("resize", redrawCharts);

/* ---------- 初始化：依次加载三个接口 ---------- */
Promise.all([
    liangLoadJSON("data/products.json"),
    liangLoadJSON("data/categories.json"),
    liangLoadJSON("data/comments.json")
]).then(function (res) {
    adminBase.goods = res[0].data;
    adminBase.categories = res[1].data;
    adminBase.comments = res[2].data;
    adminRender();
}).catch(function (err) {
    console.error(err);
    liangToast("后台数据加载失败");
});
