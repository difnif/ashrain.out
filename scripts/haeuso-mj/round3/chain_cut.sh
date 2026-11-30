#!/bin/bash
# 3차 사람 자르기가 끝나면 2차 엑스트라 자르기
while pgrep -f "mj_cut.py isnet-anime /tmp/mj3P/cut" > /dev/null; do sleep 20; done
cd /tmp && MJ_WORK=/tmp/mj3P2 python3 -I /home/claude/ashrain.out/scripts/haeuso-mj/mj_cut.py isnet-anime /tmp/mj3P2/cut all > /tmp/mj3P2/cut.log 2>&1
