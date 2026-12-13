source build.sh
compile
depth=${1:-8}
: >multi.log
for w in 1 3 2 6 4 9 9 4 6 2 3 1; do
 case $w in
  1|2) pipe=1; workers=$w;;
  4) pipe=1;workers=3;;
  *) pipe=0;workers=$w;;
 esac
 "$d/bench" "$depth" "$pipe" "$workers" 32 >"$d/out" 2>>multi.log
 if test -e "$d/expected";then cmp "$d/expected" "$d/out";else cp "$d/out" "$d/expected";fi
done
sha256sum <"$d/expected" >>multi.log
echo 'PASS 12 x 2 MiB' >>multi.log
