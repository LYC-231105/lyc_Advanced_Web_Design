/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：LLM 实践页逻辑 —— 四项现场演示（AI 客服切换 / 知识库 / 图像 / 语音）
 */
(function () {
  'use strict';

  var lyc_el = {
    provider: document.getElementById('lyc_llm_provider'),
    model: document.getElementById('lyc_llm_model'),
    chatLog: document.getElementById('lyc_llm_chat_log'),
    chatForm: document.getElementById('lyc_llm_chat_form'),
    chatInput: document.getElementById('lyc_llm_chat_input'),
    chatSend: document.getElementById('lyc_llm_chat_send'),
    kbFile: document.getElementById('lyc_llm_kb_file'),
    kbSummary: document.getElementById('lyc_llm_kb_summary'),
    kbList: document.getElementById('lyc_llm_kb_list'),
    kbForm: document.getElementById('lyc_llm_kb_form'),
    kbInput: document.getElementById('lyc_llm_kb_input'),
    kbSend: document.getElementById('lyc_llm_kb_send'),
    kbAnswer: document.getElementById('lyc_llm_kb_answer'),
    visionFile: document.getElementById('lyc_llm_vision_file'),
    visionSend: document.getElementById('lyc_llm_vision_send'),
    visionPreview: document.getElementById('lyc_llm_vision_preview'),
    visionPrompt: document.getElementById('lyc_llm_vision_prompt'),
    visionResult: document.getElementById('lyc_llm_vision_result'),
    asrFile: document.getElementById('lyc_llm_asr_file'),
    asrSend: document.getElementById('lyc_llm_asr_send'),
    asrName: document.getElementById('lyc_llm_asr_name'),
    asrResult: document.getElementById('lyc_llm_asr_result')
  };

  var lyc_chat_history = [];
  var lyc_providers = [];
  var lyc_kb_files = [];
  var lyc_vision_pick = null;
  var lyc_asr_pick = null;

  // 客服人设与在线客服页一致
  var lyc_system_prompt =
    '你是「中华美食街」的在线客服。只回答三类问题：1. 营业时间 2. 招牌菜 3. 配送范围。' +
    '其他问题一律礼貌拒绝，并引导用户留下联系方式等待回复。回答简短、客气，不超过 80 字。';

  /* ---------------- 公共工具 ---------------- */

  function lyc_short(lyc_text, lyc_len) {
    var lyc_value = String(lyc_text || '').replace(/\s+/g, ' ').trim();
    return lyc_value.length > lyc_len ? lyc_value.slice(0, lyc_len) + '…' : lyc_value;
  }

  // 统一请求：把接口返回完整输出到控制台，并按 code 判断成功
  async function lyc_request(lyc_url, lyc_options) {
    var lyc_res = await fetch(lyc_url, lyc_options);
    var lyc_json = await lyc_res.json();
    console.log(lyc_url + ' 返回：', lyc_json);
    return lyc_json;
  }

  function lyc_show_answer(lyc_box, lyc_text, lyc_is_error) {
    lyc_box.hidden = false;
    lyc_box.classList.toggle('lyc_llm_error', Boolean(lyc_is_error));
    lyc_box.textContent = lyc_text;
  }

  function lyc_set_busy(lyc_btn, lyc_busy, lyc_text) {
    lyc_btn.disabled = lyc_busy;
    lyc_btn.textContent = lyc_busy ? lyc_text : lyc_btn.getAttribute('data-lyc-idle') || lyc_btn.textContent;
  }

  /* ---------------- 01 AI 客服 + 平台切换 ---------------- */

  function lyc_chat_push(lyc_kind, lyc_text) {
    var lyc_msg = document.createElement('div');
    lyc_msg.className = 'lyc_llm_msg lyc_llm_msg_' + lyc_kind;
    lyc_msg.textContent = lyc_text;
    lyc_el.chatLog.appendChild(lyc_msg);
    lyc_el.chatLog.scrollTop = lyc_el.chatLog.scrollHeight;
  }

  function lyc_provider_label() {
    var lyc_opt = lyc_el.provider.options[lyc_el.provider.selectedIndex];
    return lyc_opt ? lyc_opt.text : lyc_el.provider.value;
  }

  function lyc_update_model(lyc_item) {
    if (lyc_item) {
      lyc_el.model.textContent = lyc_item.model + (lyc_item.ready ? '' : ' · 未配置 Key');
      return;
    }
    lyc_el.model.textContent = lyc_el.provider.value;
  }

  async function lyc_load_providers() {
    try {
      var lyc_json = await lyc_request('/api/chat/providers');

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '平台清单获取失败');
      }

      var lyc_list = (lyc_json.data && lyc_json.data.list) || [];
      var lyc_default = (lyc_json.data && lyc_json.data.default_provider) || 'siliconflow';

      if (lyc_list.length) {
        lyc_providers = lyc_list;
        lyc_el.provider.innerHTML = '';
        lyc_list.forEach(function (lyc_item) {
          var lyc_option = document.createElement('option');
          lyc_option.value = lyc_item.id;
          lyc_option.textContent = lyc_item.label;
          lyc_el.provider.appendChild(lyc_option);
        });
        lyc_el.provider.value = lyc_default;
        lyc_find_provider();
      }
    } catch (lyc_err) {
      console.error('平台清单加载失败：', lyc_err);
      lyc_el.model.textContent = '平台清单加载失败，使用默认配置';
    }
  }

  function lyc_find_provider() {
    var lyc_value = lyc_el.provider.value;
    var lyc_found = null;

    // 平台清单只含名称与模型名，Key 始终留在后端
    lyc_providers.forEach(function (lyc_item) {
      if (lyc_item.id === lyc_value) {
        lyc_found = lyc_item;
      }
    });

    lyc_update_model(lyc_found);
  }

  async function lyc_chat_send() {
    var lyc_text = lyc_el.chatInput.value.trim();

    if (!lyc_text || lyc_el.chatSend.disabled) {
      return;
    }

    lyc_chat_push('user', lyc_text);
    lyc_chat_history.push({ role: 'user', content: lyc_text });
    lyc_el.chatInput.value = '';

    lyc_el.chatSend.setAttribute('data-lyc-idle', '发送');
    lyc_set_busy(lyc_el.chatSend, true, '思考中…');
    lyc_el.provider.disabled = true;

    try {
      var lyc_json = await lyc_request('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: lyc_el.provider.value,
          messages: [{ role: 'system', content: lyc_system_prompt }].concat(lyc_chat_history)
        })
      });

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '接口返回失败');
      }

      lyc_chat_history.push({ role: 'assistant', content: lyc_json.data.reply });
      lyc_chat_push('ai', lyc_json.data.reply);
      lyc_el.model.textContent = lyc_json.data.model + ' · ' + lyc_json.data.provider;
    } catch (lyc_err) {
      console.error('AI 客服请求失败：', lyc_err);
      lyc_chat_push('err', '回答失败：' + lyc_err.message);
    } finally {
      lyc_el.chatSend.removeAttribute('data-lyc-idle');
      lyc_set_busy(lyc_el.chatSend, false, '思考中…');
      lyc_el.chatSend.textContent = '发送';
      lyc_el.provider.disabled = false;
      lyc_el.chatInput.focus();
    }
  }

  // 切换平台时保留历史，下一条消息会把完整对话发给新平台
  lyc_el.provider.addEventListener('change', function () {
    lyc_find_provider();
    lyc_chat_push('ai', '已切换到「' + lyc_provider_label() + '」，之前的对话会一并发送。');
  });

  lyc_el.chatForm.addEventListener('submit', function (lyc_event) {
    lyc_event.preventDefault();
    lyc_chat_send();
  });

  /* ---------------- 02 知识库 ---------------- */

  async function lyc_kb_refresh() {
    try {
      var lyc_json = await lyc_request('/api/kb/files');

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '知识库清单获取失败');
      }

      lyc_kb_files = (lyc_json.data && lyc_json.data.list) || [];
      lyc_el.kbSummary.textContent = '共 ' + (lyc_json.data.total || 0) + ' 个文件 · ' + (lyc_json.data.chunks || 0) + ' 段';
      lyc_el.kbList.innerHTML = '';

      lyc_kb_files.forEach(function (lyc_item) {
        var lyc_li = document.createElement('li');
        var lyc_name = document.createElement('span');
        lyc_name.textContent = lyc_item.name;

        var lyc_meta = document.createElement('small');
        lyc_meta.textContent = lyc_item.chunk_count + ' 段 · ' + lyc_item.char_count + ' 字';

        lyc_li.appendChild(lyc_name);
        lyc_li.appendChild(lyc_meta);
        lyc_el.kbList.appendChild(lyc_li);
      });
    } catch (lyc_err) {
      console.error('知识库清单加载失败：', lyc_err);
      lyc_el.kbSummary.textContent = '知识库清单加载失败';
    }
  }

  lyc_el.kbFile.addEventListener('change', async function () {
    var lyc_file = lyc_el.kbFile.files && lyc_el.kbFile.files[0];

    if (!lyc_file) {
      return;
    }

    var lyc_form = new FormData();
    lyc_form.append('file', lyc_file);
    lyc_el.kbSummary.textContent = '正在解析「' + lyc_file.name + '」...';

    try {
      var lyc_json = await lyc_request('/api/kb/upload', { method: 'POST', body: lyc_form });

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '上传失败');
      }

      lyc_show_answer(
        lyc_el.kbAnswer,
        '已加入知识库：' + lyc_json.data.name + '\n解析 ' + lyc_json.data.char_count + ' 字，切成 ' + lyc_json.data.chunk_count + ' 段。',
        false
      );
      await lyc_kb_refresh();
    } catch (lyc_err) {
      console.error('知识库上传失败：', lyc_err);
      lyc_show_answer(lyc_el.kbAnswer, '上传失败：' + lyc_err.message, true);
    } finally {
      lyc_el.kbFile.value = '';
    }
  });

  lyc_el.kbForm.addEventListener('submit', async function (lyc_event) {
    lyc_event.preventDefault();

    var lyc_question = lyc_el.kbInput.value.trim();

    if (!lyc_question || lyc_el.kbSend.disabled) {
      return;
    }

    lyc_el.kbSend.setAttribute('data-lyc-idle', '提问');
    lyc_set_busy(lyc_el.kbSend, true, '检索中…');

    try {
      var lyc_json = await lyc_request('/api/kb/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: lyc_question })
      });

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '问答失败');
      }

      lyc_show_answer(lyc_el.kbAnswer, lyc_json.data.reply, false);

      // 引用来源：文件名、片段序号与打分
      var lyc_sources = lyc_json.data.sources || [];

      if (lyc_sources.length) {
        var lyc_ol = document.createElement('ul');
        lyc_ol.className = 'lyc_llm_sources';

        lyc_sources.forEach(function (lyc_src) {
          var lyc_li = document.createElement('li');
          var lyc_b = document.createElement('b');
          lyc_b.textContent = lyc_src.file_name + ' 第 ' + lyc_src.seq + ' 段';
          lyc_li.appendChild(lyc_b);
          lyc_li.appendChild(document.createTextNode('（相关度 ' + Number(lyc_src.score).toFixed(2) + '）' + lyc_short(lyc_src.snippet, 40)));
          lyc_ol.appendChild(lyc_li);
        });

        lyc_el.kbAnswer.appendChild(lyc_ol);
      }

      lyc_el.kbInput.value = '';
    } catch (lyc_err) {
      console.error('知识库问答失败：', lyc_err);
      lyc_show_answer(lyc_el.kbAnswer, '问答失败：' + lyc_err.message, true);
    } finally {
      lyc_el.kbSend.removeAttribute('data-lyc-idle');
      lyc_el.kbSend.textContent = '提问';
      lyc_el.kbSend.disabled = false;
    }
  });

  /* ---------------- 03 图像识别 ---------------- */

  lyc_el.visionFile.addEventListener('change', function () {
    lyc_vision_pick = lyc_el.visionFile.files && lyc_el.visionFile.files[0] ? lyc_el.visionFile.files[0] : null;

    if (!lyc_vision_pick) {
      lyc_el.visionPreview.hidden = true;
      return;
    }

    lyc_el.visionPreview.src = URL.createObjectURL(lyc_vision_pick);
    lyc_el.visionPreview.hidden = false;
  });

  lyc_el.visionSend.addEventListener('click', async function () {
    if (!lyc_vision_pick) {
      lyc_show_answer(lyc_el.visionResult, '请先选择一张图片', true);
      return;
    }

    var lyc_form = new FormData();
    lyc_form.append('image', lyc_vision_pick);

    var lyc_prompt = lyc_el.visionPrompt.value.trim();
    if (lyc_prompt) {
      lyc_form.append('prompt', lyc_prompt);
    }

    lyc_el.visionSend.setAttribute('data-lyc-idle', '开始识别');
    lyc_set_busy(lyc_el.visionSend, true, '识别中…');
    lyc_show_answer(lyc_el.visionResult, '正在识别图片，请稍候...', false);

    try {
      var lyc_json = await lyc_request('/api/vision', { method: 'POST', body: lyc_form });

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '识别失败');
      }

      lyc_show_answer(lyc_el.visionResult, lyc_json.data.description, false);
    } catch (lyc_err) {
      console.error('图像识别失败：', lyc_err);
      lyc_show_answer(lyc_el.visionResult, '识别失败：' + lyc_err.message, true);
    } finally {
      lyc_el.visionSend.removeAttribute('data-lyc-idle');
      lyc_el.visionSend.textContent = '开始识别';
      lyc_el.visionSend.disabled = false;
    }
  });

  /* ---------------- 04 语音识别 ---------------- */

  lyc_el.asrFile.addEventListener('change', function () {
    lyc_asr_pick = lyc_el.asrFile.files && lyc_el.asrFile.files[0] ? lyc_el.asrFile.files[0] : null;
    lyc_el.asrName.textContent = lyc_asr_pick ? lyc_asr_pick.name + ' · ' + Math.round(lyc_asr_pick.size / 1024) + ' KB' : '还没有选择音频';
  });

  lyc_el.asrSend.addEventListener('click', async function () {
    if (!lyc_asr_pick) {
      lyc_show_answer(lyc_el.asrResult, '请先选择一个音频文件', true);
      return;
    }

    var lyc_form = new FormData();
    lyc_form.append('audio', lyc_asr_pick);

    lyc_el.asrSend.setAttribute('data-lyc-idle', '开始识别');
    lyc_set_busy(lyc_el.asrSend, true, '识别中…');
    lyc_show_answer(lyc_el.asrResult, '正在识别语音，请稍候...', false);

    try {
      var lyc_json = await lyc_request('/api/asr', { method: 'POST', body: lyc_form });

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '识别失败');
      }

      lyc_show_answer(lyc_el.asrResult, lyc_json.data.text, false);
    } catch (lyc_err) {
      console.error('语音识别失败：', lyc_err);
      lyc_show_answer(lyc_el.asrResult, '识别失败：' + lyc_err.message, true);
    } finally {
      lyc_el.asrSend.removeAttribute('data-lyc-idle');
      lyc_el.asrSend.textContent = '开始识别';
      lyc_el.asrSend.disabled = false;
    }
  });

  /* ---------------- 初始化 ---------------- */

  lyc_load_providers();
  lyc_kb_refresh();
})();
