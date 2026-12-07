/* 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex） */
/* ============================================================
   唯品会特卖商城 - 个人设置脚本
   24001010817 梁钰承
   JS效果：预设头像切换、本地上传头像预览（FileReader）、
          表单校验、资料保存与回显（localStorage）、退出登录
   ============================================================ */

var liangAvatarSrc = "img/vip-favicon.ico";   /* 当前选中的头像 */

/* ---------- 回显已保存资料 ---------- */
liangCurrentUser().then(function(lyc_user){
if(!lyc_user){if (new URLSearchParams(location.search).has('edit')) location.replace('login.html');return;}
document.querySelector('[data-lyc-member]').textContent = lyc_user.nickname || '唯品会会员';
if (lyc_user.avatar) document.querySelector('.lyc_memberrow img').src=lyc_user.avatar;
if (lyc_user) {
    document.getElementById("liangNicknameInput").value = lyc_user.nickname || "";
    document.getElementById("liangAddress").value = lyc_user.address || "";
    if (lyc_user.birthday) document.getElementById("liangBirthday").value = lyc_user.birthday;
    if (lyc_user.avatar) {
        liangAvatarSrc = lyc_user.avatar;
        if (lyc_user.avatar.indexOf("data:image/") === 0) {
            document.getElementById("liangAvatarPreview").src = lyc_user.avatar;
            document.getElementById("liangAvatarPreview").hidden = false;
        }
        document.querySelectorAll("#liangAvatarPicker img").forEach(function (lyc_img) {
            lyc_img.classList.toggle("liang-active", lyc_img.getAttribute("data-src") === lyc_user.avatar);
        });
    }
    document.querySelectorAll("input[name='liangGender']").forEach(function (lyc_r) {
        lyc_r.checked = lyc_r.value === (lyc_user.gender || "男");
    });
}

/* ---------- JS效果：预设头像单选 ---------- */
var lyc_pickerEl = document.getElementById("liangAvatarPicker");
lyc_pickerEl.addEventListener("click", function (lyc_e) {
    var lyc_img = lyc_e.target.closest("img");
    if (!lyc_img) return;
    liangAvatarSrc = lyc_img.getAttribute("data-src");
    if (!liangAvatarSrc) { liangAvatarSrc = lyc_img.src; return; }
    lyc_pickerEl.querySelectorAll("img").forEach(function (lyc_t) {
        lyc_t.classList.toggle("liang-active", lyc_t === lyc_img);
    });
});

/* ---------- JS效果：本地上传头像（FileReader 本地预览） ---------- */
document.getElementById("liangAvatarFile").addEventListener("change", function () {
    var lyc_file = this.files[0];
    if (!lyc_file) return;
    if (lyc_file.type.indexOf("image/") !== 0) {
        liangToast("请选择图片文件");
        return;
    }
    if (lyc_file.size > 1024 * 1024) { liangToast("请选择不超过1MB的头像"); return; }
    var lyc_reader = new FileReader();
    lyc_reader.onload = function () {
        liangAvatarSrc = lyc_reader.result;
        var lyc_preview = document.getElementById("liangAvatarPreview");
        lyc_preview.src = lyc_reader.result;
        lyc_preview.hidden = false;
        lyc_pickerEl.querySelectorAll("img").forEach(function (lyc_img) { lyc_img.classList.remove("liang-active"); });
        liangToast("头像已选择，记得点击保存");
    };
    lyc_reader.onerror = function () { liangToast("图片读取失败，请重新选择"); };
    lyc_reader.readAsDataURL(lyc_file);
});

/* ---------- JS效果：保存校验 + 写入 localStorage ---------- */
document.getElementById("liangSaveBtn").addEventListener("click", function () {
    var lyc_nickname = document.getElementById("liangNicknameInput").value.trim();
    var lyc_address = document.getElementById("liangAddress").value.trim();
    var lyc_birthday = document.getElementById("liangBirthday").value;
    var lyc_gender = document.querySelector("input[name='liangGender']:checked").value;

    if (lyc_nickname.length < 2 || lyc_nickname.length > 12) {
        liangToast("昵称长度需为 2-12 位");
        return;
    }
    if (lyc_address && lyc_address.length < 5) {
        liangToast("收货地址太短啦");
        return;
    }

    var lyc_old = LiangUser.read() || {};
    if (!lyc_old.phone) { liangToast("请先登录后保存个人资料"); return; }
    if (lyc_birthday && new Date(lyc_birthday + "T00:00:00") > new Date()) { liangToast("生日不能晚于今天"); return; }
    LiangUser.write({
        phone: lyc_old.phone || "",
        nickname: lyc_nickname,
        gender: lyc_gender,
        birthday: lyc_birthday,
        address: lyc_address,
        avatar: liangAvatarSrc
    });
    liangToast("保存成功！");
    setTimeout(function () { location.href = "profile.html"; }, 1200);
});

/* ---------- 退出登录 ---------- */
document.getElementById("liangLogout").addEventListener("click", async function () {
    try {await liangAPI('auth/logout','POST');}catch(lyc_e){liangToast('退出失败，请重试');return;}
    sessionStorage.removeItem('liang_token');
    localStorage.removeItem(LiangUser.KEY);
    liangToast("已退出登录");
    setTimeout(function () { location.href = "login.html"; }, 1000);
});
});
