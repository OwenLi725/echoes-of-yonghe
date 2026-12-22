"""Create a portable player ZIP from the tested site, standalone and game photos.

Run in the game directory with a fresh destination. Inputs are allowlisted.
No profile data, developer tooling, game source, or service settings are packed.
"""
from hashlib import sha256
from pathlib import Path
from shutil import copy2
from zipfile import ZipFile, ZIP_DEFLATED
import argparse
import json
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
TITLE = '雍和拾音'
PHOTO = '實機畫面'


def assemble(dest: Path, photos: Path) -> None:
    package = dest / TITLE
    version = json.loads((ROOT / "package.json").read_text())["version"]
    if not re.fullmatch(r'\d+\.\d+\.\d+', version):
        sys.exit('Use a numeric player release')
    archive = dest / f'{TITLE}・全景漫遊遊戲包_v{version}.zip'
    if archive.exists() or package.exists():
        sys.exit('Select a fresh output directory to preserve existing packages.')
    sources = {
        '遊園手冊.html': ROOT / 'distribution' / '遊園手冊.html',
        '雍和拾音.html': ROOT / 'standalone' / '雍和拾音.html',
        '開啟雍和拾音.command': ROOT / '開啟雍和拾音.command',
        '同網同遊.command': ROOT / '同網同遊.command',
        'THIRD_PARTY.txt': ROOT / 'THIRD_PARTY.txt',
        'dist/index.html': ROOT / 'dist/index.html',
        'dist/arrival.jpg': ROOT / 'dist/arrival.jpg',
    }
    for asset in (ROOT / 'dist/assets').iterdir():
        if re.fullmatch(r'[\w-]+\.(css|js)', asset.name):
            sources['dist/assets/' + asset.name] = asset
    shots = sorted(f for f in photos.glob('*.jpg') if re.fullmatch(r'\d\d [\u3400-\u9fff]+\.jpg', f.name))
    # Keep one numbered photograph per guide plate. An older folder or
    # a duplicate retake must fail before creating either output.
    manual = sources['遊園手冊.html']
    if not manual.is_file() or manual.is_symlink():
        sys.exit('Missing or unsupported guide')
    guide = manual.read_text(encoding='utf-8')
    plates = sorted(set(re.findall(r'(?:href|src)="實機畫面/([^"]+\.jpg)"', guide)))
    expected = [f'{i:02}' for i in range(1, len(plates) + 1)]
    if not plates or [name[:2] for name in plates] != expected:
        sys.exit('The guide must link a continuous sequence of photographs from 01.')
    if [f.name for f in shots] != plates:
        missing = sorted(set(plates) - {f.name for f in shots})
        extra = sorted({f.name for f in shots} - set(plates))
        sys.exit(f'Provide the {len(plates)} game captures listed in the guide. Missing {missing}. Unexpected {extra}.')
    for image in shots:
        sources[PHOTO + '/' + image.name] = image
    for path in sources.values():
        if not path.is_file() or path.is_symlink():
            sys.exit('Missing or unsupported input: ' + path.name)
    ids = re.findall(r' id="([^"]+)"', guide)
    if len(set(ids)) != len(ids):
        sys.exit('Duplicate guide destination')
    for rel in re.findall(r'(?:href|src)="([^"]+)"', guide):
        if rel.startswith('#') and rel[1:] not in ids:
            sys.exit('Unknown section: ' + rel)
        if not rel.startswith('#') and rel.split('?')[0] not in sources:
            sys.exit('Unresolved guide link: ' + rel)
    for rel, path in sources.items():
        target = package / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        copy2(path, target)
        if rel.endswith('.command'):
            target.chmod(0o755)
    with ZipFile(archive, 'x', compression=ZIP_DEFLATED, compresslevel=9) as delivery:
        for rel in sorted(sources):
            delivery.write(package / rel, TITLE + '/' + rel)
    with ZipFile(archive, 'r') as delivery:
        if delivery.testzip() or len(delivery.infolist()) != len(sources):
            sys.exit('Archive CRC or member count mismatch')
        for rel, path in sources.items():
            info = delivery.getinfo(TITLE + '/' + rel)
            if delivery.read(info) != path.read_bytes():
                sys.exit('Member byte mismatch: ' + rel)
            if rel.endswith('.command') and not ((info.external_attr >> 16) & 0o111):
                sys.exit('Missing execute mode: ' + rel)
    print('Files:', len(sources))
    for path in (package / '雍和拾音.html', package / 'dist/index.html', archive):
        print(path.name, path.stat().st_size, sha256(path.read_bytes()).hexdigest())


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    parser.add_argument('--photos', type=Path, default=ROOT / 'screenshots' / PHOTO)
    args = parser.parse_args()
    assemble(args.output, args.photos)
