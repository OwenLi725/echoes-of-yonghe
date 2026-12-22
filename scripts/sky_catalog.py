"""Prepare the local star positions and visual colours for the jade terrace.

Obtain hygdata_v41.csv from Astronexus' HYG archive (see the data notes).
Only reads a local, hash-verified data file. Does not execute or ship it.
"""
from pathlib import Path
from io import StringIO
import argparse
import hashlib
import csv

TARGET = Path(__file__).resolve().parents[1] / "src/assets/sky/HYG.csv"
ORIGINAL = "ba2dec4eb0f6768914c7fc1051258100214ddf84"


def select(source):
    head = ("blob %d\x00" % len(source)).encode("ascii")
    if hashlib.sha1(head + source).hexdigest() != ORIGINAL:
        raise ValueError("Expected HYG v4.1 archive CSV, unmodified")
    output = ["hip,ra_deg,dec_deg,mag,bv"]
    for s in csv.DictReader(StringIO(source.decode("utf-8"))):
        if s["id"] == "0" or not s["mag"] or float(s["mag"]) > 6.2:
            continue
        ra = 15 * float(s["ra"])
        dec = float(s["dec"])
        mag = float(s["mag"])
        colour = f'{float(s["ci"]):.2f}' if s["ci"] else ""
        output.append(f'{s["hip"]},{ra:.3f},{dec:.3f},{mag:.2f},{colour}')
    if len(output) != 6318:
        raise ValueError("Unexpected chart size")
    return ("\n".join(output) + "\n").encode("ascii")


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("file", type=Path)
    args.add_argument("--check", action="store_true")
    options = args.parse_args()
    data = select(options.file.read_bytes())
    if options.check:
        if TARGET.read_bytes() != data:
            raise ValueError("Unexpected contents in the chart")
    else:
        TARGET.parent.mkdir(exist_ok=True)
        TARGET.write_bytes(data)
    print(TARGET.name, len(data.splitlines()) - 1, "stars", hashlib.sha256(data).hexdigest())
