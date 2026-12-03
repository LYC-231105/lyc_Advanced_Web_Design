/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-23 | 大模型：DeepSeek-V4.1-Flash
 * 说明：语音识别页面逻辑 —— 浏览器录音（转 16kHz 单声道 WAV）/ 选择音频文件，调用 /api/asr 输出文字
 */
(function () {
  'use strict';

  var lyc_el = {
    record: document.getElementById('lyc_asr_record'),
    recordText: document.getElementById('lyc_asr_record_text'),
    file: document.getElementById('lyc_asr_file'),
    state: document.getElementById('lyc_asr_state'),
    player: document.getElementById('lyc_asr_player'),
    audio: document.getElementById('lyc_asr_audio'),
    meta: document.getElementById('lyc_asr_meta'),
    btn: document.getElementById('lyc_asr_btn'),
    reset: document.getElementById('lyc_asr_reset'),
    tip: document.getElementById('lyc_asr_tip'),
    result: document.getElementById('lyc_asr_result')
  };

  var lyc_state = {
    blob: null,
    name: 'audio.wav',
    url: '',
    recorder: null,
    chunks: [],
    recording: false
  };

  var lyc_max_size = 20 * 1024 * 1024;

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

  function lyc_set_state(lyc_text) {
    lyc_el.state.textContent = lyc_text;
  }

  function lyc_show_audio(lyc_blob, lyc_name, lyc_extra) {
    if (lyc_state.url) {
      URL.revokeObjectURL(lyc_state.url);
    }

    lyc_state.blob = lyc_blob;
    lyc_state.name = lyc_name;
    lyc_state.url = URL.createObjectURL(lyc_blob);

    lyc_el.audio.src = lyc_state.url;
    lyc_el.player.classList.add('lyc_asr_show');
    lyc_el.meta.textContent = lyc_name + ' · ' + lyc_format_size(lyc_blob.size) + (lyc_extra || '');
  }

  // 双声道下混为单声道后，编码成 16 位 PCM 的 WAV
  function lyc_encode_wav(lyc_samples, lyc_rate) {
    const lyc_buffer = new ArrayBuffer(44 + lyc_samples.length * 2);
    const lyc_view = new DataView(lyc_buffer);

    function lyc_write_string(lyc_offset, lyc_str) {
      for (let lyc_i = 0; lyc_i < lyc_str.length; lyc_i++) {
        lyc_view.setUint8(lyc_offset + lyc_i, lyc_str.charCodeAt(lyc_i));
      }
    }

    lyc_write_string(0, 'RIFF');
    lyc_view.setUint32(4, 36 + lyc_samples.length * 2, true);
    lyc_write_string(8, 'WAVE');
    lyc_write_string(12, 'fmt ');
    lyc_view.setUint32(16, 16, true);
    lyc_view.setUint16(20, 1, true);
    lyc_view.setUint16(22, 1, true);
    lyc_view.setUint32(24, lyc_rate, true);
    lyc_view.setUint32(28, lyc_rate * 2, true);
    lyc_view.setUint16(32, 2, true);
    lyc_view.setUint16(34, 16, true);
    lyc_write_string(36, 'data');
    lyc_view.setUint32(40, lyc_samples.length * 2, true);

    let lyc_offset = 44;
    for (let lyc_i = 0; lyc_i < lyc_samples.length; lyc_i++) {
      const lyc_sample = Math.max(-1, Math.min(1, lyc_samples[lyc_i]));
      lyc_view.setInt16(lyc_offset, lyc_sample < 0 ? lyc_sample * 0x8000 : lyc_sample * 0x7fff, true);
      lyc_offset += 2;
    }

    return new Blob([lyc_buffer], { type: 'audio/wav' });
  }

  // 录音得到的是 webm/opus，先解码再重采样成 16kHz 单声道 WAV，兼容性最好
  async function lyc_to_wav(lyc_blob) {
    const lyc_array = await lyc_blob.arrayBuffer();
    const lyc_ctx = new (window.AudioContext || window.webkitAudioContext)();
    const lyc_decoded = await lyc_ctx.decodeAudioData(lyc_array);
    const lyc_rate = 16000;
    const lyc_frames = Math.ceil(lyc_decoded.duration * lyc_rate);
    const lyc_offline = new OfflineAudioContext(1, lyc_frames, lyc_rate);
    const lyc_source = lyc_offline.createBufferSource();
    lyc_source.buffer = lyc_decoded;
    lyc_source.connect(lyc_offline.destination);
    lyc_source.start(0);
    const lyc_rendered = await lyc_offline.startRendering();
    lyc_ctx.close();
    return lyc_encode_wav(lyc_rendered.getChannelData(0), lyc_rate);
  }

  async function lyc_start_record() {
    try {
      const lyc_stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const lyc_mime = window.MediaRecorder && MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '';
      const lyc_recorder = lyc_mime ? new MediaRecorder(lyc_stream, { mimeType: lyc_mime }) : new MediaRecorder(lyc_stream);

      lyc_state.chunks = [];

      lyc_recorder.ondataavailable = function (lyc_event) {
        if (lyc_event.data && lyc_event.data.size) {
          lyc_state.chunks.push(lyc_event.data);
        }
      };

      lyc_recorder.onstop = async function () {
        lyc_stream.getTracks().forEach(function (lyc_track) {
          lyc_track.stop();
        });

        const lyc_raw = new Blob(lyc_state.chunks, { type: lyc_recorder.mimeType || 'audio/webm' });
        lyc_set_state('正在转换成 WAV ...');

        try {
          const lyc_wav = await lyc_to_wav(lyc_raw);
          lyc_show_audio(lyc_wav, '录音.wav', ' · 16kHz 单声道');
          lyc_set_state('录音已就绪，可以开始识别');
        } catch (lyc_err) {
          console.error('录音转 WAV 失败，改为直接上传原始录音：', lyc_err);
          lyc_show_audio(lyc_raw, '录音.webm', '');
          lyc_set_state('已录音，可以开始识别');
        }
      };

      lyc_recorder.start();
      lyc_state.recorder = lyc_recorder;
      lyc_state.recording = true;

      lyc_el.record.classList.add('lyc_asr_recording');
      lyc_el.recordText.textContent = '停止录音';
      lyc_set_state('正在录音 ...');
    } catch (lyc_err) {
      console.error('无法访问麦克风：', lyc_err);
      lyc_set_state('无法访问麦克风，请检查浏览器权限');
    }
  }

  function lyc_stop_record() {
    if (lyc_state.recorder && lyc_state.recording) {
      lyc_state.recorder.stop();
      lyc_state.recording = false;
      lyc_el.record.classList.remove('lyc_asr_recording');
      lyc_el.recordText.textContent = '重新录音';
      lyc_set_state('录音结束，正在处理 ...');
    }
  }

  lyc_el.record.addEventListener('click', function () {
    if (lyc_state.recording) {
      lyc_stop_record();
    } else {
      lyc_start_record();
    }
  });

  lyc_el.file.addEventListener('change', function () {
    const lyc_file = lyc_el.file.files[0];

    if (!lyc_file) {
      return;
    }

    if (lyc_file.size > lyc_max_size) {
      lyc_set_state('音频超过 20MB，请缩短后重试');
      return;
    }

    lyc_show_audio(lyc_file, lyc_file.name, '');
    lyc_set_state('音频已就绪，可以开始识别');
  });

  function lyc_show_result(lyc_text, lyc_is_error, lyc_meta) {
    if (lyc_is_error) {
      lyc_el.result.innerHTML =
        '<span class="lyc_asr_role">错误</span>' +
        '<div class="lyc_asr_text lyc_asr_error">' + lyc_escape_html(lyc_text) + '</div>';
      return;
    }

    lyc_el.result.innerHTML =
      '<span class="lyc_asr_role">识别结果 <button class="lyc_asr_copy" type="button" id="lyc_asr_copy">复制文字</button></span>' +
      '<div class="lyc_asr_text">' + lyc_escape_html(lyc_text) + '</div>' +
      '<span class="lyc_asr_meta">' + lyc_escape_html(lyc_meta) + '</span>';
  }

  lyc_el.result.addEventListener('click', async function (lyc_event) {
    if (!lyc_event.target.closest('#lyc_asr_copy')) {
      return;
    }

    const lyc_text = lyc_el.result.querySelector('.lyc_asr_text');

    try {
      await navigator.clipboard.writeText(lyc_text.textContent);
      lyc_event.target.textContent = '已复制';
      setTimeout(function () {
        lyc_event.target.textContent = '复制文字';
      }, 1500);
    } catch (lyc_err) {
      console.error('复制失败：', lyc_err);
      lyc_event.target.textContent = '复制失败';
    }
  });

  lyc_el.btn.addEventListener('click', async function () {
    if (!lyc_state.blob) {
      lyc_set_state('请先录音或选择音频文件');
      return;
    }

    const lyc_form_data = new FormData();
    lyc_form_data.append('audio', new File([lyc_state.blob], lyc_state.name, { type: lyc_state.blob.type || 'audio/wav' }));

    lyc_el.btn.disabled = true;
    lyc_el.btn.textContent = '识别中';
    lyc_el.tip.textContent = '正在请求七牛 Qwen-Audio-3.0-ASR-Flash ...';
    lyc_el.result.innerHTML = '';

    try {
      const lyc_res = await fetch('/api/asr', { method: 'POST', body: lyc_form_data });
      const lyc_json = await lyc_res.json();
      console.log('POST /api/asr 返回：', lyc_json);

      if (lyc_json.code !== 0) {
        throw new Error(lyc_json.msg || '识别失败');
      }

      const lyc_seconds = lyc_json.data.usage && lyc_json.data.usage.seconds ? ` · 音频 ${lyc_json.data.usage.seconds} 秒` : '';
      lyc_show_result(lyc_json.data.text, false, lyc_json.data.model + lyc_seconds);
      lyc_set_state('识别完成');
    } catch (lyc_err) {
      console.error('POST /api/asr 请求失败：', lyc_err);
      lyc_show_result(lyc_err.message, true);
      lyc_set_state('识别失败，请查看控制台');
    } finally {
      lyc_el.btn.disabled = false;
      lyc_el.btn.textContent = '开始识别';
      lyc_el.tip.textContent = '支持 wav / mp3 / m4a / aac / flac / ogg / webm，≤ 20MB';
    }
  });

  lyc_el.reset.addEventListener('click', function () {
    if (lyc_state.recording) {
      lyc_stop_record();
    }

    if (lyc_state.url) {
      URL.revokeObjectURL(lyc_state.url);
      lyc_state.url = '';
    }

    lyc_state.blob = null;
    lyc_state.name = 'audio.wav';
    lyc_el.file.value = '';
    lyc_el.audio.removeAttribute('src');
    lyc_el.player.classList.remove('lyc_asr_show');
    lyc_el.result.innerHTML = '';
    lyc_el.recordText.textContent = '开始录音';
    lyc_set_state('等待录音或选择文件');
  });
})();
