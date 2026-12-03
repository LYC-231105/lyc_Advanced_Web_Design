/**
 * 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-19 | 大模型：DeepSeek-V4.1-Flash
 * 说明：首页右侧深绿区域内的 canvas 粒子连线动画（原生 Canvas API，无第三方库）
 *       动效强度较低；系统开启「减少动态效果」时只绘制静态画面
 */
(function () {
  'use strict';

  var lyc_canvas = document.getElementById('lyc_canvas');
  if (!lyc_canvas) {
    return;
  }

  var lyc_ctx = lyc_canvas.getContext('2d');
  var lyc_dpr = Math.min(window.devicePixelRatio || 1, 2);
  var lyc_width = 0;
  var lyc_height = 0;
  var lyc_particles = [];
  var lyc_palette = ['#8fb3a6', '#b9cec3', '#d8c9a6'];
  var lyc_link_distance = 108;
  var lyc_reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function lyc_random(lyc_min, lyc_max) {
    return lyc_min + Math.random() * (lyc_max - lyc_min);
  }

  function lyc_create_particle() {
    return {
      lyc_px: lyc_random(0, lyc_width),
      lyc_py: lyc_random(0, lyc_height),
      lyc_vx: lyc_random(-0.16, 0.16),
      lyc_vy: lyc_random(-0.16, 0.16),
      lyc_radius: lyc_random(0.8, 1.8),
      lyc_color: lyc_palette[Math.floor(Math.random() * lyc_palette.length)]
    };
  }

  function lyc_resize() {
    var lyc_parent = lyc_canvas.parentElement;
    lyc_width = lyc_parent.clientWidth || window.innerWidth;
    lyc_height = lyc_parent.clientHeight || window.innerHeight;
    lyc_canvas.width = Math.floor(lyc_width * lyc_dpr);
    lyc_canvas.height = Math.floor(lyc_height * lyc_dpr);
    lyc_ctx.setTransform(lyc_dpr, 0, 0, lyc_dpr, 0, 0);

    // 严格控制粒子数量，保持画面安静
    var lyc_target = Math.max(14, Math.min(52, Math.round((lyc_width * lyc_height) / 17000)));
    while (lyc_particles.length < lyc_target) {
      lyc_particles.push(lyc_create_particle());
    }
    if (lyc_particles.length > lyc_target) {
      lyc_particles.length = lyc_target;
    }
  }

  function lyc_update_particle(lyc_particle) {
    lyc_particle.lyc_px += lyc_particle.lyc_vx;
    lyc_particle.lyc_py += lyc_particle.lyc_vy;

    if (lyc_particle.lyc_px < 0 || lyc_particle.lyc_px > lyc_width) {
      lyc_particle.lyc_vx *= -1;
    }
    if (lyc_particle.lyc_py < 0 || lyc_particle.lyc_py > lyc_height) {
      lyc_particle.lyc_vy *= -1;
    }
  }

  function lyc_draw_lines() {
    for (var lyc_i = 0; lyc_i < lyc_particles.length; lyc_i++) {
      for (var lyc_j = lyc_i + 1; lyc_j < lyc_particles.length; lyc_j++) {
        var lyc_a = lyc_particles[lyc_i];
        var lyc_b = lyc_particles[lyc_j];
        var lyc_dx = lyc_a.lyc_px - lyc_b.lyc_px;
        var lyc_dy = lyc_a.lyc_py - lyc_b.lyc_py;
        var lyc_distance = Math.sqrt(lyc_dx * lyc_dx + lyc_dy * lyc_dy);

        if (lyc_distance < lyc_link_distance) {
          var lyc_alpha = (1 - lyc_distance / lyc_link_distance) * 0.12;
          lyc_ctx.strokeStyle = 'rgba(214, 228, 220, ' + lyc_alpha.toFixed(3) + ')';
          lyc_ctx.lineWidth = 1;
          lyc_ctx.beginPath();
          lyc_ctx.moveTo(lyc_a.lyc_px, lyc_a.lyc_py);
          lyc_ctx.lineTo(lyc_b.lyc_px, lyc_b.lyc_py);
          lyc_ctx.stroke();
        }
      }
    }
  }

  function lyc_draw_particles() {
    for (var lyc_i = 0; lyc_i < lyc_particles.length; lyc_i++) {
      var lyc_particle = lyc_particles[lyc_i];
      lyc_ctx.beginPath();
      lyc_ctx.arc(lyc_particle.lyc_px, lyc_particle.lyc_py, lyc_particle.lyc_radius, 0, Math.PI * 2);
      lyc_ctx.fillStyle = lyc_particle.lyc_color;
      lyc_ctx.globalAlpha = 0.45;
      lyc_ctx.fill();
      lyc_ctx.globalAlpha = 1;
    }
  }

  function lyc_start() {
    lyc_ctx.clearRect(0, 0, lyc_width, lyc_height);
    for (var lyc_i = 0; lyc_i < lyc_particles.length; lyc_i++) {
      lyc_update_particle(lyc_particles[lyc_i]);
    }
    lyc_draw_lines();
    lyc_draw_particles();
    window.requestAnimationFrame(lyc_start);
  }

  function lyc_init() {
    lyc_resize();
    if (lyc_reduce) {
      // 减少动态效果：只绘制一次静态画面
      lyc_ctx.clearRect(0, 0, lyc_width, lyc_height);
      lyc_draw_lines();
      lyc_draw_particles();
      return;
    }
    window.requestAnimationFrame(lyc_start);
  }

  window.addEventListener('resize', function () {
    lyc_resize();
    if (lyc_reduce) {
      lyc_ctx.clearRect(0, 0, lyc_width, lyc_height);
      lyc_draw_lines();
      lyc_draw_particles();
    }
  });

  lyc_init();
})();
