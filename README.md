<div align="center">
  <img src="web/icons/Start.svg" width="72" alt="UIOS">
  <h1>UIOS · UIDE 4</h1>
  <p>Ein Linux-Desktop mit Web-Oberfläche für Arch Linux und pearOS</p>
  <p><strong>Release Candidate 4</strong> · Wayland · WebKitGTK · Sway · Labwc</p>
  <p><a href="https://github.com/enti-i/uios/raw/refs/heads/main/preview.html">Interaktive Vorschau herunterladen</a> · <a href="https://github.com/enti-i/uios/raw/refs/heads/main/downloads/UIOS-UIDE4-RC4.tar.gz">RC4 herunterladen</a> · <a href="INSTALL.de.md">Installation und Rückkehr zur vorherigen Sitzung</a></p>
</div>

![UIDE 4 mit geöffnetem Startmenü und zentrierter Taskleiste](docs/screenshots/start.jpg)

**UIDE** steht für *Unified Interface Desktop Environment*. Die Desktop-Sitzung für UIOS verbindet eine Web-Oberfläche mit nativen Linux-Programmen. Du kannst UIDE auf einem bestehenden System installieren oder die Oberfläche im Browser ausprobieren. RC4 ist experimentell. Eine bootfähige ISO gehört nicht zu diesem Release.

## In einer Minute ausprobieren

1. [preview.html herunterladen](https://github.com/enti-i/uios/raw/refs/heads/main/preview.html) und lokal in Firefox oder Chromium öffnen. Die GitHub-Dateiansicht führt HTML nicht aus.
2. Im Willkommensfenster ein Farbschema wählen oder **Skip setup** anklicken.
3. Im Startmenü **Board** und **Calendar** öffnen. Über **Task View → Tile** beide Fenster nebeneinander anordnen. **Ctrl + Shift + P** öffnet die Befehlssuche, sofern der Browser das Kürzel freigibt.

Die Vorschau enthält alle Grafiken, Skripte und Schrifteinstellungen in einer Datei. Sie verwendet Übungsdateien. Terminal, Paketinstallation, Google-Anmeldung, KI-Dienste und Hardwaresteuerung benötigen die Linux-Sitzung. Eine Wetterabfrage kann Open-Meteo kontaktieren. Die Oberfläche ist englisch.

## Galerie

Die Bilder stammen aus der RC4-Browservorschau. Das Aufgabenboard und der Kalender zeigen Beispieldaten.

| Einrichtung | Personalisierung |
| --- | --- |
| ![Willkommen und Designauswahl](docs/screenshots/welcome.jpg) | ![Einstellungen für Farbe und Taskleiste](docs/screenshots/settings.jpg) |
| **Dateimanager** | **Store im dunklen Design** |
| ![Dateimanager mit Übungsordnern](docs/screenshots/files.jpg) | ![Kuratierter Flatpak-Katalog](docs/screenshots/store.jpg) |
| **Kalender und Board** | **Control Center** |
| ![Zwei nebeneinander angeordnete Apps](docs/screenshots/workspace.jpg) | ![Schnelleinstellungen im dunklen Design](docs/screenshots/controls.jpg) |

## Auf Linux starten

```bash
git clone https://github.com/enti-i/uios.git
cd uios
bash install-uide.sh --check
bash run-window.sh
```

Der erste Test prüft die Projektdateien. Der Fenstermodus benötigt GTK4, WebKitGTK 6, Python, GObject, Cairo und Pillow. Er hat echten Zugriff auf deine Dateien und das Terminal.

| Ziel | Befehl |
| --- | --- |
| Erste Installation ohne Wechsel der Startanimation | `bash install-uide.sh --no-boot` |
| Erste Installation mit Prüfung und möglicher Aktivierung des Plymouth-Themes | `bash install-uide.sh` |
| Bestehende UIDE-4-Installation aktualisieren | `bash update-desktop.sh` |
| Zusätzlich die experimentelle Labwc-Sitzung installieren | `bash install-labwc.sh` |

**Vor der Installation** die [Anleitung](INSTALL.de.md) lesen. Der Hauptinstaller führt ein vollständiges Systemupdate mit pacman aus. Auf pearOS bei Paketkonflikten abbrechen und keine Dateien zwangsweise überschreiben. Nach dem Update vollständig abmelden und am Login die gewünschte Sitzung wählen. Die [SHA-256-Prüfsumme](downloads/SHA256SUMS) gehört zum unveränderten RC4-Archiv.

### Fenstersteuerung

- **Sway** bietet Monitorprofile, Skalierung und UIDE-Fensterlayouts. Native App-Knöpfe zum Maximieren funktionieren je nach Anwendung unterschiedlich.
- **Labwc** verarbeitet für native Fenster **Alt + F10** und **Super + ↑** direkt. Monitore werden über wdisplays konfiguriert. Sway-Profile werden dort nicht geladen.
- **Integrierte Apps** lassen sich per Doppelklick auf den Fenstertitel maximieren. Unter **Settings → Windows** gibt es einen Rahmenmodus für langsame Grafik und eine Option zum Speichern der Fensterpositionen.

## Projektstruktur

| Pfad | Inhalt |
| --- | --- |
| [web/](web/) | Desktop, Fenstersteuerung und 31 Einträge im App-Katalog |
| [session/](session/) | GTK-Host, Linux-Dienste, Sway-Konfiguration und Labwc-Anbindung |
| [login/](login/) | Optionaler greetd-Anmeldebildschirm |
| [branding/](branding/) und [UIDE-Icons/](UIDE-Icons/) | Cursor, Plymouth-Animation und 2.607 SVG-Symbole |
| [tests/](tests/) | Browser-, Terminal-, Geometrie- und Simulationstests |
| [tools/](tools/) | Vorschau und Screenshots reproduzieren |

API-Schlüssel für Assistant nur im lokalen Passwortfeld eingeben. Die Google-OAuth-Datei bleibt im privaten Konfigurationsverzeichnis. Keine Schlüssel oder persönlichen Konfigurationsdateien einchecken.

## Vorschau neu bauen

```bash
python3 tools/preview.py
# Für Screenshots und UI-Tests werden Playwright und Chromium benötigt.
python3 tools/screenshots.py
python3 tests/window4.py
python3 tests/ui4.py
```

Mit der Umgebungsvariable `CHROMIUM` lässt sich ein eigener Browserpfad angeben. Die automatisierten Tests decken die Web-Oberfläche und simulierte Systemfunktionen ab. Native Fensterknöpfe, echte Monitore, Login und Boot müssen auf dem Zielgerät geprüft werden.

Die mitgelieferten Lizenztexte liegen unter [web/vendor](web/vendor/) und [UIDE-Icons/LICENSE](UIDE-Icons/LICENSE).
