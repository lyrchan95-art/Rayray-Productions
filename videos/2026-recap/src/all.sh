cd /tmp/claude-0/s/887863906040/scratchpad/work
node bin/overlay.js ${1:-en1,en2,yue} ${2:-p,l} > ov.log 2>&1
for v in $(echo ${1:-en1,en2,yue}|tr , ' '); do for o in $(echo ${2:-p,l}|tr , ' '); do echo "$v $o"; done; done | xargs -P4 -L1 python3 bin/compose.py > comp.log 2>&1
echo ALLDONE >> comp.log
