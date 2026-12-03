/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：AI 聊天 / 在线客服 共用逻辑。两个页面只差 system 提示词，接口都是 POST /api/chat
 */
(function () {
  'use strict';

  // 页面模式：chat = AI 聊天，service = 在线客服
  var lyc_mode = document.body.getAttribute('data-lyc-mode') || 'chat';
  var lyc_is_service = lyc_mode === 'service';

  // 人设不同，接口相同：只换这一句 system 提示词
  var lyc_system_prompt = lyc_is_service
    ? '你是「中华美食街」的在线客服。只回答三类问题：1. 营业时间 2. 招牌菜 3. 配送范围。' +
      '其他问题一律礼貌拒绝，并引导用户留下联系方式等待回复。回答简短、客气，不超过 80 字。'
    : '你是一个有用的助手，回答准确、简洁，使用中文。';

  var lyc_ai_name = lyc_is_service ? '中华美食街客服' : 'AI';

  var lyc_prefix = lyc_is_service ? 'lyc_service' : 'lyc_chat';
  function lyc_by_id(lyc_name) {
    return document.getElementById(lyc_prefix + '_' + lyc_name);
  }

  var lyc_el = {
    provider: lyc_by_id('provider'),
    model: lyc_by_id('model'),
    clear: lyc_by_id('clear'),
    log: lyc_by_id('log'),
    thinking: lyc_by_id('thinking'),
    form: lyc_by_id('form'),
    input: lyc_by_id('input'),
    send: lyc_by_id('send'),
    chips: lyc_by_id('chips')
  };

  var lyc_state = {
    // 只保留 user / assistant 两类历史，system 在每次请求时重新拼在最前面
    history: [],
    providers: [],
    busy: false
  };

  var lyc_empty_text = lyc_is_service
    ? '您好，欢迎光临中华美食街！营业时间、招牌菜、配送范围这三类问题都可以问我。'
    : '还没有对话，先在下面输入一个问题吧';

  function lyc_scroll_bottom() {
    lyc_el.log.scrollTop = lyc_el.log.scrollHeight;
  }

  function lyc_clear_empty() {
    var lyc_empty = lyc_el.log.querySelector('.lyc_chat_empty');
    if (lyc_empty) {
      lyc_empty.parentNode.removeChild(lyc_empty);
    }
  }

  // kind：user / assistant / error / notice
  function lyc_push_message(lyc_kind, lyc_text) {
    lyc_clear_empty();

    var lyc_role_map = {
      user: '你',
      assistant: lyc_ai_name,
      error: '错误',
      notice: '提示'
    };

    var lyc_wrap = document.createElement('div');
    lyc_wrap.className = 'lyc_msg lyc_msg_' + lyc_kind;

    var lyc_role = document.createElement('span');
    lyc_role.className = 'lyc_msg_role';
    lyc_role.textContent = lyc_role_map[lyc_kind] || '';

    var lyc_body = document.createElement('div');
    lyc_body.className = 'lyc_msg_body';
    // 用 textContent 写入，避免把模型返回的内容当成 HTML 执行
    lyc_body.textContent = lyc_text;

    lyc_wrap.appendChild(lyc_role);
    lyc_wrap.appendChild(lyc_body);
    lyc_el.log.appendChild(lyc_wrap);
    lyc_scroll_bottom();
  }

  function lyc_set_busy(lyc_busy) {
    lyc_state.busy = lyc_busy;
    lyc_el.thinking.hidden = !lyc_busy;
    lyc_el.send.disabled = lyc_busy;
    lyc_el.provider.disabled = lyc_busy;
    lyc_el.send.textContent = lyc_busy ? '思考中' : '发送';
    if (lyc_busy) {
      lyc_scroll_bottom();
    }
  }

  function lyc_current_provider() {
    return lyc_el.provider.value;
  }

  function lyc_update_model_label() {
    var lyc_provider = lyc_current_provider();
    var lyc_found = null;

    lyc_state.providers.forEach(function (lyc_item) {
      if (lyc_item.id === lyc_provider) {
        lyc_found = lyc_item;
      }
    });

    if (!lyc_found) {
      lyc_el.model.textContent = '模型：' + lyc_provider;
      return;
    }

    lyc_el.model.textContent = lyc_found.model + (lyc_found.ready ? '' : ' · 未配置 Key');
  }

  // 读取后端平台清单：只返回平台名与模型名，不含 Key
  async function lyc_load_providers() {
    try {
      var lyc_res = await fetch('/api/chat/providers');
      var lyc_json = await lyc_res.json();
      console.log('GET /api/chat/providers 返回：', lyc_json);

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '平台清单获取失败');
      }

      lyc_state.providers = (lyc_json.data && lyc_json.data.list) || [];

      // 用后端清单回填下拉框，保证前端选项与后端配置一致
      if (lyc_state.providers.length) {
        var lyc_keep = lyc_current_provider();
        lyc_el.provider.innerHTML = '';

        lyc_state.providers.forEach(function (lyc_item) {
          var lyc_option = document.createElement('option');
          lyc_option.value = lyc_item.id;
          lyc_option.textContent = lyc_item.label;
          lyc_el.provider.appendChild(lyc_option);
        });

        var lyc_exists = lyc_state.providers.some(function (lyc_item) {
          return lyc_item.id === lyc_keep;
        });

        if (lyc_exists) {
          lyc_el.provider.value = lyc_keep;
        }
      }

      lyc_update_model_label();
    } catch (lyc_err) {
      console.error('GET /api/chat/providers 请求失败：', lyc_err);
      lyc_el.model.textContent = '平台清单加载失败，使用默认配置';
      lyc_update_model_label();
    }
  }

  async function lyc_send(lyc_text) {
    var lyc_content = String(lyc_text || '').trim();

    if (!lyc_content || lyc_state.busy) {
      return;
    }

    lyc_push_message('user', lyc_content);
    lyc_state.history.push({ role: 'user', content: lyc_content });

    lyc_el.input.value = '';
    lyc_set_busy(true);

    try {
      // 多轮对话：system + 之前的全部消息，一起发给后端
      var lyc_messages = [{ role: 'system', content: lyc_system_prompt }].concat(lyc_state.history);

      var lyc_res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: lyc_current_provider(),
          messages: lyc_messages
        })
      });

      var lyc_json = await lyc_res.json();
      console.log('POST /api/chat 返回：', lyc_json);

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '接口返回失败');
      }

      var lyc_reply = lyc_json.data.reply;
      lyc_state.history.push({ role: 'assistant', content: lyc_reply });
      lyc_push_message('assistant', lyc_reply);

      if (lyc_json.data.model) {
        lyc_el.model.textContent = lyc_json.data.model + ' · ' + lyc_json.data.provider;
      }
    } catch (lyc_err) {
      console.error('POST /api/chat 请求失败：', lyc_err);
      lyc_push_message('error', '回答失败：' + lyc_err.message);
    } finally {
      lyc_set_busy(false);
      lyc_el.input.focus();
    }
  }

  function lyc_reset() {
    lyc_state.history = [];
    lyc_el.log.innerHTML = '<div class="lyc_chat_empty">' + lyc_empty_text + '</div>';
    lyc_el.input.value = '';
    lyc_el.input.focus();
  }

  lyc_el.form.addEventListener('submit', function (lyc_event) {
    lyc_event.preventDefault();
    lyc_send(lyc_el.input.value);
  });

  // Enter 发送，Shift + Enter 换行
  lyc_el.input.addEventListener('keydown', function (lyc_event) {
    if (lyc_event.key === 'Enter' && !lyc_event.shiftKey) {
      lyc_event.preventDefault();
      lyc_send(lyc_el.input.value);
    }
  });

  lyc_el.clear.addEventListener('click', lyc_reset);

  // 平台切换：历史消息保留，继续一起发送，验证“换平台只改三个值”
  lyc_el.provider.addEventListener('change', function () {
    lyc_update_model_label();

    if (lyc_state.history.length) {
      var lyc_label = lyc_el.provider.options[lyc_el.provider.selectedIndex].text;
      lyc_push_message('notice', '已切换到「' + lyc_label + '」，前面的对话会一并发送给新平台');
    }
  });

  lyc_el.chips.addEventListener('click', function (lyc_event) {
    var lyc_btn = lyc_event.target.closest('.lyc_chip');
    if (!lyc_btn) {
      return;
    }
    lyc_send(lyc_btn.getAttribute('data-lyc-question'));
  });

  lyc_load_providers();
})();
