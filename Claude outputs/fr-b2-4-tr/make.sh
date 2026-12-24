#!/bin/sh
# builds both units, prunes the accept lists, fixes the typography, validates; REPO = the repo
set -e
cd "$(dirname "$0")"
python3 -B build.py b2u07.py b2u08.py > /dev/null
node prune.mjs b2-u07-l01 b2-u07-l02 b2-u07-l03 b2-u07-l04 b2-u08-l01 b2-u08-l02 b2-u08-l03 b2-u08-l04 > /dev/null
cd "$REPO"
node scripts/turkish/validate.mjs --lang fr --fix > /dev/null
node scripts/turkish/validate.mjs --lang fr --batch FR-B2-4 | cut -c1-420
