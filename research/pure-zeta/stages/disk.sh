source build.sh
compile -DSERVER
node disk.mjs "$d" "${1:-32}" "${2:-cross}"
