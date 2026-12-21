<div align="center">
  <img src="web/icons/Start.svg" width="72" alt="UIOS">
  <h1>UIOS · UIDE 4</h1>
  <p>Ein Linux-Desktop mit Web-Oberfläche für Arch Linux</p>
  <p><strong>Release Candidate 5</strong> · Wayland · WebKitGTK · Labwc · Sway</p>
  <p><a href="https://github.com/enti-i/uios/raw/refs/heads/main/preview.html?v=503.0">Vorschau 503.0 herunterladen</a> · <a href="https://github.com/enti-i/uios/raw/refs/heads/main/downloads/UIOS-503.tar.gz">Build 503 herunterladen</a> · <a href="INSTALL.de.md">Installation und Rückkehr zur vorherigen Sitzung</a></p>
</div>

![UIDE 4 mit geöffnetem Startmenü und zentrierter Taskleiste](docs/screenshots/start.jpg)

**UIDE** steht für *Unified Interface Desktop Environment*. Die Desktop-Sitzung für UIOS verbindet eine Web-Oberfläche mit nativen Linux-Programmen. Du kannst UIDE auf einem bestehenden System installieren oder die Oberfläche im Browser ausprobieren. RC5 ist experimentell. Eine bootfähige ISO gehört nicht zu diesem Release.

## Files, Storage und Compare · Build 503

**Files → Search files** oder **Strg+Umschalt+F** durchsucht Dateinamen auch in Unterordnern. Wähle den Suchbereich, filtere nach Dateityp und sortiere nach Name, Größe oder Änderungszeit. Ein Klick auf einen Namen öffnet den Treffer. Das Ordnersymbol zeigt die Datei in ihrem Ordner. **Esc** kehrt zur vorherigen Ansicht zurück. **Strg+F** filtert weiterhin den aktuellen Ordner. Die Suche liest keine Dateiinhalte und überspringt versteckte Einträge und symbolische Links. Unter Linux endet sie nach spätestens 150 Treffern oder rund vier Sekunden.

Beide neuen Apps stehen im Startmenü und unter **Files → Tools** bereit.

- **Storage** gruppiert sichtbare Dateien nach Ordner und zeigt die 20 größten Dateien. Die Größen sind logische Dateigrößen. Der Scan des persönlichen Ordners endet bei 50.000 Einträgen oder rund vier Sekunden. Teilresultate sind markiert.
- **Compare** vergleicht zwei Texte zeilenweise. Markiere in Files zwei unterstützte Textdateien mit Strg+Klick und wähle **Compare**. Alternativ kannst du Text einfügen. Maximal 64 KiB und 1.000 Zeilen je Seite. Leerzeichen an Zeilenrändern lassen sich ignorieren und unveränderte Zeilen ausblenden.

Die Browser-Vorschau verwendet lokale Beispieldateien. Beide Apps arbeiten lokal.

## Files

Öffne **Files** über die Taskleiste oder in der HTML-Vorschau direkt über die Startseite. Die farbigen Ordner führen zu deinen Dateien. Ein Klick auf eine Zeile unter **Recently modified** öffnet den zugehörigen Ordner und markiert die Datei. Auf Linux zeigt die Liste bis zu acht Dateien aus dem persönlichen Ordner und den Standardordnern an (jeweils die ersten 1.500 Einträge, ohne Unterordner, versteckte Dateien und symbolische Links). Die Vorschau im Browser arbeitet mit lokalen Beispieldateien.

Mit der **Leertaste** blendest du die Vorschau ein und aus. **Strg+F** sucht im aktuellen Ordner, **Umschalt+Klick** markiert einen Bereich. Wähle einen Ordner und klicke auf die Stecknadel, um ihn in der Seitenleiste zu behalten. Ziehe Dateien auf einen Ordner oder Tab, um sie zu verschieben. Mit gedrückter **Strg**-Taste kopierst du sie.

## Dynamisches Flow und Updates

Flow passt Licht und Farbe an die Tageszeit an. Über **Set location** auf dem Willkommensbildschirm kannst du den Standort einmalig freigeben oder einen Ort eingeben. Die Wetter-App und Flow teilen sich den gewählten Ort. Die Uhrzeit, Sonnenaufgang und Sonnenuntergang richten sich nach dessen Zeitzone. Ohne Ort verwendet Flow die Gerätezeit.

Unter **Settings → Personalization → Dynamic Flow** kannst du Wetter, Standort und Automatik ändern. Probiere dort Sonnenaufgang, Regen, Nebel, Schnee, Gewitter oder Nacht für 30 Sekunden aus. **Live** beendet die Vorschau sofort. Aurora, Ember und eigene Hintergründe bleiben unverändert.

**Settings → Updates → Check for updates** fragt die veröffentlichten Builds aus [enti-i/uios](https://github.com/enti-i/uios) ab. Auf dem Desktop führst du das Update mit **Install update** aus. In der [HTML-Vorschau](https://github.com/enti-i/uios/raw/refs/heads/main/preview.html?v=503.0) wird die neueste geprüfte HTML-Datei heruntergeladen. Die heruntergeladene Datei separat öffnen.

Wer noch keine Update-Seite hat, entpackt [Build 503](https://github.com/enti-i/uios/raw/refs/heads/main/downloads/UIOS-503.tar.gz) und startet im Ordner `UIOS` einmalig `bash update-desktop.sh`. Anschließend vollständig abmelden und erneut anmelden.

## Dateien und Pulse

In Files einzelne oder mehrere Einträge auf Ordner, Pfadleiste, Seitenleiste oder Tabs ziehen. Strg beim Ablegen kopiert. Pulse verwendet einen eigenen GTK-Dateidialog mit Mehrfachauswahl. Strg+O öffnet Dateien und Strg+S Untertitel.

## Orbit Update

Labwc reserviert die Höhe der Taskleiste auf ihrem Bildschirm. Die gespeicherte UIDE-Skalierung wird beim Start geladen. Über wdisplays gewählte Monitorfaktoren werden im Abstand von zwei Sekunden mit wlr-randr erfasst und bei erneuter Anmeldung wieder angewendet. Orbit und Pulse haben neue Bedienelemente. Prism verwendet dunkle, abgerundete Formen mit heller Kontur.

## RC5 Orbit

Die Sitzung **UIOS · UIDE 4** startet jetzt mit Labwc. **UIOS · UIDE 4 (Sway)** bleibt im Anmeldebildschirm verfügbar. Der aktualisierte [Installer](INSTALL.de.md) bringt den Xcursor-Satz **Prism** mit 14 Formen in fünf Größen mit. Die neuen Programme laufen als eigenständige Linux-Fenster. Die portable HTML-Vorschau enthält nur den einfachen Web-Player.

| Programm | Öffnen | Funktionen |
| --- | --- | --- |
| [Orbit Browser](browser/) | Super+B oder `uide-browser` | Tabs, Lesezeichen, Verlauf, Downloads, Seitensuche und private Fenster auf WebKitGTK |
| [Pulse Media Player](player/) | Super+P oder `uide-player` | Eigene Oberfläche auf mpv, lokale Medien, Streams, Warteschlange, Kapitel, Tonspuren und Untertitel |

## Drei gerenderte 4K-Hintergründe

| [Flow](web/Flow.jpg) | [Aurora](web/Aurora.jpg) | [Ember](web/Ember.jpg) |
| --- | --- | --- |
| ![Blütenförmige Falten aus fünf geschwungenen blauen Flächen](web/Flow.jpg) | ![Polarlicht über einem Bergsee](web/Aurora.jpg) | ![Kupferfarbene Ringe](web/Ember.jpg) |

Alle drei Motive entstehen aus berechneten 3D-Flächen mit einem eigenen [C++-Renderer](tools/wallpapers.cpp). Die Szenen werden mit 7680 × 4320 Pixeln gerendert und auf 3840 × 2160 Pixel verkleinert. Aurora kombiniert ein Dreiecksnetz mit prozeduralen Lichtern und einer Spiegelung im Wasser.

**Settings → Personalization** wechselt den Hintergrund. Gespeicherte Motivnamen bleiben gültig. Für Updates aus dem bisherigen RC5 das neue Archiv oben herunterladen, entpacken und im Ordner `UIOS` den Befehl `bash update-desktop.sh` ausführen. Anschließend abmelden und erneut anmelden. Die ursprüngliche GitHub-Vorabversion bleibt archiviert.

Wer die Grafiken selbst erzeugen möchte, führt `bash tools/render-wallpapers.sh` mit einem C++17-Compiler, ImageMagick und Python 3 aus. Das Skript ersetzt die drei mitgelieferten Bilder, die Kopie für die Anmeldung und die eingebetteten Bilder in der HTML-Vorschau.

## Neu in RC5

![Aurora mit dem Icon-Stil Prism](docs/screenshots/settings.jpg)

- **Personalization** kombiniert Flow, Aurora und Ember frei mit den Icon-Stilen Flow, Prism und Ink. Die Stile gelten für UIDE-Apps und Start. Externe Programme behalten ihre eigenen Icons.
- **Taskbar** steuert die Größe der Symbole, die sichtbaren Schaltflächen, Datum und Uhrformat. **Effects** bietet unter anderem größere Fensterknöpfe, Akzentrahmen und einen Modus ohne Hintergrundunschärfe im Fenster.
- **Profiles** speichert drei lokale Konfigurationen für Arbeit, Lernen und Abend. Eigene Bilddateien bleiben außerhalb der Profile.
- **Placement** merkt sich die Startposition pro Web-App. Die Befehlssuche bietet 420 Layoutbefehle aus 30 Apps und 14 Positionen. Mit **Ctrl + Shift + P** und `Notes right half` öffnest du Notizen rechts. Per Rechtsklick auf ein App-Symbol kannst du auch direkt die linke oder rechte Hälfte wählen.
- **Convert** unterstützt 15 Kategorien mit 838 gerichteten Umrechnungen, Tausch der Einheiten und einer Vergleichsansicht. **World Clock** speichert ausgewählte Zeitzonen und rechnet einen lokalen Termin in die Uhrzeiten aller ausgewählten Orte um.

## In einer Minute ausprobieren

Die eigenständige HTML-Datei zeigt beim ersten Öffnen **UIOS · Preview 503.0** und **Dynamic Flow**. Über die Wetterleiste kannst du auch offline direkt ausprobieren, wie der Hintergrund aussieht. **Standort wählen** und **Updates** sind direkt erreichbar. Für bereits heruntergeladene ältere Ausgaben die neue HTML-Datei separat öffnen. Über **Files** gelangst du direkt zu den Beispieldateien.

1. [preview.html herunterladen](https://github.com/enti-i/uios/raw/refs/heads/main/preview.html?v=503.0) und lokal in Firefox oder Chromium öffnen. Die GitHub-Dateiansicht führt HTML nicht aus.
2. Im Willkommensfenster ein Farbschema wählen oder **Skip setup** anklicken.
3. Im Startmenü **Board** und **Calendar** öffnen. Über **Task View → Tile** beide Fenster nebeneinander anordnen. **Ctrl + Shift + P** öffnet die Befehlssuche, sofern der Browser das Kürzel freigibt.

Die Vorschau enthält alle Grafiken, Skripte und Schrifteinstellungen in einer Datei. Sie verwendet Übungsdateien. Terminal, Paketinstallation, Google-Anmeldung, KI-Dienste und Hardwaresteuerung benötigen die Linux-Sitzung. Eine Wetterabfrage kann Open-Meteo kontaktieren. Die Oberfläche ist englisch.

## Galerie

Die Bilder stammen aus der RC5-Browservorschau. Das Aufgabenboard und der Kalender zeigen Beispieldaten.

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
| Sway aus einer freien TTY starten | `uide-session --sway` |

**Vor der Installation** die [Anleitung](INSTALL.de.md) lesen. Der Hauptinstaller führt ein vollständiges Systemupdate mit pacman aus. Bei Paketkonflikten abbrechen und keine Dateien zwangsweise überschreiben. Nach dem Update vollständig abmelden und am Login die gewünschte Sitzung wählen. Die [SHA-256-Prüfsumme](downloads/SHA256SUMS) gehört zum aktuellen Build.

### Fenstersteuerung

- **Sway** bietet Monitorprofile, Skalierung und UIDE-Fensterlayouts. Native App-Knöpfe zum Maximieren funktionieren je nach Anwendung unterschiedlich.
- **Labwc** verarbeitet für native Fenster **Alt + F10** und **Super + ↑** direkt. Monitore werden über wdisplays konfiguriert. Sway-Profile werden dort nicht geladen.
- **Integrierte Apps** lassen sich per Doppelklick auf den Fenstertitel maximieren. Unter **Settings → Windows** gibt es einen Rahmenmodus für langsame Grafik und eine Option zum Speichern der Fensterpositionen.

## Projektstruktur

| Pfad | Inhalt |
| --- | --- |
| [tools/prism.py](tools/prism.py) | Erzeugt den Cursor für Labwc und Sway |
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
python3 tests/studio5.py
python3 tests/flow.py
python3 tests/updates.py
```

Für eine reine HTML-Aktualisierung in `web/updates.js` die Zahl `PREVIEW_REVISION` erhöhen und `python3 tools/preview.py --refresh-manifest` ausführen. Dabei bleiben Desktop-Paket und Prüfsumme des Desktop-Pakets bestehen. Die Versionsangaben und die URL der Vorschau oben anpassen.

### Einen Build für den Updater veröffentlichen

In `web/updates.js` und `session/updates.py` dieselbe höhere Buildnummer eintragen. Im geprüften Arbeitsverzeichnis alle neuen Projektdateien zum Git-Index hinzufügen, dann `python3 tools/package-update.py "Release notes"` ausführen. Die Quelldateien, `preview.html`, das neue Paket in `downloads/`, `downloads/SHA256SUMS` und `updates.json` gemeinsam auf main veröffentlichen. Frühere Pakete unter ihren bisherigen Namen behalten. Einzelne Quellcode-Commits lösen kein Update aus.

Mit der Umgebungsvariable `CHROMIUM` lässt sich ein eigener Browserpfad angeben. Die automatisierten Tests decken die Web-Oberfläche und simulierte Systemfunktionen ab. Native Fensterknöpfe, echte Monitore, Login und Boot müssen auf dem Zielgerät geprüft werden.

Die mitgelieferten Lizenztexte liegen unter [web/vendor](web/vendor/) und [UIDE-Icons/LICENSE](UIDE-Icons/LICENSE).

### Optionales Cursor-Design und Credits

**Material Design Rounded Dark Cursors** · Arteffect10520 laut Archivname. Die eingebetteten Credits der Animationen Busy und Working nennen **Jepri Creations – rosea92**. Das Repository enthält den [Linux-Konverter](tools/material.py). Mit einem eigenen entpackten Exemplar und Python Pillow erzeugt dieser Befehl eine persönliche UIDE-Überlagerung im noch nicht vorhandenen Zielordner.

```bash
python3 tools/material.py /Pfad/zum/Dark "${XDG_DATA_HOME:-$HOME/.local/share}/icons/UIDE-Prism"
```

Danach vollständig abmelden und erneut anmelden. Die ursprünglichen CUR- und ANI-Dateien sind separat erhältlich.

Installer und Update erkennen das unveränderte Originalarchiv im entpackten Projektordner oder im Download-Ordner automatisch anhand seiner SHA-256-Prüfsumme. Ohne Archiv bleibt Prism die mitgelieferte Variante. Persönliche Cursor-Overrides haben weiterhin Vorrang.
