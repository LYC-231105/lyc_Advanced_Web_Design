/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：图像识别页面逻辑 —— 选择图片、预览、调用 /api/vision 返回图片描述
 */
(function () {
  'use strict';

  var lyc_el = {
    form: document.getElementById('lyc_vision_form'),
    drop: document.getElementById('lyc_vision_drop'),
    file: document.getElementById('lyc_vision_file'),
    preview: document.getElementById('lyc_vision_preview'),
    img: document.getElementById('lyc_vision_img'),
    metaName: document.getElementById('lyc_vision_meta_name'),
    metaSize: document.getElementById('lyc_vision_meta_size'),
    prompt: document.getElementById('lyc_vision_prompt'),
    btn: document.getElementById('lyc_vision_btn'),
    reset: document.getElementById('lyc_vision_reset'),
    state: document.getElementById('lyc_vision_state'),
    result: document.getElementById('lyc_vision_result')
  };

  var lyc_allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp'];
  var lyc_max_size = 8 * 1024 * 1024;
  var lyc_object_url = '';

  function lyc_escape_html(lyc_text) {
    return String(lyc_text == null ? '' : lyc_text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function lyc_format_size(lyc_bytes) {
    if (lyc_bytes < 1024) {
      return lyc_bytes + ' B';
    }
    if (lyc_bytes < 1024 * 1024) {
      return (lyc_bytes / 1024).toFixed(1) + ' KB';
    }
    return (lyc_bytes / 1024 / 1024).toFixed(2) + ' MB';
  }

  function lyc_show_preview(lyc_file) {
    if (lyc_object_url) {
      URL.revokeObjectURL(lyc_object_url);
    }

    lyc_object_url = URL.createObjectURL(lyc_file);
    lyc_el.img.src = lyc_object_url;
    lyc_el.preview.classList.add('lyc_vision_show');
    lyc_el.metaName.textContent = lyc_file.name;
    lyc_el.metaSize.textContent = lyc_format_size(lyc_file.size);
    lyc_el.state.textContent = '已选择图片，可以开始识别';
  }

  function lyc_show_result(lyc_text, lyc_is_error) {
    lyc_el.result.innerHTML =
      '<span class="lyc_vision_role">' + (lyc_is_error ? '错误' : '图片描述') + '</span>' +
      '<div class="lyc_vision_body' + (lyc_is_error ? ' lyc_vision_error' : '') + '">' + lyc_escape_html(lyc_text) + '</div>';
  }

  lyc_el.file.addEventListener('change', function () {
    var lyc_file = lyc_el.file.files[0];

    if (!lyc_file) {
      return;
    }

    if (lyc_allowed.indexOf(lyc_file.type) === -1) {
      lyc_el.state.textContent = '格式不支持';
      lyc_show_result('请上传 png / jpg / webp / gif / bmp 格式的图片', true);
      lyc_el.file.value = '';
      return;
    }

    if (lyc_file.size > lyc_max_size) {
      lyc_el.state.textContent = '图片过大';
      lyc_show_result('图片超过 8MB，请压缩后再上传', true);
      lyc_el.file.value = '';
      return;
    }

    lyc_show_preview(lyc_file);
  });

  // 拖拽上传
  ['dragenter', 'dragover'].forEach(function (lyc_type) {
    lyc_el.drop.addEventListener(lyc_type, function (lyc_event) {
      lyc_event.preventDefault();
      lyc_el.drop.classList.add('lyc_vision_over');
    });
  });

  ['dragleave', 'drop'].forEach(function (lyc_type) {
    lyc_el.drop.addEventListener(lyc_type, function (lyc_event) {
      lyc_event.preventDefault();
      lyc_el.drop.classList.remove('lyc_vision_over');
    });
  });

  lyc_el.drop.addEventListener('drop', function (lyc_event) {
    var lyc_file = lyc_event.dataTransfer.files[0];

    if (!lyc_file) {
      return;
    }

    // 把拖入的文件塞进 input，保持后续提交逻辑一致
    var lyc_transfer = new DataTransfer();
    lyc_transfer.items.add(lyc_file);
    lyc_el.file.files = lyc_transfer.files;
    lyc_el.file.dispatchEvent(new Event('change'));
  });

  lyc_el.form.addEventListener('submit', async function (lyc_event) {
    lyc_event.preventDefault();

    var lyc_file = lyc_el.file.files[0];

    if (!lyc_file) {
      lyc_el.state.textContent = '请先选择图片';
      return;
    }

    var lyc_form_data = new FormData();
    lyc_form_data.append('image', lyc_file);
    lyc_form_data.append('prompt', lyc_el.prompt.value.trim());

    lyc_el.btn.disabled = true;
    lyc_el.btn.textContent = '识别中';
    lyc_el.state.textContent = '正在请求视觉模型，请稍候 ...';
    lyc_el.result.innerHTML = '';

    try {
      var lyc_res = await fetch('/api/vision', { method: 'POST', body: lyc_form_data });
      var lyc_json = await lyc_res.json();
      console.log('POST /api/vision 返回：', lyc_json);

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '识别失败');
      }

      lyc_show_result(lyc_json.data.description, false);
      lyc_el.state.textContent = '识别完成 · ' + lyc_json.data.model;
    } catch (lyc_err) {
      console.error('POST /api/vision 请求失败：', lyc_err);
      lyc_show_result(lyc_err.message, true);
      lyc_el.state.textContent = '识别失败，请查看控制台';
    } finally {
      lyc_el.btn.disabled = false;
      lyc_el.btn.textContent = '开始识别';
    }
  });

  lyc_el.reset.addEventListener('click', function () {
    lyc_el.file.value = '';
    lyc_el.prompt.value = '';
    lyc_el.preview.classList.remove('lyc_vision_show');
    lyc_el.img.removeAttribute('src');
    lyc_el.result.innerHTML = '';
    lyc_el.state.textContent = '等待选择图片';

    if (lyc_object_url) {
      URL.revokeObjectURL(lyc_object_url);
      lyc_object_url = '';
    }
  });
})();
