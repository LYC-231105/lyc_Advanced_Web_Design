/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 商城管理：真实接口分页、增删改及 Canvas 仪表盘。 */

var LiangAdmin = {
    ent: "goods",      /* 当前实体：goods / category / comment */
    kw: "",            /* 搜索关键词 */
    page: 1,           /* 当前页 */
    size: 5,           /* 每页条数 */
    editing: null      /* 正在编辑的记录，null 表示新增 */
};

/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 后台列表与图表分别读取分页和聚合接口。 */
var lyc_adminBase={goods:[],categories:[],pageRows:[]}, liangRequest=0;
function lyc_adminCategories(){return lyc_adminBase.categories;}
function lyc_adminRows(){return lyc_adminBase.pageRows;}
function lyc_adminEntity(){return {goods:'products',category:'categories',comment:'comments'}[LiangAdmin.ent];}

/* ---------- 表格渲染 ---------- */
var lyc_adminListEl = document.getElementById("liangAdminList");
var lyc_adminHeadEl = document.getElementById("liangAdminHead");
var lyc_adminSearchEl = document.getElementById("liangAdminSearch");
var lyc_adminAddBtn = document.getElementById("liangAdminAddBtn");

var lyc_ADMIN_HEAD = {
    goods: '<span style="width:44px"></span><span class="liang-admin-name">商品名称</span>'
        + '<span class="liang-admin-price">售价</span><span class="liang-admin-stock">库存</span>'
        + '<span class="liang-admin-act">操作</span>',
    category: '<span class="liang-admin-name">分类名称</span><span class="liang-admin-price">商品数</span>'
        + '<span class="liang-admin-stock">栏目</span><span class="liang-admin-act">操作</span>',
    comment: '<span class="liang-admin-name">评价内容</span><span class="liang-admin-price">星级</span>'
        + '<span class="liang-admin-act">操作</span>'
};

var lyc_ADMIN_PLACEHOLDER = {
    goods: "按商品名/品牌/分类搜索",
    category: "按分类名称搜索",
    comment: "按评价内容/昵称搜索"
};

function lyc_adminRowHTML(lyc_row) {
    var lyc_id = liangEscape(String(lyc_row.id || lyc_row.name));
    var lyc_act = '<span class="liang-admin-act">'
        + '<button type="button" class="liang-admin-edit" data-act="edit" data-id="' + lyc_id + '">编辑</button>'
        + '<button type="button" class="liang-admin-del" data-act="del" data-id="' + lyc_id + '">删除</button>'
        + '</span>';

    if (LiangAdmin.ent === "goods") {
        return "<div class='liang-admin-row'>"
            + "<img src='" + liangEscape(lyc_row.img) + "' alt='" + liangEscape(lyc_row.name) + "'>"
            + "<div class='liang-admin-name'><a href='detail.html?id=" + lyc_row.id + "'><span>"
            + liangEscape(lyc_row.brand) + " " + liangEscape(lyc_row.name) + "</span></a>"
            + "<small>" + liangEscape(lyc_row.category || "未分类") + " · 销量" + (lyc_row.sales || 0) + "</small></div>"
            + "<span class='liang-admin-price'>¥" + lyc_row.price + "</span>"
            + "<span class='liang-admin-stock'>" + (lyc_row.stock || 0) + "</span>"
            + lyc_act + "</div>";
    }
    if (LiangAdmin.ent === "category") {
        return "<div class='liang-admin-row liang-admin-row-plain'>"
            + "<div class='liang-admin-name'><span>" + liangEscape(lyc_row.name) + "</span>"
            + "<small>累计销量 " + lyc_row.sales + "</small></div>"
            + "<span class='liang-admin-price'>" + lyc_row.count + "</span>"
            + "<span class='liang-admin-stock'>" + lyc_row.sort + "</span>"
            + lyc_act + "</div>";
    }
    var lyc_stars = "";
    for (var lyc_i = 0; lyc_i < 5; lyc_i++) lyc_stars += lyc_i < lyc_row.stars ? "★" : "☆";
    return "<div class='liang-admin-row liang-admin-row-plain'>"
        + "<div class='liang-admin-name'><span>" + liangEscape(lyc_row.content) + "</span>"
        + "<small>" + liangEscape(lyc_row.user || "匿名") + " · 商品 " + lyc_row.productId + " · " + liangEscape(lyc_row.time || "") + "</small></div>"
        + "<span class='liang-admin-price liang-admin-stars'>" + lyc_stars + "</span>"
        + lyc_act + "</div>";
}

async function lyc_adminRender() {
    var lyc_generation=++liangRequest;
    try {
        const [lyc_data,lyc_stats,lyc_goods]=await Promise.all([liangAPI('admin/'+lyc_adminEntity()+'?'+new URLSearchParams({page:LiangAdmin.page,size:LiangAdmin.size,q:LiangAdmin.kw})),liangAPI('admin/stats'),liangAPI('shop/products')]);
        if(lyc_generation!==liangRequest)return;
        lyc_adminBase.categories=lyc_stats.categories;lyc_adminBase.goods=lyc_goods;
        var lyc_pageRows=lyc_data.list.map(lyc_r=>LiangAdmin.ent==='category'?Object.assign({},lyc_r,lyc_stats.categories.find(lyc_c=>lyc_c.id===lyc_r.id)):lyc_r);
        lyc_adminBase.pageRows=lyc_pageRows;LiangAdmin.page=lyc_data.page;
        var lyc_totalPage=Math.max(1,Math.ceil(lyc_data.total/lyc_data.size));
        document.getElementById('liangStatCount').textContent=lyc_stats.count;
        document.getElementById('liangStatStock').textContent=lyc_stats.stock;
        document.getElementById('liangStatSales').textContent=lyc_stats.sales;
        lyc_adminHeadEl.innerHTML=lyc_ADMIN_HEAD[LiangAdmin.ent];lyc_adminSearchEl.placeholder=lyc_ADMIN_PLACEHOLDER[LiangAdmin.ent];

    if (!lyc_pageRows.length) {
        lyc_adminListEl.innerHTML = '<p class="liang-admin-empty">没有匹配的记录</p>';
    } else {
        lyc_adminListEl.innerHTML = lyc_pageRows.map(lyc_adminRowHTML).join("");
    }

    document.getElementById("liangPageInfo").textContent = LiangAdmin.page + " / " + lyc_totalPage;
    document.getElementById("liangAdminTip").textContent = "共 " + lyc_data.total + " 条记录，每页 " + LiangAdmin.size + " 条";
    document.getElementById("liangPagePrev").disabled = LiangAdmin.page <= 1;
    document.getElementById("liangPageNext").disabled = LiangAdmin.page >= lyc_totalPage;

    lyc_drawCharts();
    }catch(lyc_e){if(lyc_generation===liangRequest){lyc_adminListEl.textContent='加载失败：'+lyc_e.message;lyc_adminBase.pageRows=[];}}
}

/* ---------- 仪表盘图表：canvas 手绘，数据来自商品接口 ---------- */
var lyc_CHART_COLORS = ["#f10180", "#ff5bac", "#ffa6c9", "#c2185b", "#ffc1d6"];

function lyc_chartCanvas(lyc_el) {
    var lyc_dpr = window.devicePixelRatio || 1;
    var lyc_w = Math.max(200, lyc_el.parentNode.clientWidth - 24);
    var lyc_h = 150;
    lyc_el.style.width = lyc_w + "px";
    lyc_el.style.height = lyc_h + "px";
    lyc_el.width = lyc_w * lyc_dpr;
    lyc_el.height = lyc_h * lyc_dpr;
    var lyc_ctx = lyc_el.getContext("2d");
    lyc_ctx.setTransform(lyc_dpr, 0, 0, lyc_dpr, 0, 0);
    lyc_ctx.clearRect(0, 0, lyc_w, lyc_h);
    return { ctx: lyc_ctx, w: lyc_w, h: lyc_h };
}

/* 柱状图：各分类在售商品数（canvas + requestAnimationFrame 生长动画） */
function lyc_drawBarChart(lyc_animate) {
    var lyc_el = document.getElementById("liangChartBar");
    if (!lyc_el) return;
    var lyc_data = lyc_adminCategories();
    var lyc_peak = Math.max.apply(null, lyc_data.map(function (lyc_d) { return lyc_d.count; }).concat([1]));
    var lyc_max = Math.ceil(lyc_peak * 1.15);   /* 顶部留白，避免柱顶数字与刻度重叠 */
    var lyc_box = lyc_chartCanvas(lyc_el), lyc_ctx = lyc_box.ctx;
    var lyc_padL = 22, lyc_padB = 20, lyc_padT = 10;
    var lyc_barW = (lyc_box.w - lyc_padL) / Math.max(1, lyc_data.length);

    function lyc_frame(lyc_progress) {
        lyc_ctx.clearRect(0, 0, lyc_box.w, lyc_box.h);
        /* 参考线与刻度 */
        lyc_ctx.font = "10px sans-serif";
        for (var lyc_i = 0; lyc_i <= 2; lyc_i++) {
            var lyc_y = lyc_padT + (lyc_box.h - lyc_padT - lyc_padB) * lyc_i / 2;
            lyc_ctx.strokeStyle = "#ededed";
            lyc_ctx.beginPath();
            lyc_ctx.moveTo(lyc_padL, lyc_y);
            lyc_ctx.lineTo(lyc_box.w, lyc_y);
            lyc_ctx.stroke();
            lyc_ctx.fillStyle = "#999";
            lyc_ctx.fillText(String(Math.round(lyc_max - lyc_max * lyc_i / 2)), 0, lyc_y + 3);
        }
        lyc_data.forEach(function (lyc_d, lyc_i) {
            var lyc_bh = (lyc_box.h - lyc_padT - lyc_padB) * (lyc_d.count / lyc_max) * lyc_progress;
            var lyc_x = lyc_padL + lyc_barW * lyc_i + lyc_barW * 0.22;
            var lyc_w = lyc_barW * 0.56;
            var lyc_y = lyc_box.h - lyc_padB - lyc_bh;
            lyc_ctx.fillStyle = lyc_CHART_COLORS[lyc_i % lyc_CHART_COLORS.length];
            lyc_ctx.fillRect(lyc_x, lyc_y, lyc_w, lyc_bh);
            lyc_ctx.fillStyle = "#222";
            lyc_ctx.font = "bold 11px sans-serif";
            if (lyc_progress > 0.55) lyc_ctx.fillText(String(lyc_d.count), lyc_x + lyc_w / 2 - 5, lyc_y - 4);
            lyc_ctx.fillStyle = "#666";
            lyc_ctx.font = "11px sans-serif";
            lyc_ctx.fillText(lyc_d.name, lyc_padL + lyc_barW * lyc_i + lyc_barW * 0.2, lyc_box.h - 5);
        });
    }

    /* 非动画重绘（窗口尺寸变化、截图）：直接绘制最终状态 */
    if (lyc_animate === false) { lyc_frame(1); return; }

    /* 动画：600ms 内柱体从 0 生长到实际高度（定时器驱动，并设兜底直接绘制最终状态） */
    var lyc_t0 = Date.now();
    var lyc_timer = setInterval(function () {
        var lyc_p = Math.min(1, (Date.now() - lyc_t0) / 600);
        lyc_frame(lyc_p * lyc_p * (3 - 2 * lyc_p));
        if (lyc_p >= 1) { clearInterval(lyc_timer); lyc_timer = null; }
    }, 16);
    setTimeout(function () {
        if (lyc_timer) { clearInterval(lyc_timer); lyc_timer = null; }
        lyc_frame(1);
    }, 760);
}

/* 环形图：各分类累计销量占比 */
function lyc_drawRingChart() {
    var lyc_el = document.getElementById("liangChartRing");
    if (!lyc_el) return;
    var lyc_data = lyc_adminCategories();
    var lyc_box = lyc_chartCanvas(lyc_el), lyc_ctx = lyc_box.ctx;
    var lyc_total = lyc_data.reduce(function (lyc_s, lyc_d) { return lyc_s + lyc_d.sales; }, 0) || 1;
    var lyc_cx = 58, lyc_cy = lyc_box.h / 2, lyc_r = 46, lyc_r2 = 26;
    var lyc_start = -Math.PI / 2;

    lyc_data.forEach(function (lyc_d, lyc_i) {
        var lyc_angle = Math.PI * 2 * (lyc_d.sales / lyc_total);
        lyc_ctx.beginPath();
        lyc_ctx.moveTo(lyc_cx, lyc_cy);
        lyc_ctx.arc(lyc_cx, lyc_cy, lyc_r, lyc_start, lyc_start + lyc_angle);
        lyc_ctx.closePath();
        lyc_ctx.fillStyle = lyc_CHART_COLORS[lyc_i % lyc_CHART_COLORS.length];
        lyc_ctx.fill();
        lyc_start += lyc_angle;
    });
    /* 中心留白形成环形 */
    lyc_ctx.beginPath();
    lyc_ctx.arc(lyc_cx, lyc_cy, lyc_r2, 0, Math.PI * 2);
    lyc_ctx.fillStyle = "#fff";
    lyc_ctx.fill();

    /* 图例 */
    var lyc_lx = 118, lyc_ly = 20;
    lyc_data.forEach(function (lyc_d, lyc_i) {
        lyc_ctx.fillStyle = lyc_CHART_COLORS[lyc_i % lyc_CHART_COLORS.length];
        lyc_ctx.fillRect(lyc_lx, lyc_ly - 8, 9, 9);
        lyc_ctx.fillStyle = "#333";
        lyc_ctx.font = "11px sans-serif";
        lyc_ctx.fillText(lyc_d.name + " " + (lyc_d.sales / lyc_total * 100).toFixed(1) + "%", lyc_lx + 14, lyc_ly);
        lyc_ly += 19;
    });
}

function lyc_drawCharts() {
    lyc_drawBarChart(true);
    lyc_drawRingChart();
}

/* 窗口尺寸变化时重绘：跳过生长动画，只保留最终状态 */
function lyc_redrawCharts() {
    lyc_drawBarChart(false);
    lyc_drawRingChart();
}

/* ---------- 弹层表单：字段按实体动态生成 ---------- */
var lyc_sheetMask = document.getElementById("liangSheetMask");
var lyc_sheet = document.getElementById("liangSheet");
var lyc_sheetForm = document.getElementById("liangSheetForm");

function lyc_adminFormFields() {
    var lyc_catNames = lyc_adminCategories().map(function (lyc_c) { return lyc_c.name; });
    if (LiangAdmin.ent === "goods") {
        return [
            { key: "brand", label: "品牌", type: "text", placeholder: "如：PUMA 彪马" },
            { key: "name", label: "商品名", type: "text", placeholder: "请输入商品名称" },
            { key: "price", label: "售价(¥)", type: "number", placeholder: "如：199" },
            { key: "stock", label: "库存(件)", type: "number", placeholder: "如：100" },
            { key: "category", label: "分类", type: "select", options: lyc_catNames },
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
            options: lyc_adminBase.goods.map(function (lyc_g) { return String(lyc_g.id); }),
            labels: lyc_adminBase.goods.map(function (lyc_g) { return lyc_g.name; })
        },
        { key: "user", label: "昵称", type: "text", placeholder: "如：林*夏" },
        { key: "stars", label: "星级", type: "select", options: ["5", "4", "3", "2", "1"] },
        { key: "content", label: "评价内容", type: "textarea", placeholder: "请输入评价内容" },
        { key: "time", label: "日期", type: "text", placeholder: "如：2026-12-01" }
    ];
}

function lyc_adminOpenSheet(lyc_row) {
    LiangAdmin.editing = lyc_row || null;
    var lyc_isEdit = !!lyc_row;
    var lyc_nameMap = { goods: "商品", category: "分类", comment: "评价" };
    document.getElementById("liangSheetTitle").textContent = (lyc_isEdit ? "编辑" : "新增") + lyc_nameMap[LiangAdmin.ent];

    var lyc_fields = lyc_adminFormFields();
    lyc_sheetForm.innerHTML = lyc_fields.map(function (lyc_f) {
        var lyc_val = lyc_isEdit && lyc_row[lyc_f.key] != null ? lyc_row[lyc_f.key] : (lyc_f.options ? lyc_f.options[0] : lyc_f.key === "img" ? (lyc_adminBase.goods[0]?.img || "") : "");
        if(lyc_f.list && Array.isArray(lyc_val)) lyc_val=lyc_val.join("\n");
        var lyc_input;
        if (lyc_f.type === "select") {
            lyc_input = '<select id="liangF_' + lyc_f.key + '">' + lyc_f.options.map(function (lyc_o, lyc_i) {
                var lyc_label = lyc_f.labels ? lyc_f.labels[lyc_i] : lyc_o;
                return '<option value="' + liangEscape(lyc_o) + '"' + (String(lyc_o) === String(lyc_val) ? " selected" : "") + '>'
                    + liangEscape(lyc_label) + "</option>";
            }).join("") + "</select>";
        } else if (lyc_f.type === "textarea") {
            lyc_input = '<textarea id="liangF_' + lyc_f.key + '" rows="3" placeholder="' + lyc_f.placeholder + '">' + liangEscape(lyc_val) + "</textarea>";
        } else {
            lyc_input = '<input id="liangF_' + lyc_f.key + '" type="' + lyc_f.type + '" value="' + liangEscape(lyc_val)
                + '" placeholder="' + (lyc_f.placeholder || "") + '">';
        }
        return '<div class="liang-form-item"><label for="liangF_' + lyc_f.key + '">' + lyc_f.label + "</label>" + lyc_input + "</div>";
    }).join("");

    lyc_sheetMask.classList.add("liang-show");
    lyc_sheet.classList.add("liang-show");
}

function lyc_adminCloseSheet() {
    lyc_sheetMask.classList.remove("liang-show");
    lyc_sheet.classList.remove("liang-show");
    LiangAdmin.editing = null;
}

function lyc_adminFieldValue(lyc_key) {
    var lyc_el = document.getElementById("liangF_" + lyc_key);
    return lyc_el ? lyc_el.value.trim() : "";
}

/* lyc_0817 · 2026-12-03 16:00:00 · GPT-5 Codex · 表单提交成功后重新获取列表和统计。 */
async function lyc_adminSave(){
    const lyc_row=LiangAdmin.editing,lyc_btn=document.getElementById('liangSheetSave'),lyc_payload={};
    for(const lyc_f of lyc_adminFormFields()){
        const lyc_value=lyc_adminFieldValue(lyc_f.key);
        lyc_payload[lyc_f.key]=lyc_f.list?(lyc_value?lyc_value.split(/\r?\n/).map(lyc_s=>lyc_s.trim()).filter(Boolean):[]):lyc_value;
    }
    if(LiangAdmin.ent==='goods'){lyc_payload.marketPrice=lyc_payload.marketPrice||lyc_payload.price;lyc_payload.specLabel=lyc_payload.specLabel||'规格';}
    if(LiangAdmin.ent==='comment'){lyc_payload.user=lyc_payload.user||'匿名';lyc_payload.time=lyc_payload.time||new Date().toISOString().slice(0,10);}
    lyc_btn.disabled=true;
    try{await liangAPI('admin/'+lyc_adminEntity()+(lyc_row?'/'+lyc_row.id:''),lyc_row?'PUT':'POST',lyc_payload);lyc_adminCloseSheet();await lyc_adminRender();liangToast('已保存');}
    catch(lyc_e){liangToast(lyc_e.message);}finally{lyc_btn.disabled=false;}
}
async function lyc_adminDelete(lyc_id){
    if(!confirm('确认删除这条记录？删除商品也会删除它的评价。'))return;
    try{await liangAPI('admin/'+lyc_adminEntity()+'/'+encodeURIComponent(lyc_id),'DELETE');await lyc_adminRender();liangToast('已删除');}catch(lyc_e){liangToast(lyc_e.message);}
}

function lyc_adminFindRow(lyc_id) {
    return lyc_adminRows().find(function (lyc_r) { return String(lyc_r.id || lyc_r.name) === String(lyc_id); });
}

/* ---------- 事件绑定 ---------- */
document.getElementById("liangAdminTabs").addEventListener("click", function (lyc_e) {
    var lyc_btn = lyc_e.target.closest("button[data-ent]");
    if (!lyc_btn) return;
    LiangAdmin.ent = lyc_btn.getAttribute("data-ent");
    LiangAdmin.page = 1;
    LiangAdmin.kw = "";
    lyc_adminSearchEl.value = "";
    Array.prototype.forEach.call(this.querySelectorAll("button"), function (lyc_b) {
        lyc_b.classList.toggle("liang-on", lyc_b === lyc_btn);
    });
    if (LiangAdmin.ent === "content") {
        lyc_contentShow(true);
        lyc_contentLoadPages().catch(function (lyc_err) { lyc_contentTip.textContent = "读取失败：" + lyc_err.message; });
        return;
    }
    lyc_contentShow(false);
    lyc_adminRender();
});

lyc_adminSearchEl.addEventListener("input", function () {
    LiangAdmin.kw = this.value.trim();
    LiangAdmin.page = 1;
    lyc_adminRender();
});

lyc_adminAddBtn.addEventListener("click", function () { lyc_adminOpenSheet(null); });

lyc_adminListEl.addEventListener("click", function (lyc_e) {
    var lyc_btn = lyc_e.target.closest("button[data-act]");
    if (!lyc_btn) return;
    var lyc_id = lyc_btn.getAttribute("data-id");
    if (lyc_btn.getAttribute("data-act") === "del") {
        lyc_adminDelete(lyc_id);
    } else {
        var lyc_row = lyc_adminFindRow(lyc_id);
        if (lyc_row) lyc_adminOpenSheet(lyc_row);
    }
});

document.getElementById("liangSheetClose").addEventListener("click", lyc_adminCloseSheet);
lyc_sheetMask.addEventListener("click", lyc_adminCloseSheet);
document.getElementById("liangSheetSave").addEventListener("click", lyc_adminSave);

document.getElementById("liangPagePrev").addEventListener("click", function () {
    if (LiangAdmin.page > 1) { LiangAdmin.page--; lyc_adminRender(); }
});
document.getElementById("liangPageNext").addEventListener("click", function () {
    LiangAdmin.page++;
    lyc_adminRender();
});

window.addEventListener("resize", lyc_redrawCharts);

/* ---------- 页面内容配置：表单 + JSON 双模式，保存时只提交被改动的字段 ---------- */
var lyc_ContentAdmin = {page: "", mode: "form", fields: [], defaults: {}, values: {}, pages: []};
var lyc_contentPanel = document.getElementById("liangContentPanel");
var lyc_contentForm = document.getElementById("liangContentForm");
var lyc_contentJson = document.getElementById("liangContentJson");
var lyc_contentPageSel = document.getElementById("liangContentPage");
var lyc_contentTip = document.getElementById("liangContentTip");

var lyc_CONTENT_GROUPS = [
    {key: "text", name: "文案"},
    {key: "placeholder", name: "输入框提示"},
    {key: "src", name: "图片"},
    {key: "href", name: "链接"}
];

function lyc_contentShow(lyc_on) {
    lyc_contentPanel.hidden = !lyc_on;
    document.querySelectorAll(".liang-admin-stat, .liang-dash, .liang-admin-toolbar, .liang-admin-table, .liang-pager, #liangAdminTip")
        .forEach(function (lyc_el) { lyc_el.hidden = lyc_on; });
}

async function lyc_contentLoadPages() {
    var lyc_data = await liangAPI("admin/content");
    lyc_ContentAdmin.pages = lyc_data.pages;
    lyc_contentPageSel.innerHTML = lyc_data.pages.map(function (lyc_p) {
        return '<option value="' + lyc_p.page + '">' + liangEscape(lyc_p.name) + "（" + lyc_p.count + " 项）</option>";
    }).join("");
    lyc_ContentAdmin.page = lyc_data.pages[0].page;
    lyc_contentPageSel.value = lyc_ContentAdmin.page;
    await lyc_contentOpen(lyc_ContentAdmin.page);
}

async function lyc_contentOpen(lyc_page) {
    lyc_contentTip.textContent = "正在读取…";
    try {
        var lyc_data = await liangAPI("admin/content/" + encodeURIComponent(lyc_page));
        lyc_ContentAdmin.page = lyc_data.page;
        lyc_ContentAdmin.fields = lyc_data.fields;
        lyc_ContentAdmin.defaults = {};
        lyc_data.fields.forEach(function (lyc_f) { lyc_ContentAdmin.defaults[lyc_f.key] = lyc_f.default; });
        lyc_ContentAdmin.values = Object.assign({}, lyc_data.values);
        lyc_contentRender();
        lyc_contentTip.textContent = "共 " + lyc_data.fields.length + " 项，其中全局通用 "
            + lyc_data.fields.filter(function (lyc_f) { return lyc_f.scope === "global"; }).length + " 项";
    } catch (lyc_e) {
        lyc_contentTip.textContent = "读取失败：" + lyc_e.message;
    }
}

function lyc_contentInput(lyc_f) {
    var lyc_value = lyc_ContentAdmin.values[lyc_f.key] == null ? "" : String(lyc_ContentAdmin.values[lyc_f.key]);
    var lyc_common = ' data-key="' + liangEscape(lyc_f.key) + '"';
    if (lyc_f.kind === "text" && lyc_value.length > 34) {
        return "<textarea rows=\"2\"" + lyc_common + ">" + liangEscape(lyc_value) + "</textarea>";
    }
    return '<input type="text"' + lyc_common + ' value="' + liangEscape(lyc_value) + '"'
        + (lyc_f.kind === "src" ? ' placeholder="img/products/xxx.webp"' : "") + ">";
}

function lyc_contentRender() {
    lyc_contentJson.hidden = lyc_ContentAdmin.mode !== "json";
    lyc_contentForm.hidden = lyc_ContentAdmin.mode !== "form";
    if (lyc_ContentAdmin.mode === "json") {
        var lyc_only = {};
        lyc_ContentAdmin.fields.forEach(function (lyc_f) { lyc_only[lyc_f.key] = lyc_ContentAdmin.values[lyc_f.key]; });
        lyc_contentJson.value = JSON.stringify(lyc_only, null, 2);
        return;
    }
    var lyc_scopes = lyc_ContentAdmin.fields.reduce(function (lyc_acc, lyc_f) {
        (lyc_acc[lyc_f.scope] = lyc_acc[lyc_f.scope] || []).push(lyc_f);
        return lyc_acc;
    }, {});
    var lyc_html = "";
    Object.keys(lyc_scopes).forEach(function (lyc_scope) {
        var lyc_list = lyc_scopes[lyc_scope];
        lyc_html += '<h3 class="liang-content-scope">' + liangEscape(lyc_list[0].scopeName)
            + "<span>" + lyc_list.length + " 项</span></h3>";
        lyc_CONTENT_GROUPS.forEach(function (lyc_group) {
            var lyc_items = lyc_list.filter(function (lyc_f) { return lyc_f.kind === lyc_group.key; });
            if (!lyc_items.length) return;
            lyc_html += '<details class="liang-content-group"' + (lyc_group.key === "text" ? " open" : "") + ">"
                + "<summary>" + lyc_group.name + "<span>" + lyc_items.length + "</span></summary>";
            lyc_items.forEach(function (lyc_f) {
                lyc_html += '<label class="liang-content-item" data-search="'
                    + liangEscape((lyc_f.label + " " + lyc_f.key).toLowerCase()) + '">'
                    + '<span class="liang-content-label">' + liangEscape(lyc_f.label)
                    + "<small>" + liangEscape(lyc_f.key) + "</small></span>"
                    + lyc_contentInput(lyc_f) + "</label>";
            });
            lyc_html += "</details>";
        });
    });
    lyc_contentForm.innerHTML = lyc_html || '<p class="liang-admin-empty">该页面没有可配置项</p>';
    lyc_contentForm.querySelectorAll("[data-key]").forEach(function (lyc_input) {
        lyc_input.addEventListener("input", function () {
            lyc_ContentAdmin.values[lyc_input.getAttribute("data-key")] = lyc_input.value;
        });
    });
}

function lyc_contentChanged() {
    var lyc_payload = {};
    lyc_ContentAdmin.fields.forEach(function (lyc_f) {
        var lyc_v = lyc_ContentAdmin.values[lyc_f.key];
        if (lyc_v == null) return;
        if (String(lyc_v) !== String(lyc_ContentAdmin.defaults[lyc_f.key])) lyc_payload[lyc_f.key] = lyc_v;
    });
    return lyc_payload;
}

function lyc_contentCollect() {
    if (lyc_ContentAdmin.mode === "json") {
        var lyc_parsed;
        try { lyc_parsed = JSON.parse(lyc_contentJson.value); }
        catch (lyc_e) { throw new Error("JSON 格式有误：" + lyc_e.message); }
        if (!lyc_parsed || typeof lyc_parsed !== "object" || Array.isArray(lyc_parsed)) throw new Error("JSON 顶层必须是对象");
        Object.assign(lyc_ContentAdmin.values, lyc_parsed);
    } else {
        lyc_contentForm.querySelectorAll("[data-key]").forEach(function (lyc_input) {
            lyc_ContentAdmin.values[lyc_input.getAttribute("data-key")] = lyc_input.value;
        });
    }
}

async function lyc_contentSave() {
    var lyc_btn = document.getElementById("liangContentSave");
    lyc_btn.disabled = true;
    try {
        lyc_contentCollect();
        var lyc_payload = lyc_contentChanged();
        if (!Object.keys(lyc_payload).length) { liangToast("没有修改需要保存"); return; }
        await liangAPI("admin/content/" + encodeURIComponent(lyc_ContentAdmin.page), "PUT", {values: lyc_payload});
        liangToast("已保存 " + Object.keys(lyc_payload).length + " 项");
        await lyc_contentOpen(lyc_ContentAdmin.page);
    } catch (lyc_e) {
        liangToast(lyc_e.message);
    } finally {
        lyc_btn.disabled = false;
    }
}

async function lyc_contentReset() {
    var lyc_label = lyc_contentPageSel.options[lyc_contentPageSel.selectedIndex].text;
    if (!confirm("确认把「" + lyc_label + "」恢复到默认文案？该页的后台修改会被清除。")) return;
    try {
        var lyc_r = await liangAPI("admin/content/" + encodeURIComponent(lyc_ContentAdmin.page), "DELETE");
        liangToast("已恢复默认（清除 " + lyc_r.removed + " 项修改）");
        await lyc_contentOpen(lyc_ContentAdmin.page);
    } catch (lyc_e) {
        liangToast(lyc_e.message);
    }
}

document.getElementById("liangContentModes").addEventListener("click", function (lyc_e) {
    var lyc_btn = lyc_e.target.closest("button[data-mode]");
    if (!lyc_btn) return;
    try { lyc_contentCollect(); } catch (lyc_err) { liangToast(lyc_err.message); return; }
    lyc_ContentAdmin.mode = lyc_btn.getAttribute("data-mode");
    this.querySelectorAll("button").forEach(function (lyc_b) { lyc_b.classList.toggle("liang-on", lyc_b === lyc_btn); });
    lyc_contentRender();
});

lyc_contentPageSel.addEventListener("change", function () { lyc_contentOpen(this.value); });

document.getElementById("liangContentSearch").addEventListener("input", function () {
    var lyc_word = this.value.trim().toLowerCase();
    lyc_contentForm.querySelectorAll(".liang-content-item").forEach(function (lyc_item) {
        lyc_item.hidden = !!lyc_word && lyc_item.getAttribute("data-search").indexOf(lyc_word) === -1;
    });
});

document.getElementById("liangContentSave").addEventListener("click", lyc_contentSave);
document.getElementById("liangContentReset").addEventListener("click", lyc_contentReset);

lyc_adminRender();

/* 支持 admin.html?ent=content 直接打开指定标签页 */
var lyc_wantedEnt = new URLSearchParams(location.search).get("ent");
if (lyc_wantedEnt) {
    var lyc_wantedBtn = document.querySelector('#liangAdminTabs button[data-ent="' + lyc_wantedEnt + '"]');
    if (lyc_wantedBtn) lyc_wantedBtn.click();
}
