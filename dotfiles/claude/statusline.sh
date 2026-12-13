#!/usr/bin/env bash
# Shows Claude.ai 5-hour and weekly usage. rate_limits appears after the first API reply.
jq -r '
  def left: (. - now) as $s | if $s <= 0 then "now"
    elif $s < 3600 then "\($s / 60 | floor)m"
    elif $s < 86400 then "\($s / 3600 | floor)h\($s % 3600 / 60 | floor)m"
    else "\($s / 86400 | floor)d\($s % 86400 / 3600 | floor)h" end;
  def win($name): if . then "\($name) \(.used_percentage | round)% (\(.resets_at | left))" else empty end;
  [(.rate_limits.five_hour | win("5h")), (.rate_limits.seven_day | win("week"))] | join(" · ")
'
