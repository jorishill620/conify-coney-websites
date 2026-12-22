#!/usr/bin/env python3
"""
Publishes a GitHub Release for every site whose source changed, with the plugin .zip
attached. Run by .github/workflows/sites.yml after a merge to main, once the builds and
tests have passed. WordPress then sees the release as an update (see
_shared/wordpress/site-tools.php).

    python3 _shared/ci/release.py --before <sha> --after <sha> [--dry-run] [--all]

Each site has its own version range, so one repository can carry all three:
    Conify 1.3.*   Coney live 1.0.*   Coney rebrand draft 1.1.*
"""
import argparse, json, os, re, shutil, subprocess, sys, tempfile, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

SITES = [
    {"key": "conify", "name": "Conify", "slug": "conify-site", "channel": "1.3.",
     "paths": ["C Full Website/Website Code/", "_shared/wordpress/"],
     "zip": "C Full Website/WordPress/conify-site.zip",
     "where": "stage2.conify.nl, then www.conify.nl"},
    {"key": "coney", "name": "Coney Solutions (live)", "slug": "coney-site", "channel": "1.0.",
     "paths": ["CS Full Website/Website Code/", "_shared/wordpress/"],
     "zip": "CS Full Website/WordPress/coney-site.zip",
     "where": "www.coneysolutions.nl"},
    {"key": "coney-rebrand", "name": "Coney Solutions (rebrand draft)", "slug": "coney-site", "channel": "1.1.",
     "paths": ["CS Full Website/Website Code (rebrand draft)/", "_shared/wordpress/"],
     "zip": "CS Full Website/WordPress (rebrand draft)/coney-site.zip",
     "where": "stage1.coneysolutions.nl"},
]


def sh(*cmd, check=True):
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
    if check and r.returncode != 0:
        raise SystemExit("command failed: %s\n%s%s" % (" ".join(cmd), r.stdout, r.stderr))
    return r.stdout


def changed_files(before, after):
    if not before or set(before) == {"0"}:
        return None                       # first push or unknown: treat everything as changed
    r = subprocess.run(["git", "diff", "--name-only", before, after], cwd=ROOT, capture_output=True, text=True)
    return None if r.returncode != 0 else r.stdout.splitlines()


def plugin_version(zpath, slug):
    with zipfile.ZipFile(zpath) as z:
        head = z.read("%s/%s.php" % (slug, slug)).decode("utf-8", "replace")
    m = re.search(r"^\s*\*\s*Version:\s*(\S+)", head, re.M)
    if not m:
        raise SystemExit("no Version header in %s" % zpath)
    return m.group(1)


def templates(zpath, slug):
    with zipfile.ZipFile(zpath) as z:
        return sorted(n.split("/", 2)[2] for n in z.namelist()
                      if n.startswith(slug + "/templates/") and n.endswith(".php") and not n.endswith("index.php"))


def previous_release(site):
    """Newest earlier release in this site's range: (tag, version) or (None, None)."""
    out = sh("gh", "release", "list", "--limit", "100", "--json", "tagName,isPrerelease,isDraft", check=False)
    try:
        rel = json.loads(out or "[]")
    except ValueError:
        return None, None
    tags = [r["tagName"] for r in rel if not r["isDraft"] and not r["isPrerelease"]
            and r["tagName"].lstrip("v").startswith(site["channel"])]
    if not tags:
        return None, None
    tag = max(tags, key=lambda t: [int(p) for p in t.lstrip("v").split(".")])
    return tag, tag.lstrip("v")


def notes_for(site, version, prev_tag, after, page_note):
    lines = ["**%s**, version `%s`." % (site["name"], version), "",
             "Goes to: %s." % site["where"], ""]
    if page_note:
        lines += ["> **Pages were added or removed.** After updating, open the plugin's setup screen and press "
                  "**Verbind alle pagina's opnieuw**.", "", page_note, ""]
    rng = "%s..%s" % (prev_tag, after) if prev_tag else after
    log = sh("git", "log", "--no-merges", "--max-count=30", "--format=- %s (%h)", rng, "--", *site["paths"], check=False).strip()
    if prev_tag and not log:
        log = "- No source changes since %s." % prev_tag
    lines += ["### Changes" + (" since %s" % prev_tag if prev_tag else ""), "", log or "- First release from GitHub."]
    lines += ["", "Install: WordPress → Plugins → *Controleer op updates* → **Nu bijwerken** "
              "(staging updates itself). Roll back: reinstall the previous release's .zip."]
    return "\n".join(lines)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--before", default="")
    ap.add_argument("--after", default="HEAD")
    ap.add_argument("--all", action="store_true", help="release every site, changed or not")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()

    files = None if a.all else changed_files(a.before, a.after)
    released = 0
    for site in SITES:
        if files is not None and not any(f.startswith(p) for f in files for p in site["paths"]):
            print("%-15s unchanged, no release" % site["key"])
            continue
        zpath = os.path.join(ROOT, site["zip"])
        version = plugin_version(zpath, site["slug"])
        if not version.startswith(site["channel"]):
            raise SystemExit("%s built version %s outside its range %s*" % (site["key"], version, site["channel"]))
        tag = "v" + version
        prev_tag, _ = (None, None) if a.dry_run and not shutil.which("gh") else previous_release(site)

        page_note = ""
        if prev_tag and not a.dry_run:
            tmp = tempfile.mkdtemp()
            r = subprocess.run(["gh", "release", "download", prev_tag, "--pattern", site["slug"] + ".zip", "--dir", tmp],
                               cwd=ROOT, capture_output=True, text=True)
            old = os.path.join(tmp, site["slug"] + ".zip")
            if r.returncode == 0 and os.path.exists(old):
                before_t, after_t = set(templates(old, site["slug"])), set(templates(zpath, site["slug"]))
                added, removed = sorted(after_t - before_t), sorted(before_t - after_t)
                if added or removed:
                    page_note = "\n".join(["- added: `%s`" % t for t in added] + ["- removed: `%s`" % t for t in removed])
            shutil.rmtree(tmp, ignore_errors=True)

        notes = notes_for(site, version, prev_tag, a.after, page_note)
        title = "%s %s" % (site["name"], version)
        print("%-15s release %s" % (site["key"], tag))
        if a.dry_run:
            print("\n".join("    " + l for l in notes.splitlines()))
            continue
        if subprocess.run(["gh", "release", "view", tag], cwd=ROOT, capture_output=True).returncode == 0:
            print("    %s already exists, skipped" % tag)
            continue
        with tempfile.NamedTemporaryFile("w", suffix=".md", delete=False) as nf:
            nf.write(notes)
        sh("gh", "release", "create", tag, zpath, "--title", title, "--notes-file", nf.name, "--target", a.after)
        released += 1
    print("%d release(s) published" % released)


if __name__ == "__main__":
    main()
