/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：知识库页面逻辑 —— 上传解析、文件管理、基于知识库检索问答
 */
(function () {
  'use strict';

  var lyc_el = {
    form: document.getElementById('lyc_kb_upload_form'),
    file: document.getElementById('lyc_kb_file'),
    fileName: document.getElementById('lyc_kb_file_name'),
    uploadBtn: document.getElementById('lyc_kb_upload_btn'),
    msg: document.getElementById('lyc_kb_upload_msg'),
    files: document.getElementById('lyc_kb_files'),
    summary: document.getElementById('lyc_kb_summary'),
    askForm: document.getElementById('lyc_kb_ask_form'),
    question: document.getElementById('lyc_kb_question'),
    askBtn: document.getElementById('lyc_kb_ask_btn'),
    askHint: document.getElementById('lyc_kb_ask_hint'),
    answer: document.getElementById('lyc_kb_answer')
  };

  var lyc_allowed = ['txt', 'md', 'doc', 'docx', 'ppt', 'pptx', 'pdf'];
  var lyc_max_size = 10 * 1024 * 1024;

  function lyc_escape_html(lyc_text) {
    return String(lyc_text == null ? '' : lyc_text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function lyc_set_msg(lyc_text, lyc_is_error) {
    lyc_el.msg.className = 'lyc_kb_msg' + (lyc_text ? (lyc_is_error ? ' lyc_kb_msg_err' : ' lyc_kb_msg_ok') : '');
    lyc_el.msg.textContent = lyc_text || '';
  }

  function lyc_render_files(lyc_list) {
    if (!lyc_list.length) {
      lyc_el.files.innerHTML = '<div class="lyc_kb_empty">知识库还是空的，先上传一个文档吧</div>';
      return;
    }

    var lyc_html =
      '<table class="lyc_kb_table"><thead><tr>' +
      '<th>文件名</th><th>格式</th><th>字符数</th><th>分片</th><th>上传时间</th><th>操作</th>' +
      '</tr></thead><tbody>';

    lyc_list.forEach(function (lyc_item) {
      lyc_html +=
        '<tr>' +
          '<td>' + lyc_escape_html(lyc_item.name) + '</td>' +
          '<td><span class="lyc_kb_ext">' + lyc_escape_html(lyc_item.ext) + '</span></td>' +
          '<td>' + lyc_item.char_count + '</td>' +
          '<td>' + lyc_item.chunk_count + '</td>' +
          '<td>' + lyc_escape_html(lyc_item.create_time) + '</td>' +
          '<td><button class="lyc_kb_del" type="button" data-lyc-id="' + lyc_item.id + '" data-lyc-name="' + lyc_escape_html(lyc_item.name) + '">删除</button></td>' +
        '</tr>';
    });

    lyc_html += '</tbody></table>';
    lyc_el.files.innerHTML = lyc_html;
  }

  async function lyc_load_files() {
    try {
      var lyc_res = await fetch('/api/kb/files');
      var lyc_json = await lyc_res.json();
      console.log('GET /api/kb/files 返回：', lyc_json);

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '接口返回失败');
      }

      var lyc_list = (lyc_json.data && lyc_json.data.list) || [];
      lyc_el.summary.textContent = `共 ${lyc_list.length} 个文件 · ${lyc_json.data.chunks} 个片段`;
      lyc_render_files(lyc_list);
    } catch (lyc_err) {
      console.error('GET /api/kb/files 请求失败：', lyc_err);
      lyc_el.summary.textContent = '知识库文件加载失败';
      lyc_el.files.innerHTML = '<div class="lyc_kb_empty">加载失败：' + lyc_escape_html(lyc_err.message) + '</div>';
    }
  }

  lyc_el.file.addEventListener('change', function () {
    var lyc_file = lyc_el.file.files[0];
    lyc_el.fileName.textContent = lyc_file ? lyc_file.name : '未选择文件';
  });

  lyc_el.form.addEventListener('submit', async function (lyc_event) {
    lyc_event.preventDefault();

    var lyc_file = lyc_el.file.files[0];

    if (!lyc_file) {
      lyc_set_msg('请先选择一个文件', true);
      return;
    }

    var lyc_ext = lyc_file.name.split('.').pop().toLowerCase();

    if (lyc_allowed.indexOf(lyc_ext) === -1) {
      lyc_set_msg('不支持 .' + lyc_ext + ' 格式，请上传 doc / docx / ppt / pptx / pdf / txt', true);
      return;
    }

    if (lyc_file.size > lyc_max_size) {
      lyc_set_msg('文件超过 10MB，请压缩后再上传', true);
      return;
    }

    var lyc_form_data = new FormData();
    lyc_form_data.append('file', lyc_file);

    lyc_el.uploadBtn.disabled = true;
    lyc_el.uploadBtn.textContent = '解析中';
    lyc_set_msg('正在上传并解析文件 ...', false);

    try {
      var lyc_res = await fetch('/api/kb/upload', { method: 'POST', body: lyc_form_data });
      var lyc_json = await lyc_res.json();
      console.log('POST /api/kb/upload 返回：', lyc_json);

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '上传失败');
      }

      lyc_set_msg(`已导入「${lyc_json.data.name}」：${lyc_json.data.char_count} 字，切成 ${lyc_json.data.chunk_count} 个片段`, false);
      lyc_el.file.value = '';
      lyc_el.fileName.textContent = '未选择文件';
      await lyc_load_files();
    } catch (lyc_err) {
      console.error('POST /api/kb/upload 请求失败：', lyc_err);
      lyc_set_msg('上传失败：' + lyc_err.message, true);
    } finally {
      lyc_el.uploadBtn.disabled = false;
      lyc_el.uploadBtn.textContent = '上传并解析';
    }
  });

  // 删除文件（事件委托）
  lyc_el.files.addEventListener('click', async function (lyc_event) {
    var lyc_btn = lyc_event.target.closest('.lyc_kb_del');

    if (!lyc_btn) {
      return;
    }

    var lyc_id = lyc_btn.getAttribute('data-lyc-id');
    var lyc_name = lyc_btn.getAttribute('data-lyc-name');

    if (!window.confirm(`确定从知识库删除「${lyc_name}」吗？`)) {
      return;
    }

    lyc_btn.disabled = true;

    try {
      var lyc_res = await fetch('/api/kb/files/' + encodeURIComponent(lyc_id), { method: 'DELETE' });
      var lyc_json = await lyc_res.json();
      console.log('DELETE /api/kb/files/' + lyc_id + ' 返回：', lyc_json);

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '删除失败');
      }

      lyc_set_msg(`已删除「${lyc_json.data.name}」`, false);
      await lyc_load_files();
    } catch (lyc_err) {
      console.error('删除知识库文件失败：', lyc_err);
      lyc_set_msg('删除失败：' + lyc_err.message, true);
      lyc_btn.disabled = false;
    }
  });

  function lyc_render_answer(lyc_data) {
    var lyc_html = '<span class="lyc_kb_answer_role">知识库回答｜' + lyc_escape_html(lyc_data.model || '') + '</span>';
    lyc_html += '<div class="lyc_kb_answer_body">' + lyc_escape_html(lyc_data.reply) + '</div>';

    var lyc_sources = lyc_data.sources || [];

    if (lyc_sources.length) {
      lyc_html += '<ul class="lyc_kb_sources">';
      lyc_sources.forEach(function (lyc_source) {
        lyc_html +=
          '<li class="lyc_kb_source">' +
            '<strong>《' + lyc_escape_html(lyc_source.file_name) + '》第 ' + lyc_source.seq + ' 段</strong>' +
            '<span>匹配度 ' + lyc_source.score + '</span>' +
            lyc_escape_html(lyc_source.snippet) +
          '</li>';
      });
      lyc_html += '</ul>';
    }

    lyc_el.answer.innerHTML = lyc_html;
  }

  lyc_el.askForm.addEventListener('submit', async function (lyc_event) {
    lyc_event.preventDefault();

    var lyc_question = lyc_el.question.value.trim();

    if (!lyc_question) {
      lyc_el.askHint.textContent = '请先输入问题';
      return;
    }

    lyc_el.askBtn.disabled = true;
    lyc_el.askBtn.textContent = '检索中';
    lyc_el.askHint.textContent = '正在检索知识库并请求大模型 ...';

    try {
      var lyc_payload = { question: lyc_question, provider: 'siliconflow' };
      console.log('POST /api/kb/ask 请求数据：', lyc_payload);

      var lyc_res = await fetch('/api/kb/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lyc_payload)
      });

      var lyc_json = await lyc_res.json();
      console.log('POST /api/kb/ask 返回：', lyc_json);

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '问答失败');
      }

      lyc_render_answer(lyc_json.data);
      lyc_el.askHint.textContent = '命中 ' + (lyc_json.data.sources || []).length + ' 个知识片段';
    } catch (lyc_err) {
      console.error('POST /api/kb/ask 请求失败：', lyc_err);
      lyc_el.answer.innerHTML =
        '<span class="lyc_kb_answer_role">错误</span><div class="lyc_kb_answer_body">' + lyc_escape_html(lyc_err.message) + '</div>';
      lyc_el.askHint.textContent = '问答失败，请查看控制台';
    } finally {
      lyc_el.askBtn.disabled = false;
      lyc_el.askBtn.textContent = '提问';
    }
  });

  lyc_load_files();
})();
