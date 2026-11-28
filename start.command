#!/usr/bin/env bash
# macOS: double-click this file in Finder to start The Last Night.
cd "$(dirname "$0")" || exit 1
./start.sh
status=$?
echo
read -r -p "Press Return to close this window." _
exit $status
