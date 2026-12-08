#!/usr/bin/env bash
# Renders scenes sequentially (CPU Cycles). Usage: render_queue.sh scene_03_product_reveal [scene_02_...]
cd "$(dirname "$0")/.."
for s in "$@"; do
  echo "$(date +%T) START $s" >> /home/user/aiub_build/logs/queue.log
  /opt/bvenv/bin/python "scripts/$s.py" > "/home/user/aiub_build/logs/$s.log" 2>&1
  echo "$(date +%T) END $s rc=$?" >> /home/user/aiub_build/logs/queue.log
done
