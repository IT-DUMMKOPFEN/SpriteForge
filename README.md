# Sprite Forge

2D-Character-Editor für Pixel-Figuren und Explosionen. Vorlage wählen oder würfeln, anpassen, alle Bewegungen als PNG oder C64-Daten speichern.

![Vorschau](bilder/vorschau.png)

## Herunterladen

Unter [Releases](../../releases) liegen die fertigen Pakete:

| System | Datei |
|---|---|
| Windows 11 | `*-setup.exe` |
| macOS (Apple Silicon) | `*.dmg` |
| Linux | `*.AppImage` oder `*.deb` |
| jeder Browser | `Sprite-Forge.html`, ohne Installation |

Die Apps sind nicht signiert, deshalb fragt das System beim ersten Start nach:

- **macOS:** Systemeinstellungen > Datenschutz & Sicherheit > „Dennoch öffnen“, oder im Terminal `xattr -dr com.apple.quarantine "/Applications/Sprite Forge.app"`
- **Windows:** „Weitere Informationen“ > „Trotzdem ausführen“
- **Linux:** AppImage ausführbar machen mit `chmod +x`

## Funktionen

- 740 Vorlagen, 76 Arten (davon 12 Endgegner, 6 Geschütze und Fallen), 39 Köpfe, 11 Unterkörper und 4 Reittiere oder Fahrzeuge zum Mischen, Randomizer mit Schlössern und Seed
- Drei Stile für alle Arten: Comic, Real mit natürlichen Proportionen und Manga mit großen Augen und gezackten Haaren
- Kleidung und Zubehör frei kombinierbar: 31 Oberteile, 18 Unterteile, 41 Frisuren, Schmuck, Strümpfe, Ohren, Hörner, Schweife, Flügel, Augenfarben
- Laufen, Schießen, Knien, Krabbeln, Springen, Sterben, Leiter, dazu Gehen, Treffer, Fallen, Nahkampf, Werfen
- 15 Kampfbewegungen für Karate- und Prügelspiele
- 41 weitere Bewegungen in Gruppen: Klettern, Seil, Hangeln, Wandsprung, Rennen, Rutschen, Schieben, Schwimmen, Tauchen, Jetpack, Fallschirm, Angriffe je Waffe, kleine Szenen, besondere Tode und Endgegner-Angriffe
- Team aus 4 Gegnern: aus einer Figur entstehen Späher, Kämpfer, Schwergewicht und Anführer
- Gesichter jeder Figur für Dialoge: 5 Blickrichtungen, 7 Stimmungen, 7 Gesichtsformen, animiert
- 22 Explosionen und Effekte
- 8x8, 16x16, 32x32, 48x48, 64x64 und C64-Figuren aus 1, 2 oder bis zu 4 Sprites, je 2, 3 (abgespielt als 1-2-3-2), 4, 6 oder 8 Phasen
- 1-Bit, 1-Bit Dithering, 16, 32 und 64 Farben (auch Amiga-, Extra-Halfbrite- und NES-Palette), C64 Hires, C64 Hires Dithering, C64 Multicolor, C64 Multicolor+ im Stil handgesetzter Sprites, alle Multicolor-Modi auch mit Dithering, C64 Multicolor B/W für Hires-Spiele (weiße Figuren, schwarz gefüllt und gerahmt)
- Pixel-Editor, gefüllter Schatten, Export als PNG, BIN, ACME-Quelltext und ZIP
- Deutsch und Englisch

## Selbst bauen

Node, Rust und die [Tauri-Voraussetzungen](https://v2.tauri.app/start/prerequisites/) installieren, dann:

    npm install
    npm run build

Nur die HTML-Datei: `npm run html`. Tests: `npm test`, gründlich mit `npm run test:alles` (einige Minuten).

GitHub Actions baut bei jedem Push auf `main` alle drei Systeme. Ein Tag wie `v1.8.1` legt zusätzlich ein Release an.

## Aufbau

- `ui/core.js` Grunddaten, Farbmodi, Schatten, PNG, BIN, ASM, ZIP
- `ui/real.js` realer Stil und Manga: Skelett, Posen, Köpfe, Kleidung
- `ui/misch.js` Köpfe und Unterkörper für Mischwesen
- `ui/bosse.js` Endgegner
- `ui/bewegung.js` neue Bewegungen, Kulisse, Spezialangriffe, Schaden
- `ui/reiter.js` Reittiere und Fahrzeuge
- `ui/fallen.js` Geschütze und Fallen
- `ui/plus.js` C64 Multicolor+
- `ui/gesicht.js` Gesichter für Dialoge
- `ui/fx.js` Explosionen
- `ui/wesen.js` Tiere, Monster und kleine Roboter
- `ui/palettes.js` 84 feste Paletten, Urheber siehe [PALETTEN.md](PALETTEN.md)
- `ui/presets.js` Vorlagen als kurze Liste
- `ui/i18n.js`, `ui/app.js`, `ui/index.html`, `ui/style.css` Oberfläche
- `src-tauri/` App-Hülle, `tools/` Tests, HTML- und Icon-Bau
