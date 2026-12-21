#!/usr/bin/env bash
# Shared managed files. Run from the extracted UIDE directory.
set -euo pipefail
base=/usr/local/lib/uide
entries=/usr/share/wayland-sessions
bin=/usr/local/bin
cursor=/usr/share/icons/UIDE-Prism
app=/usr/share/applications/org.uios.Orbit.desktop
icon=/usr/share/icons/hicolor/scalable/apps/org.uios.Orbit.svg
pulseApp=/usr/share/applications/org.uios.Pulse.desktop
pulseIcon=/usr/share/icons/hicolor/scalable/apps/org.uios.Pulse.svg
old=$entries/uide-labwc.desktop
targets=("$base" "$pulseApp" "$pulseIcon" "$bin/uide-player" "$entries/uide.desktop" "$entries/uide-sway.desktop" "$bin/uide-session" "$bin/uide-browser" "$app" "$icon" "$cursor" "$bin/uide-login")
if [[ -f $old ]] && grep -Fxq "Exec=$base/session/lab/start" "$old"; then targets+=("$old");fi
for path in "${targets[@]}";do
  if [[ -L $path ]];then echo "Refusing symbolic link at $path";exit 1;fi
  if [[ -e $path ]];then
    case "$path" in
      "$base"|"$entries/uide.desktop"|"$bin/uide-session"|"$bin/uide-login"|"$old") [[ -f $base/.uide-installed ]] && continue ;;
      *) [[ -f $base/.orbit-installed ]] && continue ;;
    esac
    echo "Unmanaged destination $path";exit 1
  fi
done
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
/usr/bin/python3 tools/auto_cursor.py "$tmp/UIDE-Prism"
test -s "$tmp/UIDE-Prism/cursors/left_ptr"
backup=$(sudo mktemp -d /var/backups-uide-XXXXXXXX)
echo "Backup: $backup"
for path in "${targets[@]}";do
  if [[ -e $path ]];then sudo cp -a --parents -- "$path" "$backup/";fi
done
# Prepare the new directory on the same filesystem before switching launchers.
sudo install -d /usr/local/lib "$bin" "$entries" /usr/share/applications /usr/share/icons/hicolor/scalable/apps
stage=$(sudo mktemp -d /usr/local/lib/.uide-stage-XXXXXXXX)
new=$stage/uide
changed=0
rollback(){
 local rc=${1:-$?}
 trap - ERR INT TERM
 set +e
 if (( changed ));then
   echo "Restoring UIOS from $backup" >&2
   for path in "${targets[@]}";do
     if [[ $path == "$base" ]];then continue;fi
     if sudo test -e "$backup$path";then
       sudo cp -aT -- "$backup$path" "$path"
     elif [[ $path != "$base" && $path != "$cursor" ]];then
       sudo rm -f -- "$path"
     fi
   done
   if sudo test -d "$stage/previous";then
     sudo mv -T "$base" "$stage/incomplete" 2>/dev/null || true
     sudo mv -T "$stage/previous" "$base"
   elif ! sudo test -e "$backup$base" && sudo test -f "$base/.orbit-installed";then
     sudo mv -T "$base" "$stage/incomplete"
   fi
   if ! sudo test -e "$backup$cursor" && sudo test -f "$cursor/index.theme";then
     sudo mv -T "$cursor" "$stage/incomplete-theme"
   fi
 fi
 echo "Installation interrupted. Staging directory: $stage" >&2
 exit "$rc"
}
trap rollback ERR
trap 'rollback 130' INT TERM
if [[ -d $base ]];then sudo cp -a "$base" "$new";fi
sudo install -d "$new"/{web/icons,web/vendor,session/lab,browser,player,theme,login}
sudo install -m644 web/{flow.js,updates.js,studio.js,Aurora.jpg,Ember.jpg,index.html,windows.js,uios.js,built.json,symbols.js,extras.js,shell.js,uide-style.css,Flow.jpg} "$new/web/"
sudo install -m644 web/vendor/* "$new/web/vendor/"
sudo install -m644 web/icons/*.svg "$new/web/icons/"
sudo install -m644 theme/gtk.css "$new/theme/"
sudo install -m644 session/{config,host.py,notifications.py,services.py,screen.py,desktop.py,cloud.py,updates.py} "$new/session/"
sudo install -m755 session/{start,start-sway,send,supervise,lock} "$new/session/"
sudo install -m755 session/lab/{start,watch,autostart} "$new/session/lab/"
sudo install -m644 session/lab/{bridge.py,layout.py,rc.xml} "$new/session/lab/"
sudo install -m644 player/{pulse.lua,choose.py} "$new/player/"
sudo install -m755 player/start "$new/player/"
sudo install -m644 browser/{orbit.py,orbit_data.py,orbit.css} "$new/browser/"
sudo install -m644 login/{index.html,login.css,login.js,greeter.py,config,greetd.toml,Flow.jpg,logo.svg} "$new/login/"
sudo install -m755 login/launch "$new/login/"
sudo touch "$new/.uide-installed" "$new/.orbit-installed"
changed=1
sudo install -d "$cursor/cursors"
sudo install -m644 "$tmp/UIDE-Prism/index.theme" "$cursor/"
if [[ -f $tmp/UIDE-Prism/CREDITS.txt ]];then sudo install -m644 "$tmp/UIDE-Prism/CREDITS.txt" "$cursor/";fi
for src in "$tmp/UIDE-Prism/cursors/"*; do
  if [[ -L $src ]];then sudo ln -sfn "$(readlink "$src")" "$cursor/cursors/${src##*/}"
  else sudo install -m644 "$src" "$cursor/cursors/";fi
done
if [[ -d $base ]];then sudo mv -T "$base" "$stage/previous";fi
sudo mv -T "$new" "$base"
sudo install -m755 player/start "$bin/uide-player"
sudo install -m644 player/org.uios.Pulse.desktop "$pulseApp"
sudo install -m644 'web/icons/Media Player.svg' "$pulseIcon"
sudo install -m755 browser/start "$bin/uide-browser"
sudo install -m644 browser/org.uios.Orbit.desktop "$app"
sudo install -m644 web/icons/Browser.svg "$icon"
sudo install -m755 login/switch "$bin/uide-login"
sudo install -m755 session/start "$bin/uide-session"
sudo install -m644 session/uide.desktop "$entries/uide.desktop"
sudo install -m644 session/uide-sway.desktop "$entries/uide-sway.desktop"
if [[ -f $old ]] && grep -Fxq "Exec=$base/session/lab/start" "$old";then sudo rm -f "$old";fi
trap - ERR INT TERM
sudo rm -rf -- "$stage"
if command -v update-desktop-database >/dev/null;then sudo update-desktop-database /usr/share/applications || true;fi
echo 'UIOS · UIDE 4 RC5 Orbit installed. Save work, log out completely and log back in.'
echo 'UIOS · UIDE 4 starts Labwc. Super+B opens Orbit. UIOS · UIDE 4 (Sway) is the fallback.'
