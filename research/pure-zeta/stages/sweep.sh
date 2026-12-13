source build.sh
compile -DPROFILE
"$d/bench" >profile.log
compile
"$d/bench" >sweep.log
