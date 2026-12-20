#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
target="${XDG_DATA_HOME:-$HOME/.local/share}/icons/UIDE"
if [ -e "$target" ];then echo "$target already exists. Move it before installing.";exit 1;fi
mkdir -p "$target"
cp -R index.theme scalable LICENSE "$target/"
echo "Select UIDE in your desktop's icon theme settings."
