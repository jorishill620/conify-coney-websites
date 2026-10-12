import re, pathlib

def site_classes():
    css = re.sub(r"/\*.*?\*/", "", pathlib.Path("css/conify.css").read_text(), flags=re.S)
    out = set()
    for sel in re.findall(r"([^{}]+)\{", css):
        for part in sel.split(","):
            m = re.fullmatch(r"\.([a-zA-Z][\w-]*)(:[\w-]+(\([^)]*\))?)?", part.strip())
            if m:
                out.add(m.group(1))
    return out

def split_urls(css):
    """Yield (is_url, chunk) so renames never touch a data: URI."""
    i, out = 0, []
    for m in re.finditer(r"url\([^)]*\)", css):
        out.append((False, css[i:m.start()])); out.append((True, m.group(0))); i = m.end()
    out.append((False, css[i:]))
    return out

def derename(css, body, prefix, skip):
    """Rename every class the site already owns, so its rules cannot reach in."""
    used = set()
    for attr in re.findall(r'class="([^"]+)"', body):
        used.update(attr.split())
    hits = sorted((used & site_classes()) - skip, key=len, reverse=True)
    for cls in hits:
        new = prefix + cls
        css = "".join(c if isurl else re.sub(r"\." + re.escape(cls) + r"(?![\w-])", "." + new, c)
                      for isurl, c in split_urls(css))
        def swap(m):
            toks = [new if t == cls else t for t in m.group(1).split()]
            return 'class="%s"' % " ".join(toks)
        body = re.sub(r'class="([^"]+)"', swap, body)
    return css, body, hits
