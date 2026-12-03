/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-19 | 大模型：DeepSeek-V4.1-Flash
 * 说明：图文列表页逻辑，fetch 请求 GET /api/gallery 并渲染网格卡片
 */
(function () {
  'use strict';

  var lyc_api_path = '/api/gallery';
  var lyc_api_url = window.location.origin + lyc_api_path;
  var lyc_api_link = document.getElementById('lyc_gallery_api');
  var lyc_grid = document.getElementById('lyc_gallery_grid');
  var lyc_count_box = document.getElementById('lyc_gallery_count');

  // 页面顶部展示当前调用的完整接口地址
  lyc_api_link.textContent = lyc_api_url;

  function lyc_escape_html(lyc_text) {
    return String(lyc_text == null ? '' : lyc_text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function lyc_show_state(lyc_message, lyc_is_error) {
    lyc_grid.style.gridTemplateColumns = '1fr';
    lyc_grid.innerHTML =
      '<div class="lyc_state' + (lyc_is_error ? ' lyc_state_error' : '') + '">' + lyc_escape_html(lyc_message) + '</div>';
  }

  function lyc_render_gallery(lyc_list) {
    var lyc_html = '';

    lyc_list.forEach(function (lyc_item) {
      lyc_html +=
        '<article class="lyc_gallery_card">' +
          '<div class="lyc_gallery_media">' +
            '<img class="lyc_gallery_img" src="' + lyc_escape_html(lyc_item.img_url) + '" alt="' + lyc_escape_html(lyc_item.title) + '" loading="lazy">' +
          '</div>' +
          '<div class="lyc_gallery_body">' +
            '<h2 class="lyc_gallery_title">' +
              '<span>' + lyc_escape_html(lyc_item.title) + '</span>' +
              '<span class="lyc_gallery_tag">' + lyc_escape_html(lyc_item.category) + '</span>' +
            '</h2>' +
            '<p class="lyc_gallery_desc">' + lyc_escape_html(lyc_item.description) + '</p>' +
            '<span class="lyc_gallery_time">' + lyc_escape_html(lyc_item.create_time) + '</span>' +
          '</div>' +
        '</article>';
    });

    lyc_grid.style.gridTemplateColumns = '';
    lyc_grid.innerHTML = lyc_html;

    // 图片加载失败：移除图片节点，父容器显示渐变占位色块，不出现破图图标
    var lyc_images = lyc_grid.querySelectorAll('.lyc_gallery_img');
    for (var lyc_i = 0; lyc_i < lyc_images.length; lyc_i++) {
      lyc_images[lyc_i].onerror = function () {
        var lyc_media = this.parentElement;
        if (lyc_media) {
          lyc_media.classList.add('lyc_media_fallback');
        }
        this.remove();
      };
    }
  }

  async function lyc_load_gallery() {
    try {
      var lyc_response = await fetch(lyc_api_url);
      var lyc_json = await lyc_response.json();
      console.log('GET /api/gallery 返回：', lyc_json);

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '接口返回失败');
      }

      var lyc_list = (lyc_json.data && lyc_json.data.list) || [];
      lyc_count_box.innerHTML = '共 <strong>' + lyc_list.length + '</strong> 条图文 · 数据来自 lyc_gallery 表';

      if (lyc_list.length === 0) {
        lyc_show_state('暂无图文数据', false);
        return;
      }

      lyc_render_gallery(lyc_list);
    } catch (lyc_err) {
      console.error('GET /api/gallery 请求失败：', lyc_err);
      lyc_count_box.textContent = '接口请求失败';
      lyc_show_state('图文加载失败：' + lyc_err.message, true);
    }
  }

  lyc_load_gallery();
})();
