"""按交付清单从仓库原文件重建 ZIP，默认仅处理当前版本。"""
import argparse
import hashlib
import json
from pathlib import Path
from tempfile import mkdtemp
from zipfile import ZipFile, ZIP_STORED

root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--all", action="store_true", help="包含历史版本")
parser.add_argument("--check", action="store_true", help="只校验，不写入")
args = parser.parse_args()
packages = json.loads((root / "交付包清单.json").read_text(encoding="utf-8"))
if not args.check:
    out = Path(mkdtemp(prefix="还原交付包-", dir=root))
    print(out)


def checked_items(rows):
    for row in rows:
        name, source, digest = row.split("|")
        path = (root / source).resolve()
        if root not in path.parents or Path(name).is_absolute() or ".." in Path(name).parts:
            raise ValueError(row)
        data = path.read_bytes()
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f"文件与交付记录不符 {source}")
        yield name, data


for filename, rows in packages.items():
    if not args.all and not filename.startswith("V5.4-"):
        continue
    if Path(filename).name != filename:
        raise ValueError(filename)
    if args.check:
        for _ in checked_items(rows):
            pass
    else:
        with ZipFile(out / filename, "x", compression=ZIP_STORED) as archive:
            for entry, content in checked_items(rows):
                archive.writestr(entry, content)
    print(filename, len(rows))
