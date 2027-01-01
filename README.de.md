<div align="center">

# Raum 3D Card

**Live-Raumansichten in 3D für dein Home-Assistant-Dashboard**

[**Live-Demo ausprobieren**](https://ngoolkate-crypto.github.io/raum3d-card/) · [Installieren](#installieren) · [Hausdatei erstellen](#hausdatei-erstellen) · [English](README.md)

![Das Beispielhaus am Abend mit eingeschalteten Lampen](docs/images/hero.png)

</div>

Brennt zu Hause eine Lampe, leuchtet sie auch in der Karte. Tippe einen Raum an, um hineinzuschauen, schalte seine Lampen und drehe ihn mit einem Finger. Ein Umwandler baut das 3D-Haus aus einem Grundriss von WalkMyPlan.

*Alle Bilder zeigen ein erfundenes Beispielhaus.*

<p align="center"><img src="docs/images/demo.gif" width="380" alt="Wohnzimmer öffnen, drehen und eine Lampe schalten"></p>

## Was sie kann

- Raum antippen, und er öffnet sich allein. Wände auf deiner Seite verschwinden beim Drehen.
- Lampen leuchten in ihrer echten Farbe und Helligkeit, und ihr Licht bleibt im Raum.
- Jalousien und Türen mit Sensor bewegen sich mit ihrem Zustand. Ein Wassersensor färbt seinen Raum rot.
- Die Stimmung folgt der Sonne: tags hell, abends warm, nachts dunkel.
- Tippen schaltet eine Lampe, langes Drücken öffnet die Details. Alles andere öffnet nur die Details, es fährt also keine Jalousie und kein Garagentor aus Versehen.
- Solange sich nichts ändert, wird nichts neu gezeichnet. Deutsch und Englisch.

![Wohnzimmer am Tag, Schlafzimmer am Abend, Küche in der Nacht](docs/images/rooms.png)

## Installieren

[![Dieses Repository im Marketplace deines Home Assistant öffnen](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=ngoolkate-crypto&repository=raum3d-card&category=plugin)

1. Den Knopf oben drücken und die Karte installieren. Vor Home Assistant 2026.11 `ngoolkate-crypto/raum3d-card` in HACS als eigenes Repository vom Typ *Dashboard* hinzufügen.
2. Hausdatei erstellen (siehe unten).
3. Karte einfügen, am besten in eine Ansicht vom Typ *Panel*, und die Hausdaten direkt eintragen:

```yaml
type: custom:raum3d-card
house:
  floors: [ … ]   # Inhalt von house.json
```

Alternativ kopierst du die Datei nach `/config/www/` und schreibst `house: /local/house.json`. **Dann kann sie jeder ohne Anmeldung öffnen, der deine Home-Assistant-Adresse erreicht.**

`dist/raum3d-card.js` enthält three.js und lädt nichts aus dem Internet.

| Option | Standard | |
|---|---|---|
| `house` | Pflicht | Hausdaten, Pfad einer JSON-Datei oder ein in `window.raum3dHouses` hinterlegter Name |
| `start` | erstes Geschoss | Kennung des Geschosses oder `house` für alle |
| `room` | – | Mit diesem Raum öffnen |
| `mode` | `auto` | `auto`, `day`, `evening`, `night` |
| `height` | Bildschirmhöhe | Beliebige CSS-Höhe |

## Hausdatei erstellen

![Grundrisslinien neben der fertigen 3D-Ansicht](docs/images/plan-to-3d.png)

1. Lass dir von einem mit WalkMyPlan verbundenen Assistenten für jedes Geschoss `get_plan_structure` ausgeben und speichere jede Antwort als JSON-Datei.
2. Schreibe `extras.json`: Raumnamen, Böden und welches Gerät wo steht. Vorlage: [`examples/demo-extras.json`](examples/demo-extras.json), alle Felder: [`docs/format.md`](docs/format.md) (englisch).
3. Umwandeln:

```bash
node tools/walkmyplan-to-raum3d.mjs extras.json > house.json
```

Die Hausdatei zeigt Räume, Türen und Fenster deines Hauses. Lade sie nicht in ein öffentliches Repository. `.gitignore` schließt `house.json` und `extras.json` bereits aus.

## Grenzen

- Kein Editor: Das Haus wird in JSON beschrieben.
- Möbel sind aus einfachen Formen nachgebaut, nicht aus WalkMyPlan kopiert.
- Höchstens 10 leuchtende Lampen je Lichtgruppe.
- Nur U-förmige Treppen werden umgewandelt.

Kein Bezug zu Home Assistant oder WalkMyPlan. MIT-Lizenz; three.js: MIT, © three.js authors.

## Mit KI gemacht

Code, Texte und Bilder dieses Projekts sind mit Claude entstanden, einer KI von Anthropic. Es gibt automatische Tests, und das Projekt läuft im Home Assistant des Autors. Wenn etwas falsch aussieht, bitte als [Issue](https://github.com/ngoolkate-crypto/raum3d-card/issues) melden.
