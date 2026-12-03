/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-19 | 大模型：DeepSeek-V4.1-Flash
 * 说明：科技新闻页逻辑，fetch 请求 GET /api/news 并渲染列表
 */
(function () {
  'use strict';

  var lyc_api_path = '/api/news';
  var lyc_api_url = window.location.origin + lyc_api_path;
  var lyc_api_link = document.getElementById('lyc_news_api');
  var lyc_list_box = document.getElementById('lyc_news_list');
  var lyc_count_box = document.getElementById('lyc_news_count');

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
    lyc_list_box.innerHTML =
      '<div class="lyc_state' + (lyc_is_error ? ' lyc_state_error' : '') + '">' + lyc_escape_html(lyc_message) + '</div>';
  }

  function lyc_render_news(lyc_list) {
    var lyc_html = '';

    lyc_list.forEach(function (lyc_item, lyc_index) {
      var lyc_cover = lyc_item.cover_img
        ? '<img class="lyc_news_thumb" src="' + lyc_escape_html(lyc_item.cover_img) + '" alt="' + lyc_escape_html(lyc_item.title) + '" loading="lazy">'
        : '<div class="lyc_news_thumb"></div>';

      lyc_html +=
        '<article class="lyc_news_item">' +
          lyc_cover +
          '<div class="lyc_news_body">' +
            '<h2 class="lyc_news_title">' + (lyc_index + 1) + '. ' + lyc_escape_html(lyc_item.title) + '</h2>' +
            '<p class="lyc_news_summary">' + lyc_escape_html(lyc_item.summary) + '</p>' +
            '<div class="lyc_news_meta">' +
              '<span class="lyc_news_source">' + lyc_escape_html(lyc_item.source) + '</span>' +
              '<span class="lyc_news_time">' + lyc_escape_html(lyc_item.publish_time) + '</span>' +
            '</div>' +
          '</div>' +
        '</article>';
    });

    lyc_list_box.innerHTML = lyc_html;

    // 封面图加载失败时隐藏图片，保留渐变占位，避免出现破图图标
    var lyc_images = lyc_list_box.querySelectorAll('.lyc_news_thumb');
    for (var lyc_i = 0; lyc_i < lyc_images.length; lyc_i++) {
      lyc_images[lyc_i].onerror = function () {
        this.style.visibility = 'hidden';
      };
    }
  }

  async function lyc_load_news() {
    try {
      var lyc_response = await fetch(lyc_api_url);
      var lyc_json = await lyc_response.json();
      console.log('GET /api/news 返回：', lyc_json);

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '接口返回失败');
      }

      var lyc_list = (lyc_json.data && lyc_json.data.list) || [];
      lyc_count_box.innerHTML = '共 <strong>' + lyc_list.length + '</strong> 条新闻 · 数据来自 lyc_news 表';

      if (lyc_list.length === 0) {
        lyc_show_state('暂无新闻数据', false);
        return;
      }

      lyc_render_news(lyc_list);
    } catch (lyc_err) {
      console.error('GET /api/news 请求失败：', lyc_err);
      lyc_count_box.textContent = '接口请求失败';
      lyc_show_state('新闻加载失败：' + lyc_err.message, true);
    }
  }

  lyc_load_news();
})();
