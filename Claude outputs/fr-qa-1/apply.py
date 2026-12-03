# Writes the files of fr-qa-1-files.tgz over their copies in the repo, in place (no file is deleted or renamed),
# after checking that every copy is still the one the changes were made from.
import tarfile, hashlib, sys, os
root, tgz, base = sys.argv[1], sys.argv[2], sys.argv[3]
want = dict(line.split(" ", 1)[::-1] for line in open(base).read().split("\n") if line)
want = {k.strip(): v for k, v in want.items()}
bad = [f for f, h in want.items() if hashlib.sha256(open(os.path.join(root, f), "rb").read()).hexdigest()[:16] != h]
if bad: print("changed since the copy:", bad); sys.exit(1)
with tarfile.open(tgz) as t:
    n = 0
    for m in t.getmembers():
        if not m.isfile(): continue
        assert m.name in want, m.name
        data = t.extractfile(m).read()
        with open(os.path.join(root, m.name), "wb") as out: out.write(data)
        n += 1
print("written", n)
