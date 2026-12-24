# FR-B2-4: the glossary rows (16.1, 16.3), the b2-u07 interlude's title (17.1) and the log row (20) of turkish/FR.md.
# Adds them at the end of each table, whatever rows other batches have added since; does nothing twice. Usage: python3 fr_md_edit.py turkish/FR.md
import os, sys
here = os.path.dirname(os.path.abspath(__file__)); p = sys.argv[1]
s = open(p, encoding="utf-8").read(); r = lambda n: open(os.path.join(here, n), encoding="utf-8").read().strip("\n")
def end_of_table(s, rows, before):
    if rows.split("\n")[0] in s: return s
    i = s.index(before); head = s[:i].rstrip("\n")
    assert head.split("\n")[-1].startswith("| "), before
    return head + "\n" + rows + "\n\n" + s[i:]
s = end_of_table(s, r("rows-16-1.md"), "### 16.2 Interface terms")
s = end_of_table(s, r("rows-16-3.md"), "## 17. French registry and batches")
s = s.replace("| b2-u07 | Les voix combinées | Les carreaux d’İznik |", "| b2-u07 | Les voix combinées | Les carreaux d’Iznik |")
assert "| b2-u07 | Les voix combinées | Les carreaux d’Iznik |" in s
if "| FR-B2-4 | **b2-u07" not in s: s = s.rstrip("\n") + "\n" + r("log-row.md") + "\n"
open(p, "w", encoding="utf-8").write(s); print("FR.md: rows, title and log row in place")
