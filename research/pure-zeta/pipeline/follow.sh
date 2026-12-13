#!/bin/bash
set -eu
bash compare.sh -DPARK -DTILE=4096 >large.log
bash compare.sh -DSEED=0xf3124365bae79ULL >repeat.log
python3 summary.py pilot.log park.log large.log repeat.log >summary.txt
