#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
themes=/usr/share/plymouth/themes
state=/var/lib/uios-boot
[[ $EUID = 0 ]] || exit 1
if [[ ${1:-} == --restore ]]; then
 [[ -s $state/previous ]] || { echo "No previous theme saved"; exit 1; }
 plymouth-set-default-theme "$(cat "$state/previous")"
 mkinitcpio -P
 exit
fi
if ! command -v mkinitcpio >/dev/null || [[ ! -d $themes/spinner ]] || ! grep -qw splash /proc/cmdline || ! mkinitcpio -L | grep -w plymouth >/dev/null; then
 echo "Boot theme skipped. Requires splash, mkinitcpio and the Plymouth spinner theme."
 exit 0
fi
next=/dev/null
if [[ -d /etc/mkinitcpio.conf.d ]];then next=/etc/mkinitcpio.conf.d;fi
if ! grep -rhE '^[[:space:]]*HOOKS\+?=.*plymouth' /etc/mkinitcpio.conf "$next" 2>/dev/null | grep . >/dev/null; then
 echo "No active Plymouth hook detected. Leaving boot unchanged."
 exit 0
fi
previous=$(plymouth-set-default-theme)
[[ $previous =~ ^[A-Za-z0-9._-]+$ && -f $themes/$previous/$previous.plymouth ]] || exit 1
install -d -m700 "$state"
if [[ $previous != uios ]];then printf '%s\n' "$previous" > "$state/previous";fi
if [[ -d $themes/uios && ! -f $themes/uios/.managed ]];then echo "Unmanaged UIOS theme exists";exit 1;fi
install -d "$themes/uios"
touch "$themes/uios/.managed"
# Preserve the distribution's prompt, progress and keyboard assets.
for image in "$themes"/spinner/*.png; do
 case ${image##*/} in throbber-*|watermark.png) continue;; esac
 install -m644 "$image" "$themes/uios/"
done
install -m644 uios/* "$themes/uios/"
if plymouth-set-default-theme uios && mkinitcpio -P;then echo 'UIOS boot theme installed.'
else
 echo 'Theme activation failed. Attempting to restore prior theme.'
 plymouth-set-default-theme "$previous"
 mkinitcpio -P || echo 'Rebuild failed. Repair initramfs before rebooting.'
 exit 1
fi
