"""Helper script to generate harmless demonstration .apk files in datasets/."""

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from app.services.investigation_service import create_demo_apk_bytes


def main() -> None:
    out_dir = os.path.dirname(__file__)
    for variant in ("banking", "clean"):
        name, raw = create_demo_apk_bytes(variant)
        path = os.path.join(out_dir, name)
        with open(path, "wb") as f:
            f.write(raw)
        print(f"Generated {path} ({len(raw)} bytes)")


if __name__ == "__main__":
    main()
