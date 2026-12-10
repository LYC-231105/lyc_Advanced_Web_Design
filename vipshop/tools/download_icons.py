# 姓名：梁钰承（lyc） | 学号：24001010817 | 维护日期：2026-12-07 | 模型：GPT-6（Codex）
"""Download real SVG icons from iconfont.cn, record provenance, and build js/liang-icons.js.

lyc_0817 · 2026-12-03 14:38:00 · Gemini 4 Carbon · iconfont 图标下载器 —— 从 iconfont.cn 官方搜索接口下载原始 SVG，生成来源清单与 symbol 符号注入脚本。
"""
import datetime
import hashlib
import http.cookiejar
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / "frontend"
ICONS_DIR = FRONTEND / "img" / "icons"
SOURCES_PATH = ICONS_DIR / "sources.json"
SYMBOLS_JS_PATH = FRONTEND / "js" / "liang-icons.js"

# 已有 4 个底层导航图标保持原字节不变；其余全站图标从 iconfont.cn 实时检索并保存原始 show_svg
NEW_ICONS = [
    ("search", "搜索"),
    ("back", "返回"),
    ("arrow-right", "arrow-right-s-line"),
    ("message", "消息 客服"),
    ("collect", "收藏 爱心"),
    ("coupon", "优惠券"),
    ("fire", "火热 爆款"),
    ("flash", "闪电 秒杀"),
    ("shield", "正品 保障"),
    ("order-all", "全部订单"),
    ("order-pay", "待付款"),
    ("order-ship", "物流 货车 快递"),
    ("order-comment", "待评价"),
    ("order-refund", "退换售后"),
    ("setting", "设置"),
    ("address", "收货地址 定位"),
    ("admin", "工作台 应用 菜单"),
    ("info", "关于 提示"),
    ("phone", "手机"),
    ("lock", "密码锁"),
    ("close", "关闭"),
    ("delete", "删除 垃圾桶"),
    ("top", "返回顶部 向上"),
    ("vip", "会员 皇冠"),
]


def create_opener():
    cj = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
    opener.addheaders = [
        ("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"),
        ("Accept", "application/json, text/plain, */*"),
        ("Referer", "https://www.iconfont.cn/"),
        ("Origin", "https://www.iconfont.cn"),
    ]
    opener.open("https://www.iconfont.cn/", timeout=20).read()
    token = ""
    for cookie in cj:
        if cookie.name == "ctoken":
            token = cookie.value
            break
    if not token:
        raise RuntimeError("未能从 iconfont.cn 获取 ctoken Cookie")
    return opener, token


def search_icon(opener, token, query):
    # 逐词尝试，确保命中单色线性/简洁图标
    for q in [query, query.split()[0]]:
        data = urllib.parse.urlencode({
            "q": q,
            "sortType": "updated_at",
            "page": 1,
            "pageSize": 20,
            "fromCollection": -1,
            "fills": 0,
            "t": int(datetime.datetime.now().timestamp() * 1000),
            "ctoken": token,
        }).encode("utf-8")
        req = urllib.request.Request(
            "https://www.iconfont.cn/api/icon/search.json",
            data=data,
            headers={
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "x-csrf-token": token,
            },
            method="POST",
        )
        raw = opener.open(req, timeout=20).read().decode("utf-8")
        res = json.loads(raw)
        if res.get("code") != 200:
            raise RuntimeError(f"iconfont API error for {q}: {res}")
        icons = res.get("data", {}).get("icons") or []
        for icon in icons:
            svg = icon.get("show_svg") or ""
            fills = set(re.findall(r'fill="([^"]+)"', svg))
            if icon.get("id") == 722454:
                return q, icon
        for icon in icons:
            svg = icon.get("show_svg") or ""
            fills = set(re.findall(r'fill="([^"]+)"', svg))
            if "<svg" in svg and "<path" in svg and 'viewBox="0 0 1024 1024"' in svg and len(fills) <= 1 and len(svg) > 350:
                return q, icon
        for icon in icons:
            svg = icon.get("show_svg") or ""
            fills = set(re.findall(r'fill="([^"]+)"', svg))
            if "<svg" in svg and "<path" in svg and len(fills) <= 1:
                return q, icon
        for icon in icons:
            svg = icon.get("show_svg") or ""
            if "<svg" in svg and "<path" in svg:
                return q, icon
    raise RuntimeError(f"未在 iconfont.cn 找到匹配图标: {query}")


def strip_hardcoded_fills(svg_text):
    viewbox_m = re.search(r'viewBox="([^"]+)"', svg_text)
    viewbox = viewbox_m.group(1) if viewbox_m else "0 0 1024 1024"
    inner_m = re.search(r"<svg[^>]*>(.*)</svg>", svg_text, re.S)
    inner = inner_m.group(1) if inner_m else ""
    # 剥离硬编码 fill="#..." 以便在 symbol/use 下统一通过 currentColor 着色
    inner = re.sub(r'\sfill="(?!none\b)[^"]*"', "", inner)
    return viewbox, inner.strip()


def build_symbols_js(icon_names):
    symbols = []
    for name in icon_names:
        svg_path = ICONS_DIR / f"{name}.svg"
        if not svg_path.exists():
            continue
        viewbox, inner = strip_hardcoded_fills(svg_path.read_text(encoding="utf-8"))
        symbols.append(f'<symbol id="liang-icon-{name}" viewBox="{viewbox}">{inner}</symbol>')

    svg_payload = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">' + "".join(symbols) + "</svg>"
    js_content = (
        "/* lyc_0817 · 2026-12-03 14:40:00 · Gemini 4 Carbon · iconfont SVG 符号库 —— 由 tools/download_icons.py 自动从 img/icons/*.svg 提取构建，兼容 HTTP 与 file:// 协议。 */\n"
        "(function () {\n"
        "    var svgMarkup = " + json.dumps(svg_payload, ensure_ascii=False) + ";\n"
        "    function inject() {\n"
        "        if (document.getElementById('liangIconSprites')) return;\n"
        "        var box = document.createElement('div');\n"
        "        box.id = 'liangIconSprites';\n"
        "        box.style.display = 'none';\n"
        "        box.innerHTML = svgMarkup;\n"
        "        if (document.body) document.body.insertBefore(box, document.body.firstChild);\n"
        "    }\n"
        "    if (document.body) inject();\n"
        "    else document.addEventListener('DOMContentLoaded', inject);\n"
        "})();\n"
    )
    SYMBOLS_JS_PATH.write_text(js_content, encoding="utf-8")


def main():
    ICONS_DIR.mkdir(parents=True, exist_ok=True)
    existing = json.loads(SOURCES_PATH.read_text(encoding="utf-8")) if SOURCES_PATH.exists() else []
    by_file = {entry["file"]: entry for entry in existing}

    opener, token = create_opener()
    today = datetime.date.today().isoformat()

    for slug, query in NEW_ICONS:
        rel_file = f"img/icons/{slug}.svg"
        target_path = FRONTEND / rel_file
        used_query, icon = search_icon(opener, token, query)
        svg_text = icon["show_svg"]
        target_path.write_text(svg_text, encoding="utf-8")
        digest = hashlib.sha256(svg_text.encode("utf-8")).hexdigest()
        by_file[rel_file] = {
            "file": rel_file,
            "site": "https://www.iconfont.cn/",
            "sourcePage": "https://www.iconfont.cn/search/index?searchType=icon&q=" + urllib.parse.quote(used_query),
            "api": "https://www.iconfont.cn/api/icon/search.json",
            "searchQuery": used_query,
            "iconId": icon.get("id"),
            "name": icon.get("name"),
            "userId": icon.get("user_id"),
            "repositoryId": icon.get("repository_id"),
            "originalCreatedAt": icon.get("created_at"),
            "downloadDate": today,
            "downloadMethod": "Unmodified show_svg returned by public iconfont search API",
            "sha256": digest,
        }
        print(f"Downloaded {rel_file} (iconId={icon.get('id')}, name={icon.get('name')})")

    ordered_files = ["img/icons/home.svg", "img/icons/category.svg", "img/icons/cart.svg", "img/icons/profile.svg"] + [
        f"img/icons/{slug}.svg" for slug, _ in NEW_ICONS
    ]
    manifest = [by_file[f] for f in ordered_files if f in by_file]
    SOURCES_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    icon_names = ["home", "category", "cart", "profile"] + [slug for slug, _ in NEW_ICONS]
    build_symbols_js(icon_names)
    print(f"Built {SYMBOLS_JS_PATH.relative_to(ROOT)} with {len(icon_names)} symbols.")


if __name__ == "__main__":
    main()
