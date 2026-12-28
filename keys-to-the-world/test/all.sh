#!/bin/sh
# every hotel in parallel: test/all.sh [skill] [runs]
cd "$(dirname "$0")"; t=$(mktemp -d)
for h in alpine budapest kyoto riviera marrakech newyork venice desert paris sky; do node play.js $h ${1:-.7} ${2:-2} > $t/$h & done; wait
for h in alpine budapest kyoto riviera marrakech newyork venice desert paris sky; do cat $t/$h; done
