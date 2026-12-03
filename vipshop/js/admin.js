/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 商城管理：真实接口分页、增删改及 Canvas 仪表盘。 */

var LiangAdmin = {
    ent: "goods",      /* 当前实体：goods / category / comment */
    kw: "",            /* 搜索关键词 */
    page: 1,           /* 当前页 */
    size: 5,           /* 每页条数 */
    editing: null      /* 正在编辑的记录，null 表示新增 */
};

/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 后台列表与图表分别读取分页和聚合接口。 */
var adminBase={goods:[],categories:[],pageRows:[]}, liangRequest=0;
function adminCategories(){return adminBase.categories;}
function adminRows(){return adminBase.pageRows;}
function adminEntity(){return {goods:'products',category:'categories',comment:'comments'}[LiangAdmin.ent];}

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

async function adminRender() {
    var generation=++liangRequest;
    try {
        const [data,stats,goods]=await Promise.all([liangAPI('admin/'+adminEntity()+'?'+new URLSearchParams({page:LiangAdmin.page,size:LiangAdmin.size,q:LiangAdmin.kw})),liangAPI('admin/stats'),liangAPI('shop/products')]);
        if(generation!==liangRequest)return;
        adminBase.categories=stats.categories;adminBase.goods=goods;
        var pageRows=data.list.map(r=>LiangAdmin.ent==='category'?Object.assign({},r,stats.categories.find(c=>c.id===r.id)):r);
        adminBase.pageRows=pageRows;LiangAdmin.page=data.page;
        var totalPage=Math.max(1,Math.ceil(data.total/data.size));
        document.getElementById('liangStatCount').textContent=stats.count;
        document.getElementById('liangStatStock').textContent=stats.stock;
        document.getElementById('liangStatSales').textContent=stats.sales;
        adminHeadEl.innerHTML=ADMIN_HEAD[LiangAdmin.ent];adminSearchEl.placeholder=ADMIN_PLACEHOLDER[LiangAdmin.ent];

    if (!pageRows.length) {
        adminListEl.innerHTML = '<p class="liang-admin-empty">没有匹配的记录</p>';
    } else {
        adminListEl.innerHTML = pageRows.map(adminRowHTML).join("");
    }

    document.getElementById("liangPageInfo").textContent = LiangAdmin.page + " / " + totalPage;
    document.getElementById("liangAdminTip").textContent = "共 " + data.total + " 条记录，每页 " + LiangAdmin.size + " 条";
    document.getElementById("liangPagePrev").disabled = LiangAdmin.page <= 1;
    document.getElementById("liangPageNext").disabled = LiangAdmin.page >= totalPage;

    drawCharts();
    }catch(e){if(generation===liangRequest){adminListEl.textContent='加载失败：'+e.message;adminBase.pageRows=[];}}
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
            { key: "marketPrice", label: "市场价(¥)", type: "number", placeholder: "留空使用售价" },
            { key: "img", label: "商品主图", type: "text", placeholder: "img/products/product-1-1.webp" },
            { key: "gallery", label: "详情图集", type: "textarea", list: true, placeholder: "每行一条本地图片路径" },
            { key: "desc", label: "详情描述", type: "textarea", placeholder: "填写商品材质、款式等信息" },
            { key: "specLabel", label: "规格名称", type: "text", placeholder: "如：尺码" },
            { key: "specs", label: "规格选项", type: "textarea", list: true, placeholder: "每行一个规格，如 37、38" }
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

    var fields = adminFormFields();
    sheetForm.innerHTML = fields.map(function (f) {
        var val = isEdit && row[f.key] != null ? row[f.key] : (f.options ? f.options[0] : f.key === "img" ? (adminBase.goods[0]?.img || "") : "");
        if(f.list && Array.isArray(val)) val=val.join("\n");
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

/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 表单提交成功后重新获取列表和统计。 */
async function adminSave(){
    const row=LiangAdmin.editing,btn=document.getElementById('liangSheetSave'),payload={};
    for(const f of adminFormFields()){
        const value=adminFieldValue(f.key);
        payload[f.key]=f.list?(value?value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean):[]):value;
    }
    if(LiangAdmin.ent==='goods'){payload.marketPrice=payload.marketPrice||payload.price;payload.specLabel=payload.specLabel||'规格';}
    if(LiangAdmin.ent==='comment'){payload.user=payload.user||'匿名';payload.time=payload.time||new Date().toISOString().slice(0,10);}
    btn.disabled=true;
    try{await liangAPI('admin/'+adminEntity()+(row?'/'+row.id:''),row?'PUT':'POST',payload);adminCloseSheet();await adminRender();liangToast('已保存');}
    catch(e){liangToast(e.message);}finally{btn.disabled=false;}
}
async function adminDelete(id){
    if(!confirm('确认删除这条记录？删除商品也会删除它的评价。'))return;
    try{await liangAPI('admin/'+adminEntity()+'/'+encodeURIComponent(id),'DELETE');await adminRender();liangToast('已删除');}catch(e){liangToast(e.message);}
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

adminRender();
