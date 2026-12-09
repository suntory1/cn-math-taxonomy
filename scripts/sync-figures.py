#!/usr/bin/env python3
"""将公开题库引用的 WebP 插图保存到本地；构建和运行网站时无需访问原站。"""
import argparse
import hashlib
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
PATTERN = re.compile(r"^/assets/fig/[A-Za-z0-9_-]+\.webp$")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="https://cn-math-taxonomy.pages.dev")
    args = parser.parse_args()
    questions = json.loads((ROOT / "data/questions.json").read_text())
    paths = sorted({
        obj["figure"] for q in questions for obj in [q] + (q.get("choices") or [])
        if isinstance(obj, dict) and PATTERN.fullmatch(str(obj.get("figure", "")))
    })
    sources = {}
    for path in paths:
        target = ROOT / path.lstrip("/")
        url = args.base_url.rstrip("/") + path
        if target.exists():
            content = target.read_bytes()
        else:
            with urlopen(Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=30) as response:
                content = response.read()
        if content[:4] != b"RIFF" or content[8:12] != b"WEBP":
            raise ValueError(f"并非 WebP 图片：{url}")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(content)
        sources[path] = {"url": url, "sha256": hashlib.sha256(content).hexdigest()}
    manifest = ROOT / "assets/fig/SOURCES.json"
    manifest.parent.mkdir(parents=True, exist_ok=True)
    manifest.write_text(json.dumps(sources, indent=2, ensure_ascii=False) + "\n")
    print(f"已保存 {len(paths)} 张插图及来源校验清单。")


if __name__ == "__main__":
    main()
