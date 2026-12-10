/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* 分类页：24001010817 梁钰承。分类图、名称与详情链接共用商品 id。 */
Promise.all([liangFetchJSON("data/categories.json"), liangFetchJSON("data/products.json")])
    .then(function (lyc_results) {
        var lyc_categories = lyc_results[0].data;
        var lyc_products = lyc_results[1].data;
        var lyc_menuEl = document.getElementById("liangCatMenu");
        var lyc_contentEl = document.getElementById("liangCatContent");
        var lyc_listEl = document.getElementById("liangCatGoods");
        var lyc_searchEl = document.getElementById("liangCatSearch");
        var lyc_params = new URLSearchParams(location.search);
        function lyc_matches(lyc_g, lyc_word) {
            return [lyc_g.name, lyc_g.brand, lyc_g.category].concat(lyc_g.tags || []).join(" ").toLowerCase().indexOf(lyc_word.toLowerCase()) !== -1;
        }
        function lyc_renderGoods() {
            var lyc_keyword = lyc_searchEl.value.trim();
            var lyc_list = lyc_products.filter(function (lyc_g) { return lyc_matches(lyc_g, lyc_keyword); });
            lyc_listEl.innerHTML = lyc_list.length ? lyc_list.map(liangProductCard).join("") : '<li class="liang-empty" data-cfg="category.goodsEmpty">暂无相关商品，试试其他分类或关键词。</li>';
        }
        lyc_menuEl.innerHTML = lyc_categories.map(function (lyc_cat, lyc_i) {
            return '<li><button type="button" data-index="' + lyc_i + '">' + liangEscape(lyc_cat.name) + '</button></li>';
        }).join("");
        lyc_contentEl.innerHTML = lyc_categories.map(function (lyc_cat, lyc_i) {
            var lyc_list = lyc_products.filter(function (lyc_g) {
                return lyc_g.category === lyc_cat.name;
            });
            var lyc_used = {};
            var lyc_groups = (lyc_cat.sections || []).map(function (lyc_group) {
                var lyc_items = (lyc_group.items || []).map(function (lyc_item) {
                    return lyc_list.find(function (lyc_g) { return lyc_g.id === lyc_item.productId; });
                }).filter(function (lyc_g) {
                    if (!lyc_g || lyc_used[lyc_g.id]) return false;
                    lyc_used[lyc_g.id] = true;
                    return true;
                });
                return { title: lyc_group.title, items: lyc_items };
            });
            var lyc_extra = lyc_list.filter(function (lyc_g) { return !lyc_used[lyc_g.id]; });
            if (lyc_extra.length) lyc_groups.push({ title: "更多好物", items: lyc_extra });            var lyc_body = lyc_groups.filter(function (lyc_group) { return lyc_group.items.length; }).map(function (lyc_group) {
                return '<div class="liang-category-group"><h4>' + liangEscape(lyc_group.title) + '<span>' + lyc_group.items.length + '款</span></h4><ul class="liang-category-grid">' + lyc_group.items.map(function (lyc_g) {
                    return '<li><a href="detail.html?id=' + lyc_g.id + '"><img loading="lazy" src="' + liangEscape(lyc_g.img) + '" alt="' + liangEscape(lyc_g.name) + '"><p>' + liangEscape(lyc_g.name) + '</p></a></li>';
                }).join("") + '</ul></div>';
            }).join("");
            return '<section class="liang-category-section" id="liangCatSec' + lyc_i + '">' +
                '<div class="liang-cat-promo"><div><b>' + liangEscape(lyc_cat.name) + '<span data-cfg="category.promo.suffix"> · 大牌特卖专场</span></b><span data-cfg="category.promo.sub">官方正品 · 顺丰包邮 · 每日上新</span></div><span class="liang-cat-promo-tag" data-cfg="category.promo.tag">低至2折</span></div>' +
                '<h3>' + liangEscape(lyc_cat.name) + '<span data-cfg="category.section.suffix">精选</span></h3>' +
                (lyc_body || '<p class="liang-empty" data-cfg="category.empty">新品筹备中，先逛逛其他分类吧。</p>') + '</section>';
        }).join("");
        function lyc_highlight(lyc_index) {
            lyc_menuEl.querySelectorAll("button").forEach(function (lyc_button, lyc_i) {
                lyc_button.parentElement.classList.toggle("liang-active", lyc_i === lyc_index);
                lyc_button.setAttribute("aria-pressed", String(lyc_i === lyc_index));
            });
        }
        function lyc_select(lyc_index, lyc_smooth) {
            var lyc_section = document.getElementById("liangCatSec" + lyc_index);
            var lyc_top = lyc_section.getBoundingClientRect().top - lyc_contentEl.getBoundingClientRect().top + lyc_contentEl.scrollTop;
            lyc_contentEl.scrollTo({ top: lyc_top, behavior: lyc_smooth ? "smooth" : "instant" });
            lyc_highlight(lyc_index);
            lyc_searchEl.value = lyc_categories[lyc_index].name;
            lyc_renderGoods();
        }
        lyc_menuEl.addEventListener("click", function (lyc_event) {
            var lyc_button = lyc_event.target.closest("button[data-index]");
            if (lyc_button) lyc_select(Number(lyc_button.dataset.index), true);
        });
        lyc_contentEl.addEventListener("scroll", function () {
            var lyc_current = 0;
            var lyc_top = lyc_contentEl.getBoundingClientRect().top;
            lyc_contentEl.querySelectorAll("section").forEach(function (lyc_section, lyc_i) {
                if (lyc_section.getBoundingClientRect().top <= lyc_top + 30) lyc_current = lyc_i;
            });
            if (lyc_contentEl.scrollTop + lyc_contentEl.clientHeight >= lyc_contentEl.scrollHeight - 2) lyc_current = lyc_categories.length - 1;
            lyc_highlight(lyc_current);
        }, { passive: true });
        lyc_searchEl.addEventListener("input", lyc_renderGoods);
        var lyc_initial = lyc_categories.findIndex(function (lyc_cat) { return lyc_cat.name === lyc_params.get("cat"); });
        if (lyc_initial >= 0) lyc_select(lyc_initial, false); else lyc_highlight(0);
        if (lyc_params.has("q")) lyc_searchEl.value = lyc_params.get("q");
        lyc_renderGoods();
    }).catch(function (lyc_err) {
        console.error(lyc_err);
        liangToast("分类数据加载失败，请刷新重试");
    });
