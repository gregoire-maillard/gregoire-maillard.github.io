# FR-QA-2: write the changed files over the repo, in place, only if each is still the version this conversation started from.
import hashlib, sys, tarfile, os
repo, pkg = sys.argv[1], sys.argv[2]
sums = [l.split("  ", 2) for l in open(os.path.join(pkg, "sums.txt"), encoding="utf-8").read().splitlines()]
md5 = lambda b: hashlib.md5(b).hexdigest()
bad = [f for base, new, f in sums if md5(open(os.path.join(repo, f), "rb").read()) not in (base, new)]
if bad: sys.exit("changed since the snapshot, not written: " + ", ".join(bad))
tf = tarfile.open(os.path.join(pkg, "fr-qa-2-files.tgz"))
n = 0
for base, new, f in sums:
    data = tf.extractfile(f).read()
    assert md5(data) == new, f
    with open(os.path.join(repo, f), "r+b") as fh:   # overwrite in place: no unlink (deleting is off in this folder)
        fh.seek(0); fh.write(data); fh.truncate()
    n += 1
print(f"written {n} files")
