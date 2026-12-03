/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：首页 LLM 实践入口读取 llm.html 写入的测试痕迹（localStorage 同一份数据），
 *       展示总数、今日条数与最近 4 条记录
 */
(function () {
  'use strict';

  var lyc_trace_key = 'lyc_llm_trace_v1';
  var lyc_trace_show = 4;

  var lyc_count = document.getElementById('lyc_index_trace_count');
  var lyc_today = document.getElementById('lyc_index_trace_today');
  var lyc_empty = document.getElementById('lyc_index_trace_empty');
  var lyc_list = document.getElementById('lyc_index_trace');

  if (!lyc_count || !lyc_today || !lyc_empty || !lyc_list) {
    return;
  }

  var lyc_items = [];

  try {
    var lyc_raw = localStorage.getItem(lyc_trace_key);
    lyc_items = lyc_raw ? JSON.parse(lyc_raw) : [];
  } catch (lyc_err) {
    console.error('测试痕迹读取失败：', lyc_err);
    lyc_items = [];
  }

  if (!Array.isArray(lyc_items)) {
    lyc_items = [];
  }

  // 时间格式为 MM-DD HH:mm:ss，用前缀判断今天
  var lyc_now = new Date();
  function lyc_pad(lyc_n) {
    return lyc_n < 10 ? '0' + lyc_n : String(lyc_n);
  }
  var lyc_today_prefix = lyc_pad(lyc_now.getMonth() + 1) + '-' + lyc_pad(lyc_now.getDate());
  var lyc_today_total = lyc_items.filter(function (lyc_item) {
    return String(lyc_item.time || '').indexOf(lyc_today_prefix) === 0;
  }).length;

  lyc_count.textContent = String(lyc_items.length);
  lyc_today.textContent = '今日 ' + lyc_today_total + ' 条';
  lyc_empty.hidden = lyc_items.length > 0;

  lyc_items.slice(0, lyc_trace_show).forEach(function (lyc_item) {
    var lyc_li = document.createElement('li');

    var lyc_time = document.createElement('span');
    lyc_time.className = 'lyc_index_trace_time';
    lyc_time.textContent = lyc_item.time || '';

    var lyc_tag = document.createElement('span');
    lyc_tag.className = 'lyc_index_trace_tag';
    lyc_tag.textContent = lyc_item.tag || '操作';

    var lyc_text = document.createElement('span');
    lyc_text.className = 'lyc_index_trace_text';
    lyc_text.textContent = lyc_item.text || '';

    lyc_li.appendChild(lyc_time);
    lyc_li.appendChild(lyc_tag);
    lyc_li.appendChild(lyc_text);
    lyc_list.appendChild(lyc_li);
  });
})();
