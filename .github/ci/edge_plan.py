"""Plan a push from its full Git range. Never apply SQL or remove remote functions."""
import posixpath
import re
import subprocess
import sys
import tomllib
from pathlib import Path

ROOT = "supabase/functions/"
CONFIG = "supabase/config.toml"
LOCAL = re.compile(r"""(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*)['"](\.\.?/[^'"]+)['"]""")


def git(*args):
    return subprocess.check_output(["git", *args]).decode("utf-8")


def affected(files, changed, old_config, new_config, requested=""):
    names = {p[len(ROOT):].split("/")[0] for p in files
             if re.fullmatch(ROOT + r"[A-Za-z0-9][A-Za-z0-9_-]*/index\.ts", p)}
    if requested:
        if requested not in names:
            raise ValueError("Specify one existing public function name")
        return [requested]

    result = set()
    for name in names:
        folder = ROOT + name + "/"
        if old_config.get(name) != new_config.get(name) or any(p.startswith(folder) for p in changed):
            result.add(name)
            continue
        # Follow literal relative imports, including re-exports and nested shared modules.
        pending = [folder + "index.ts"]
        seen = set()
        while pending:
            path = pending.pop()
            if path in seen:
                continue
            seen.add(path)
            if path in changed:
                result.add(name)
                break
            if path not in files or not path.endswith((".ts", ".js", ".mjs", ".tsx")):
                continue
            for spec in LOCAL.findall(files[path]):
                target = posixpath.normpath(posixpath.join(posixpath.dirname(path), spec))
                pending.append(target)
                if not posixpath.splitext(target)[1]:
                    pending.extend([target + ".ts", target + "/index.ts"])
    return sorted(result)


def plan(before, requested):
    changed, old, new = set(), {}, {}
    if not requested:
        if not re.fullmatch("[0-9a-f]{40}", before) or not before.strip("0"):
            raise ValueError("Missing push base. Use a targeted manual deployment.")
        changed = set(git("diff", "--no-renames", "--name-only", "-z", before, "HEAD",
                          "--", ROOT, CONFIG).split("\0")) - {""}
        if not changed:
            return []
        if CONFIG in changed:
            old = tomllib.loads(git("show", before + ":" + CONFIG)).get("functions", {})
            new = tomllib.loads(Path(CONFIG).read_text(encoding="utf8")).get("functions", {})
    files = {p: Path(p).read_text(encoding="utf8") if p.endswith((".ts", ".js", ".mjs", ".tsx")) else ""
             for p in git("ls-files", "-z", ROOT).split("\0") if p}
    return affected(files, changed, old, new, requested)


if __name__ == "__main__":
    print(" ".join(plan(*sys.argv[1:])))
