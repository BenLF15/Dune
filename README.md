# Khara – Chronik der Wüste

Ein 3D-Wüstenabenteuer im Browser, gebaut für das Handy im Hochformat: drei Kapitel und 20 Szenen.
Du kämpfst mit Schirm und langsamer Klinge, fliegst durch einen Sandsturm, rettest Arbeiter vor dem Sandwurm,
reitest Würmer und schleichst durch Festungshallen.

**Spielen:** https://benlf15.github.io/dune/

Auf dem Handy: Seite öffnen → „Zum Home-Bildschirm“ (iOS: Teilen-Menü, Android: Browser-Menü).
Dann startet das Spiel wie eine App im Vollbild, auch offline, sobald es einmal geladen wurde.

## Steuerung
- **Handy:** linker Daumen = Joystick, rechts wischen = Kamera, Tasten unten rechts für die Aktionen der Szene.
- **Tastatur:** WASD laufen, Maus ziehen = Kamera, Leertaste, E, Shift, C (die Szene zeigt, wofür).

## Musik
Im Menü unter „♪ Eigene Musik“ kannst du für jeden Musikplatz eine eigene Audiodatei wählen.
Sie wird nur lokal im Browser gespeichert. Ohne Datei läuft ein erzeugter Klangteppich.

## Technik
Eine einzelne `index.html` mit [three.js r128](https://threejs.org/) vom CDN, dazu Manifest und Service Worker für die Installation als Web-App.
Veröffentlicht wird automatisch bei jedem Push auf `main` über GitHub Actions → GitHub Pages (`.github/workflows/pages.yml`).
