set -euo pipefail
source ../pipeline/flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
python3 prepare.py "$d"
compile(){ gcc $flags -D_DEFAULT_SOURCE -I"$d" -I../prefix -I../pipeline "$@" stage.c -lgmp -o "$d/bench"; }
