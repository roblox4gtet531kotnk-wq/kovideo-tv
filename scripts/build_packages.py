#!/usr/bin/env python3
"""Assemble KoVideo sources into Tizen and Orsay package folders/archives."""
from pathlib import Path
from shutil import copy2, copytree, rmtree
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "app"
RELEASE = ROOT / "release"


def copy_app(destination: Path) -> None:
    if destination.exists():
        rmtree(destination)
    copytree(APP, destination)
    copy2(ROOT / "LICENSE.txt", destination / "LICENSE.txt")
    copy2(ROOT / "app" / "assets" / "icon.png", destination / "icon.png")


def zip_folder(source: Path, output: Path) -> None:
    if output.exists():
        output.unlink()
    with ZipFile(str(output), "w", ZIP_DEFLATED) as archive:
        for path in sorted(source.rglob("*")):
            if path.is_file():
                archive.write(str(path), str(path.relative_to(source)))


def main() -> None:
    RELEASE.mkdir(exist_ok=True)

    tizen = RELEASE / "tizen-project"
    copy_app(tizen)
    copy2(ROOT / "platforms" / "tizen" / "config.xml", tizen / "config.xml")
    zip_folder(tizen, RELEASE / "KoVideo-tizen-UNSIGNED.wgt")

    orsay = RELEASE / "orsay-widget"
    copy_app(orsay)
    copy2(ROOT / "platforms" / "orsay" / "config.xml", orsay / "config.xml")
    copy2(ROOT / "platforms" / "orsay" / "widget.info", orsay / "widget.info")

    index_path = orsay / "index.html"
    index = index_path.read_text(encoding="utf-8")
    legacy = (
        '  <script type="text/javascript" language="javascript" '
        'src="$MANAGER_WIDGET/Common/API/Widget.js"></script>\n'
        '  <script type="text/javascript" language="javascript" '
        'src="$MANAGER_WIDGET/Common/API/TVKeyValue.js"></script>\n'
    )
    index = index.replace('  <script src="js/config.js"></script>', legacy + '  <script src="js/config.js"></script>')
    index_path.write_text(index, encoding="utf-8")
    zip_folder(orsay, RELEASE / "KoVideo-orsay.zip")

    copy2(ROOT / "publisher.html", RELEASE / "publisher.html")

    widget_list = """<?xml version=\"1.0\" encoding=\"UTF-8\"?>
<rsp stat=\"ok\"><list><widget id=\"KoVideo\">
<title>KoVideo</title><compression size=\"{size}\" type=\"zip\"/>
<description>KoVideo for Samsung Orsay</description>
<download>http://YOUR_COMPUTER_IP:8000/KoVideo-orsay.zip</download>
</widget></list></rsp>
""".format(size=(RELEASE / "KoVideo-orsay.zip").stat().st_size)
    (RELEASE / "widgetlist.xml").write_text(widget_list, encoding="utf-8")

    print("Created:")
    for name in ["tizen-project", "KoVideo-tizen-UNSIGNED.wgt", "orsay-widget", "KoVideo-orsay.zip", "publisher.html", "widgetlist.xml"]:
        print(" -", RELEASE / name)
    print("\nTizen .wgt must be signed with your Samsung certificate before installation.")


if __name__ == "__main__":
    main()
