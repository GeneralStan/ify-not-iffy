#!/bin/bash
# The small encodings of every opaque Playground clip, made from its near-lossless H.264 (name.mp4), one at a time:
#   name.av1.mp4, name.hevc.mp4, and for phones name-phone.{av1.mp4,hevc.mp4,mp4} at the width it shows at on a 3x screen.
# usage: encode.sh [name ...]   (run after motion/render.mjs replaces a clip; it overwrites)
cd "$(dirname "$0")/../../public/playground" || exit 1
tags="-pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -an -movflags +faststart"
av1() { ffmpeg -v error -y -i "$1" -vf "$2" -c:v libsvtav1 -preset 5 -crf "$4" -g 240 $tags "$3" 2>/dev/null; }
hevc() { ffmpeg -v error -y -i "$1" -vf "$2" -c:v libx265 -preset medium -crf "$4" -tag:v hvc1 -x265-params log-level=none:keyint=240 $tags "$3"; }
h264() { ffmpeg -v error -y -i "$1" -vf "$2" -c:v libx264 -preset slow -crf "$4" -tune animation -g 120 $tags "$3"; }
one() { # name, phone width (0: none, has its own), extra crf for the phone files
  local s="$1.mp4" w="$2" x="${3:-0}"
  av1 "$s" null "$1.av1.mp4" 32; hevc "$s" null "$1.hevc.mp4" 22
  if [ "$w" != 0 ]; then local f="scale=$w:-2:flags=lanczos"; h264 "$s" "$f" "$1-phone.mp4" $((20+x)); av1 "$s" "$f" "$1-phone.av1.mp4" $((32+x+x/2)); hevc "$s" "$f" "$1-phone.hevc.mp4" $((22+x))
  elif [ -f "$1-phone.mp4" ]; then av1 "$1-phone.mp4" null "$1-phone.av1.mp4" 32; hevc "$1-phone.mp4" null "$1-phone.hevc.mp4" 22; fi
  echo "$1: $(for k in .mp4 .av1.mp4 .hevc.mp4 -phone.mp4 -phone.av1.mp4 -phone.hevc.mp4; do printf '%s %sK  ' "$k" $(( $(stat -f %z "$1$k" 2>/dev/null || echo 0) / 1024 )); done)"
}
all="oma-1-open:360 oma-1-loop:360 oma-2-open:360 oma-2-loop:360 oma-3-loop:360 dropoff-pin:560:4 real-plan-open:0 real-plan-loop:0"
for c in expense invoice view360 cash; do all="$all sarge/$c-enter:884 sarge/$c-loop:884"; done
for e in $all; do IFS=: read -r n w x <<< "$e"; { [ $# = 0 ] || [[ " $* " == *" $n "* ]]; } && one "$n" "$w" "$x"; done
# A HEVC larger than its H.264 is no use: remove it.
for f in *.hevc.mp4 sarge/*.hevc.mp4; do h="${f%.hevc.mp4}.mp4"; [ "$(stat -f %z "$f")" -gt "$(stat -f %z "$h")" ] && rm "$f" && echo "removed $f"; done; true
