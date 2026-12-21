# UIOS · UIDE 4.0 RC5

UIDE 4 ist die Desktop-Sitzung für UIOS auf Arch Linux. Das Paket basiert auf UIDE WebDE 0.3.3. Es enthält keine bootfähige Distribution. Labwc verwaltet in der Standardsitzung die nativen Fenster. WebKitGTK rendert die Oberfläche und die integrierten Apps. Die Oberfläche bleibt vorerst englisch.

## RC5 mit 3D-Hintergründen ausprobieren

Das Release-Archiv enthält den Ordner `UIOS`. Dort zuerst `bash install-uide.sh --check` ausführen. Die separate Datei `preview.html` läuft direkt im Browser. Einstellungen der Vorschau werden getrennt von der echten Sitzung gespeichert.

Unter **Settings → Personalization** ein Bild und einen Icon-Stil wählen. **Profiles** speichert die Kombination. **Placement** gilt für neu geöffnete UIDE-Fenster. Bei einem zu schmalen Fenster die Position auf **Default** setzen und die App neu öffnen. Mit **Settings → Profiles → Restore** werden die Darstellung und Fensteroptionen zurückgesetzt. Gespeicherte Positionen lassen sich unter **Placement → Reset launch positions** löschen.

## Flow mit Ortszeit und Wetter

Flow ist standardmäßig dynamisch. **Set location → Use location** fragt einmal nach dem Standort. Ist der Standortdienst nicht verfügbar oder die Berechtigung verweigert, den Ortsnamen eingeben und einen Treffer auswählen. Alternativ **Use clock only** wählen. Dann verwendet Flow die Gerätezeit mit 06:30 und 18:30 als festen Richtwerten. Unter **Settings → Personalization** lässt sich die Wetterabfrage pausieren oder das ursprüngliche, statische Flow wählen.

Die Stadtsuche übermittelt den Suchbegriff an die Ortssuche von Open-Meteo. Die Vorhersage verwendet auf zwei Dezimalstellen gerundete Koordinaten. Flow speichert Ort und Wetter lokal. Der Standort wird beim Reisen nicht laufend neu ermittelt. **Use location** erneut anklicken, um den Ort zu ändern. Während Dynamic Flow mit Wetter aktiv ist, aktualisiert UIDE die Vorhersage alle 30 Minuten. Nach Fehlern versucht es das nach fünf Minuten erneut. Wetterdaten ab drei Stunden Alter blendet es aus. **Settings → Privacy → Weather location → Forget** löscht die gespeicherten Wetterdaten.

## Updates über GitHub

Unter **Settings → Updates** manuell auf neue Builds prüfen. UIOS lädt `updates.json` und das zum ausgewählten Build gehörende Paket von `raw.githubusercontent.com/enti-i/uios/main/`. Nach deiner Bestätigung prüft der Updater Größe, SHA-256 und Archivstruktur. Er startet das mitgelieferte `update-desktop.sh` als normaler Benutzer in einem eigenen Terminal. Dort die Paket- und Passwortabfragen prüfen. Das Paket und die Prüfsumme stammen aus demselben Repository. Es gibt keine separate Signatur. Nach erfolgreicher Installation einmal abmelden und wieder anmelden.

In der HTML-Vorschau lädt **Latest preview** die aktuelle HTML-Datei und prüft vor dem Speichern Größe und SHA-256. Die neue Datei im Browser öffnen. Lokale Einstellungen können je nach Browser und Dateipfad getrennt sein. Linux wird dabei nicht verändert.

## Verwaltete UIDE-4-Installation aktualisieren

Im entpackten Ordner als normaler Benutzer ausführen

    bash update-desktop.sh

Das Skript fordert über pacman bei Bedarf geoclue, foot, labwc, libxfce4windowing, gtk3, wdisplays, wlr-randr und mpv an. Wenn pacman einen Dateikonflikt meldet, abbrechen und die Meldung prüfen. Nach dem Paketcheck sichert der Installer die betroffenen Programmdateien unter dem ausgegebenen Pfad in /var/backups-uide-XXXXXXXX. Bei einem Fehler beim Kopieren versucht er die alten Dateien wiederherzustellen. Die Paketinstallation bleibt bestehen. GRUB, Plymouth, die Auswahl des Login-Managers und Nutzerdaten werden durch diesen Update-Befehl nicht geändert.

Alle Dokumente speichern, vollständig abmelden und am Login **UIOS · UIDE 4** auswählen. Der Eintrag sowie `uide-session` starten Labwc. Als Alternative steht **UIOS · UIDE 4 (Sway)** bereit. In einer freien TTY nach dem Abmelden ist auch `uide-session --sway` möglich. Die neue Sitzungskonfiguration gilt nur für UIDE. Andere Desktops behalten ihre bisherige Auswahl.

## Browser, Player und Cursor

- **Orbit** startet mit Super+B, dem Browser-Symbol oder `uide-browser`. Strg+L fokussiert die Adressleiste. Strg+T öffnet einen Tab, Strg+W schließt ihn, Strg+D setzt ein Lesezeichen, Strg+H zeigt den Verlauf, Strg+F sucht auf der Seite. Strg+Umschalt+N öffnet ein privates Fenster. Die Suchmaschine ist DuckDuckGo. Normale Profile liegen unter `$XDG_DATA_HOME/uide-orbit`, standardmäßig `~/.local/share/uide-orbit`. Private Fenster halten ihre Daten im Speicher. Downloads bleiben auf der Festplatte. Orbit verweigert Anfragen nach zusätzlichen Website-Berechtigungen wie Kamera und Mikrofon. Der bisherige globale Browser bleibt eingestellt.
- **Pulse** startet mit Super+P, dem App-Eintrag, beim Öffnen gängiger Audio- und Videodateien in UIDE Files oder mit `uide-player "/Pfad/zum/Film.mkv"`. Strg+O öffnet Dateien, Strg+N einen HTTP-, HTTPS- oder RTSP-Stream. Strg+L zeigt die Warteschlange. Dateien per Drag-and-drop hinzufügen, mit dem Pfeil nach oben verschieben oder mit × aus der Liste entfernen. Leertaste pausiert und F wechselt ins Vollbild. Unter Tracks Tonspuren, Untertitel und Kapitel wählen. Strg+S lädt eine Untertiteldatei. Rechtsklick öffnet Adjust mit Geschwindigkeit, Ton- und Untertitelversatz, Bildwerten, Zoom, Drehung, A/B-Schleife und Einzelbildern. Ein Klick auf den Wert setzt ihn zurück. Screenshots werden im Bilderordner unter Pulse abgelegt. Beim Schließen speichert mpv die Wiedergabeposition unter `$XDG_STATE_HOME/uide-pulse/resume`, standardmäßig `~/.local/state/uide-pulse/resume`. Die unterstützten Formate hängen vom lokalen mpv-Build ab. Die Steuerelemente sind in Lua implementiert.
- **Prism** wird unter `/usr/share/icons/UIDE-Prism` installiert. UIDE setzt für beide Sitzungen XCURSOR_THEME und XCURSOR_SIZE auf UIDE-Prism und 32. Das Theme liefert 24, 32, 40, 48 und 64 Pixel sowie zwei animierte Wartezeiger. Programme mit eigener Cursorverwaltung können davon abweichen.

## Maximieren unter Labwc

Unter Labwc sind Alt + F10 und Super + ↑ direkt an ToggleMaximize gebunden. Super + ↓ stellt die Fenstergröße wieder her. Diese Kürzel gelten für native Fenster. Integrierte Web-Apps über den Knopf oder Doppelklick auf den Titel steuern. Die Shell fordert keine zweite Knopfleiste an. Manche Programme liefern keine Titelleiste oder lassen keine Größenänderung zu.

Monitore über Settings → Display → Open displays konfigurieren. Sway-Profile werden dort nicht geladen. Tastaturlayouts gelten ab der nächsten Anmeldung. Native Fenster mit Super + Links/Rechts anordnen. Für Screenshots Bereich oder Bildschirm wählen. Die Sway-Arbeitsplatzsteuerung und die Diagnose diagnose-windows.sh gelten nur für Sway. Keine Live-Tests unter Labwc oder Sway in der Build-Umgebung.

### Bedienung in RC5 unter Sway

- Super + ↑ oder Alt + F10 maximiert und stellt wieder her. Super + ↓ löst eine Kachel oder minimiert. Super + Links/Rechts ordnet Fenster an. Super + F bleibt der separate Vollbildmodus.
- UIDE-Fenster an den oberen Rand ziehen zum Maximieren, an die Ecken für Viertel oder zur Seite für Hälften. Ziehen am Titel eines maximierten Fensters löst es wieder. Rechtsklick auf den Titel für Zentrieren, andere Fenster minimieren oder im Vordergrund halten.
- Native Anwendungen zeichnen ihre Fensterknöpfe selbst. UIDE blendet keine eigene Knopfleiste darüber. Sway erzwingt keine clientseitige Dekoration mehr. Anwendungen ohne eigene Titelleiste erhalten keine zusätzlichen Schaltflächen. Bei einer App ohne funktionierende Knöpfe kannst du das Taskleistenmenü oder Alt + F10 verwenden. Super + linke Maustaste verschiebt das Fenster, Super + rechte Maustaste ändert seine Größe. Bei Problemen mit der Größe nach dem Maximieren in einem zweiten Terminal bash diagnose-windows.sh aufrufen. Das liest die aktuelle Geometrie aller offenen nativen Fenster ohne Fenstertitel. Bottom overflow sollte bei einem maximierten Fenster 0 sein.
- Super + G kachelt die sichtbaren UIDE-Apps. Task View bietet auch Cascade und Undo layout. Super + D blendet UIDE-Apps aus und wieder ein. Super + K oder Strg + Umschalt + P öffnet die Befehlssuche.
- Settings → Windows → Outline while dragging zeigt beim Verschieben einen Rahmen. Remember size and position speichert die normale Fenstergröße beim Schließen. Disable edge snapping schaltet das Einrasten am Rand ab.
- Die App Workspaces speichert Anordnungen offener UIDE-Apps. Board organisiert Aufgaben mit Terminen in drei Spalten. File Search sucht nach Dateinamen im Home-Verzeichnis und überspringt versteckte Ordner sowie symbolische Links.

## Ausprobieren

Im entpackten Ordner UIDE4 ausführen.

    bash install-uide.sh --check
    bash run-window.sh

Der erste Befehl prüft die Paketdateien. Der zweite startet die echte Oberfläche mit den Rechten des angemeldeten Benutzers. Dafür sind GTK4, webkitgtk-6.0, python, python-cairo, python-gobject und python-pillow erforderlich. Der Fenstermodus greift auf echte Dateien, Netzwerk, Audio und Terminal zu. Monitorhardware, Bildschirmfoto, Sperren und Energieaktionen bleiben der angemeldeten Sitzung vorbehalten. Für eine reine Vorschau ohne Systemzugriff web/index.html im Browser öffnen. Dort nutzt der Dateimanager Übungsdateien.

## Installation und Aktualisierung

Arbeit speichern und bei einem Upgrade den Installer am besten aus einer anderen Sitzung starten. Dieser Installer verwendet sudo und pacman -Syu für das ganze System. Keinen Austausch durch inled/calculator oder inled/system-settings erzwingen. Falls pacman einen Dateikonflikt meldet, abbrechen und die Paketquellen prüfen. UIDE hat einen eigenen Rechner. Kein --overwrite verwenden.

    bash install-uide.sh

Der Installer aktualisiert eine verwaltete Installation unter /usr/local/lib/uide einschließlich der integrierten Hintergründe für Anmeldung und Sperrbildschirm. Er speichert die vorherige Version, den Sitzungseintrag und den Starter unter /var/backups-uide-XXXXXXXX. Den tatsächlichen Sicherungspfad gibt er aus. Daten unter ~/.local/share/uide bleiben erhalten. Der Cursor wird mitinstalliert. Das optionale Symbolthema lässt sich mit bash UIDE-Icons/install-icons.sh separat installieren.

Nach dem Abmelden im Anmeldebildschirm „UIOS · UIDE 4“ wählen. Der Starter uide-session bleibt derselbe. Bei bereits eingerichtetem UIDE-Login ist kein erneuter Austausch erforderlich. Nur nach erfolgreichem Test und mit funktionierendem TTY-Zugang den Login-Manager bei Bedarf mit sudo /usr/local/bin/uide-login --replace wechseln. Zurück mit Strg+Alt+F3, anmelden und sudo /usr/local/bin/uide-login --restore ausführen. Die Sperre nutzt swaylock.

## Startanimation

Im Standardablauf prüft branding/boot.sh, ob splash, ein sichtbarer Plymouth-Hook in der mkinitcpio-Konfiguration und das spinner-Theme vorhanden sind. Falls ja, installiert es die eigene UIOS-Grafik samt 48 Einzelbildern und übernimmt die Eingabegrafiken des vorhandenen two-step-Themes. Es aktiviert uios und erstellt die Startabbilder mit mkinitcpio -P neu. Die Prüfung deckt nicht jede individuelle Hook-Konfiguration ab. GRUB, EFI-Einträge und Kernelparameter bleiben unverändert.

- Mit bash install-uide.sh --no-boot die Aktivierung und den Neuaufbau überspringen.
- Mit plymouth-set-default-theme die aktuelle Auswahl abfragen.
- Mit bash install-uide.sh --restore-boot das vorherige Theme reaktivieren und die Startabbilder neu erstellen.
- Bei Fehlern von mkinitcpio erst die Ursache beheben und einen erfolgreichen Neuaufbau abwarten, bevor du neu startest.
- Vor der Deinstallation bei Bedarf Boot-Theme und Login wiederherstellen. bash install-uide.sh --remove entfernt die verwaltete Sitzung. Pakete, Cursor, Theme und Benutzerdaten bleiben.

## Fenster und Monitore

- Super + ↑ maximiert das fokussierte native Fenster oder stellt es wieder her. Super + F schaltet Vollbild um. Super + M minimiert, Super + Umschalt + M holt ein Fenster zurück. Super + Links/Rechts teilt die Fläche. Super + Z öffnet die Layouts.
- Doppelklick auf den UIDE-Fenstertitel maximiert. Die Titelleistenknöpfe und die Kontextmenüs kennen Minimieren, Maximieren, Wiederherstellen und Schließen. Das Taskleistenmenü bleibt als Alternative verfügbar. Schließen fordert die App zum Beenden des Fensters auf. Hintergrundprozesse können weiterlaufen.
- Settings → Display → UIDE scale vergrößert die Shell zwischen 80 und 200 %. Fenster- und Sitzungsmodus speichern eigene Werte in window-zoom.json und shell-zoom.json. Die Skalierung des Monitors gilt zusätzlich. Mit 100 % für UIDE beginnen, falls du den gesamten Monitor skalierst.
- Unter Display den Monitor wählen, Auflösung, Hz, Scale, Rotation und X/Y in logischen Pixeln einstellen. „Right of previous“ setzt den Anfang an die rechte Kante des vorigen Monitors. „Preview changes“ und innerhalb von 20 Sekunden „Keep“ wählen. Andernfalls versucht die laufende Shell, den alten Zustand wiederherzustellen. Nur aktive Monitore können konfiguriert werden. Ein Layout gilt für die Kombination aus Anschlüssen und Monitoren. Taskleiste, Web-Apps und Desktop-Symbole laufen auf dem ersten GDK-Monitor.
- Bei falschen Werten die Sitzung beenden und aus einer TTY die betroffene Datei unter ${XDG_DATA_HOME:-$HOME/.local/share}/uide umbenennen. Beispiel für Monitorprofile

      cd "${XDG_DATA_HOME:-$HOME/.local/share}/uide"
      mv screens.json "screens.json.old-$(date +%s)"

- Super + Umschalt + Eingabe öffnet Foot als unabhängiges Terminal. Super + Umschalt + E beendet die Sitzung. Super + Leertaste öffnet Start.
- Desktop-Dateien kommen aus dem XDG-Desktopordner unter Home. Verknüpfungen mit der Endung .uide öffnen eine integrierte oder registrierte App. UIDE führt keine frei eingegebenen Shell-Befehle aus Verknüpfungen aus. Versteckte Dateien unter Settings → Windows einblenden. Bei deaktiviertem XDG-Desktop oder externem Ordner ist die Integration deaktiviert.

## Kalender

Lokale Termine sind vom Google-Kalender getrennt. Für die Anbindung in Google Cloud die Google Calendar API aktivieren, den OAuth-Zustimmungsbildschirm konfigurieren und bei einer Test-App dein Google-Konto als Testnutzer eintragen. Eine OAuth-Client-ID vom Typ Desktop-App anlegen und die JSON-Datei herunterladen. In deren Verzeichnis ausführen, dabei den tatsächlichen Dateinamen einsetzen.

    install -d -m700 "${XDG_CONFIG_HOME:-$HOME/.config}/uide"
    install -m600 client_secret.json "${XDG_CONFIG_HOME:-$HOME/.config}/uide/google.json"

Calendar → Connect Google Calendar öffnet den Systembrowser. Bei Bedarf zuerst die UIDE-Fenster minimieren, um den Browser zu sehen. Nach Freigabe über die Taskleiste zurückkehren. Die Anmeldung nutzt einen vorübergehenden lokalen OAuth-Callback. Die Berechtigung calendar.events erlaubt das Lesen und Bearbeiten von Terminen. UIDE liest den ausgewählten Monat im Hauptkalender und legt auf Wunsch dort Termine an. „Refresh“ lädt Änderungen neu. Bearbeiten oder Löschen von Google-Terminen erfolgt in Google Calendar. „Disconnect“ verwirft die lokale Sitzung. Die Freigabe kann im Google-Konto widerrufen werden. OAuth-Token bleiben im Prozessspeicher, die heruntergeladene Clientdatei bleibt auf der Festplatte.

## Assistant und Apps

In Assistant Google, OpenRouter oder Groq wählen, die Modell-ID prüfen und den API-Schlüssel direkt im Passwortfeld eingeben. Die Modellvorschläge sind editierbar und je nach Anbieter oder Konto eventuell nicht verfügbar. Bis zu 16 Chatnachrichten gehen beim Senden an den ausgewählten Anbieter. Es können Kosten entstehen. Der Schlüssel und der Verlauf bleiben bis „Clear chat & key“, Anbieterwechsel oder Ende des Shell-Prozesses im Speicher. Keine automatische Befehlsausführung. Keine Zugangsdaten im Chat teilen.

Im Terminal kopiert Strg+Umschalt+C die Auswahl und Strg+Umschalt+V fügt über wl-clipboard ein. Mehrzeiliger Text erfordert eine Bestätigung. Der Store enthält 20 kuratierte Einträge, nutzt Flatpak im Benutzerkonto und fügt bei Bedarf Flathub hinzu. Der Reiter Installed zeigt Treffer aus diesem Katalog. Das Systemmenü erkennt neue native Anwendungen spätestens nach Neuanmeldung. Der Rechner arbeitet in Eingabereihenfolge und nutzt Grad bei Winkelfunktionen.

## Prüfungen

tests/test2.py, tests/fixtures.py, tests/ui4.py und tests/bridge.py nutzen Playwright mit Chromium und optional CHROMIUM als Pfad. tests/native.py und tests/system4.py benötigen Python mit GObject. tests/boot.py und tests/rollback.py simulieren Boot- und Login-Wechsel in temporären Ordnern. Tests mit simulierten Monitoren, WebKit-Brücke und Anbieterantworten ersetzen keine Prüfung an einem Arch-Rechner. Für diese RC-Version stehen reale Sway-/WebKit-Tests, Hotplug, Boot, Flathub und Live-Anmeldungen aus.


### Zusätzliche Tests

Im Projektordner prüfen `python3 tests/orbit.py` die Browserdaten, `python3 tests/prism.py` die Xcursor-Dateien mit libXcursor und `python3 tests/deploy.py` eine lokale Installation mit simuliertem Fehler. `lua tests/pulse.lua` testet die Pulse-Bedienung mit einer simulierten mpv-Schnittstelle. Für einen vollständigen Funktionstest unter Arch in der Labwc-Sitzung ein Video mit mehreren Tonspuren öffnen, Untertitel laden und auf eine andere Zeit springen. Danach das Fenster schließen, dieselbe Datei erneut öffnen und das Fortsetzen prüfen.
