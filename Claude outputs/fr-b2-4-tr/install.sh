#!/bin/sh
# FR-B2-4: once the 14 French files are in the repo, puts the rest in place (FR.md rows, one card gloss, fr/index.json), then checks.
# It never commits. Usage, from the repo: sh "Claude outputs/fr-b2-4-tr/install.sh"
set -e
D="$(cd "$(dirname "$0")" && pwd)"; R="$(cd "$D/../.." && pwd)"; cd "$R"
python3 -B "$D/fr_md_edit.py" turkish/FR.md
python3 -B "$D/card.py" "$R"
node scripts/turkish/validate.mjs --lang fr --index | tail -2
node scripts/turkish/validate.mjs --lang fr --batch FR-B2-4
node scripts/turkish/test.mjs | tail -1
