#!/bin/bash
set -eu
source flags.sh
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
for args in "" "-DPARK" "-DPARK -DINJECT=1" "-DPARK -DINJECT=-2" "-DINJECT=1" "-DINJECT=-2";do
 echo "CHECK${args:+ $args}"
 gcc $flags $args check.c -lgmp -o "$d/test"
 timeout 60 "$d/test"
done
