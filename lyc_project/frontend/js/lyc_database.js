/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-19 | 大模型：DeepSeek-V4.1-Flash
 * 说明：数据库连接测试页逻辑，POST /api/db-test 并展示成功 / 失败提示
 */
(function () {
  'use strict';

  var lyc_api_path = '/api/db-test';
  var lyc_api_url = window.location.origin + lyc_api_path;
  var lyc_api_link = document.getElementById('lyc_db_api');
  var lyc_form = document.getElementById('lyc_db_form');
  var lyc_btn = document.getElementById('lyc_db_btn');
  var lyc_result = document.getElementById('lyc_db_result');

  lyc_api_link.textContent = lyc_api_url;

  function lyc_set_status(lyc_type, lyc_message) {
    lyc_result.className = 'lyc_status lyc_status_show lyc_status_' + lyc_type;
    lyc_result.textContent = lyc_message;
  }

  async function lyc_test_connection(lyc_event) {
    lyc_event.preventDefault();

    var lyc_user = document.getElementById('lyc_db_user').value.trim();
    var lyc_password = document.getElementById('lyc_db_password').value;

    if (!lyc_user) {
      lyc_set_status('error', '请输入用户名');
      console.error('数据库连接测试：用户名为空');
      return;
    }

    lyc_btn.disabled = true;
    lyc_btn.textContent = '连接中 ...';
    lyc_set_status('loading', '正在连接 MySQL ...');

    try {
      var lyc_response = await fetch(lyc_api_url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: lyc_user, password: lyc_password })
      });
      var lyc_json = await lyc_response.json();
      console.log('POST /api/db-test 返回：', lyc_json);

      if (lyc_json.code === 0) {
        var lyc_data = lyc_json.data || {};
        lyc_set_status(
          'success',
          lyc_json.msg + ' · MySQL 版本 ' + lyc_data.version + ' · 用户 ' + lyc_data.user + ' @ ' + lyc_data.host
        );
        console.log('数据库连接成功，MySQL 版本：', lyc_data.version);
      } else {
        lyc_set_status('error', lyc_json.msg || '数据库连接失败');
        console.error('数据库连接失败：', lyc_json.msg);
      }
    } catch (lyc_err) {
      lyc_set_status('error', '请求失败：' + lyc_err.message);
      console.error('数据库连接请求异常：', lyc_err);
    } finally {
      lyc_btn.disabled = false;
      lyc_btn.textContent = '测试连接';
    }
  }

  lyc_form.addEventListener('submit', lyc_test_connection);
})();
