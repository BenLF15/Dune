# Khara – Chronik der Wüste

3D-Wüstenabenteuer für den Browser, gemacht fürs Handy im Hochformat. Drei Kapitel, zwanzig Szenen, die automatisch nacheinander laufen.

**Spielen:** https://benlf15.github.io/Dune/

Auf dem Handy über „Zum Home-Bildschirm“ (iOS) bzw. „App installieren“ (Android) hinzufügen. Danach läuft das Spiel im Vollbild und offline.

## Die App

Khara ist eine Alltags-App im Stil der Wüste. Alle Daten bleiben auf dem Gerät.

- **Heute** – Tagesübersicht mit Himmel nach Uhrzeit, Kacheln, Schnellaktionen und Tagesserie (3 von 5 Zielen)
- **Wasser** – Zisterne zum Antippen, Tagesziel, Verlauf
- **Fokus** – Stille-Timer (Verlassen der App bricht ab) und Atemübung 4-4-6
- **Training** – Intervall-Timer, Satz-Log, Rekorde
- **Schlaf** – Nächte eintragen, 7-Tage-Kurve, Schlafzyklus-Rechner
- **Budget** – Monatsbudget, Kategorien, Tagesbetrag, Rückgängig
- **Aufgaben** – To-dos und Einkaufsliste
- **Tagebuch** – Tagesfrage, Stimmung, Rückblick, Suche
- **Woche** – Diagramme der letzten 7 Tage
- **Saga** – das 3D-Spiel (`saga.html`)

Export und Import der Daten unter Einstellungen (Zahnrad).

## Inhalt
- `index.html` – das Spiel
- `models/` – Figuren mit Animationen und Felsen
- `vendor/` – three.js r128 mit GLTFLoader und SkeletonUtils
- `manifest.webmanifest`, `sw.js`, `icons/` – Web-App und Offline-Modus
- `.github/workflows/pages.yml` – veröffentlicht jeden Push auf `main` über GitHub Pages

## Musik
Im Menü unter „Musik“ lassen sich eigene Audiodateien für Hauptmenü, Kapitel, Kämpfe sowie Verfolgung und Ritt auswählen. Sie bleiben nur im Browser des Geräts.

## Danksagung
- Figuren, Animationen und Felsen: [Quaternius](https://quaternius.com) – Universal Animation Library 1 und 2, Stylized Nature MegaKit (CC0 1.0)
- 3D-Bibliothek: [three.js](https://threejs.org) (MIT, siehe `vendor/three-LICENSE.txt`)
