# AvalynxAnimate

[![npm version](https://jbs-newmedia.de/badge/npm/avalynx-animate/version.svg)](https://www.npmjs.com/package/avalynx-animate)
[![npm downloads](https://jbs-newmedia.de/badge/npm/avalynx-animate/download.svg)](https://www.npmjs.com/package/avalynx-animate)
[![jsDelivr](https://jbs-newmedia.de/badge/jsdelivr/avalynx-animate/hits.svg)](https://www.jsdelivr.com/package/npm/avalynx-animate)
[![License](https://jbs-newmedia.de/badge/npm/avalynx-animate/license.svg)](LICENSE)
[![Tests](https://jbs-newmedia.de/badge/github/avalynx/avalynx-animate/tests.svg)](https://github.com/avalynx/avalynx-animate/actions/workflows/tests.yml)
[![codecov](https://jbs-newmedia.de/badge/codecov/avalynx/avalynx-animate/coverage.svg)](https://codecov.io/gh/avalynx/avalynx-animate)
[![GitHub stars](https://jbs-newmedia.de/badge/github/avalynx/avalynx-animate/stars.svg)](https://github.com/avalynx/avalynx-animate)

AvalynxAnimate ist eine moderne, leichtgewichtige Animations-Bibliothek auf Basis von Vanilla JavaScript — ohne Framework-Abhängigkeiten. Für präzise, layoutbasierte Zeitpunkte gibt es Scroll-Auslöser; alternativ startet der Sichtbarkeitsmodus beim Eintritt in den Viewport.

## Funktionen

- **Zwei Auslösemodi**: `trigger: 'scroll'` berechnet den Start aus Layout-Position und `offset` (Standard `120`); `trigger: 'observer'` startet beim Eintritt in den Viewport und unterstützt `rootMargin`.
- **Moderne Engine**: ein passiver Scroll-Handler, pro Animation-Frame gebündelt, Neuberechnung bei Layoutänderungen per `ResizeObserver`, CSS Custom Properties für das Timing — und Elemente ganz am Dokumentende animieren trotzdem.
- **Progressive Enhancement**: ohne JavaScript bleibt alles sichtbar — Initialzustände sind klassenbasiert, nicht attributbasiert.
- **Neue Animationen**: `blur-in*`, `pop*`, `tilt-in-*`, `roll-in-*` sowie GPU-freundliche `clip-path`-Masken (`mask-wipe-*`, `mask-circle`).
- **Reduced Motion**: respektiert `prefers-reduced-motion` und zeigt Inhalte sofort an.
- **DOM-Beobachtung**: optionale MutationObserver-Unterstützung animiert nach dem Init hinzugefügte Elemente (`observeDom: true`).
- **Hover-Animationen**: Mikro-Interaktionen wie `shake`, `grow` oder `pop` beim Mouse-Over, via `data-avalynx-animate-hover`.
- **Leichtgewichtig**: keine Abhängigkeiten.

## Beispiele

* [Übersicht](https://avalynx-animate.jbs-newmedia.de/examples/index.html)
* [Grundanimationen](https://avalynx-animate.jbs-newmedia.de/examples/basic.html)
* [Alle Animationen](https://avalynx-animate.jbs-newmedia.de/examples/all-animations.html)
* [Optionen](https://avalynx-animate.jbs-newmedia.de/examples/options.html)

## Installation

AvalynxAnimate direkt in die HTML-Datei einbinden:

```html
<link rel="stylesheet" href="pfad/zu/avalynx-animate.css">
<script src="pfad/zu/avalynx-animate.js"></script>
```

## Installation über jsDelivr ([Link](https://cdn.jsdelivr.net/npm/avalynx-animate/))

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/avalynx-animate@1.0.0/dist/css/avalynx-animate.css">
<script src="https://cdn.jsdelivr.net/npm/avalynx-animate@1.0.0/dist/js/avalynx-animate.js"></script>
```

## Installation über NPM ([Link](https://www.npmjs.com/package/avalynx-animate))

```bash
npm install avalynx-animate
```

```javascript
import { AvalynxAnimate } from 'avalynx-animate';
import 'avalynx-animate/dist/css/avalynx-animate.css';
```

## Installation über Symfony AssetMapper

```bash
php bin/console importmap:require avalynx-animate
```

Importiere die Bibliothek und ihr Stylesheet im Einstiegspunkt deiner Anwendung:

```javascript
import { AvalynxAnimate } from 'avalynx-animate';
import 'avalynx-animate/dist/css/avalynx-animate.css';
```

## Installation über Symfony AssetComposer

Weitere Informationen zum Symfony AssetComposer Bundle findest du [hier](https://github.com/jbsnewmedia/asset-composer-bundle).

```twig
{% do addAssetComposer('avalynx/avalynx-animate/dist/css/avalynx-animate.css') %}
{% do addAssetComposer('avalynx/avalynx-animate/dist/js/avalynx-animate.js') %}
```

## Installation über Composer ([Link](https://packagist.org/packages/avalynx/avalynx-animate))

```bash
composer require avalynx/avalynx-animate
```

```html
<link rel="stylesheet" href="vendor/avalynx/avalynx-animate/dist/css/avalynx-animate.css">
<script src="vendor/avalynx/avalynx-animate/dist/js/avalynx-animate.js"></script>
```

## Verwendung

Auto-Init:

```javascript
AvalynxAnimate.init({ duration: 600 });
```

Nach DOM- oder Layoutänderungen neu erfassen und berechnen:

```javascript
AvalynxAnimate.refresh();
```

Eigene Instanz mit eigenem Selektor:

```javascript
new AvalynxAnimate('.meine-animationen', { observeDom: true });
```

### Markup

```html
<!-- Animations-Namespace -->
<div data-avalynx-animate="blur-in-up" data-avalynx-animate-delay="200"></div>

<!-- Scroll-Auslöser: wenn die Mitte den unteren Viewport-Rand erreicht -->
<div data-avalynx-animate="zoom-in" data-avalynx-animate-anchor-placement="center-bottom"></div>

<!-- Sichtbarkeits-Auslöser pro Element -->
<div data-avalynx-animate="fade-up" data-avalynx-animate-trigger="observer"></div>
```

Pro Element gelten Optionen im Namespace `data-avalynx-animate-*`: `duration`, `delay`, `easing`, `trigger`, `offset`, `anchor` (Selektor des Elements, dessen Position auslöst), `anchor-placement`, `once` und `mirror`. Der globale `offset` gilt nur, wenn ein Element weder einen eigenen Offset noch ein eigenes Anchor-Placement setzt.

Animierte Elemente erhalten die Klasse `avalynx-animate-in` — eigene Styles für den animierten Zustand hängen daran.

## Optionen

Die Standardwerte sind auf layoutbasierte Scroll-Auslöser ausgelegt.

- `duration`: (number) Standard-Dauer der Animation in Millisekunden (Standard: `400`).
- `delay`: (number) Standard-Verzögerung in Millisekunden, gilt beim Hineinanimieren (Standard: `0`).
- `easing`: (string) Standard-Easing — eine CSS Timing Function oder ein benanntes Easing wie `ease-out-back` (Standard: `'ease'`).
- `trigger`: (string) Auslösemodus: `'scroll'` oder `'observer'` (Standard: `'scroll'`); pro Element über `data-avalynx-animate-trigger` überschreibbar.
- `rootMargin`: (string|number) Rand für den Sichtbarkeitsmodus in `px` oder `%`; ein Einzelwert (Zahlen gelten als Pixel) gilt für den unteren Rand (Standard: `'0px'`).
- `offset`: (number) Versatz in Pixeln zum ursprünglichen Auslösepunkt (Standard: `120`).
- `anchorPlacement`: (string) Welcher Teil des Elements welche Linie des Viewports erreichen muss: `top-bottom`, `center-bottom`, `bottom-bottom`, `top-center`, `center-center`, `bottom-center`, `top-top`, `center-top` oder `bottom-top` (Standard: `'top-bottom'`).
- `once`: (boolean) Nur einmal animieren, Elemente bleiben nach dem Eintritt sichtbar (Standard: `false`).
- `mirror`: (boolean) Im Sichtbarkeitsmodus bei jedem Austritt herausanimieren; im Scrollmodus nach dem Vorbeiscrollen (Standard: `false`, erfordert `once: false`).
- `disable`: (boolean|`'mobile'`|function) Animationen ganz, auf kleinen Bildschirmen oder bei Rückgabe `true` der Funktion deaktivieren (Standard: `false`).
- `respectReducedMotion`: (boolean) Animationen überspringen, wenn der Nutzer reduzierte Bewegung bevorzugt (Standard: `true`).
- `observeDom`: (boolean) DOM auf hinzugefügte oder entfernte Elemente beobachten und automatisch aktualisieren (Standard: `false`).
- `onAnimate`: (function) Callback bei jedem Hineinanimieren eines Elements (Standard: `null`).

### Auslösemodi

Der Standardmodus `'scroll'` berechnet den Auslösepunkt aus Layout-Position, Anchor-Placement und Offset. Beim Zurückscrollen oberhalb des Auslösepunkts animiert das Element wieder heraus, außer bei `once: true`; mit `mirror: true` animiert es auch nach dem Vorbeiscrollen heraus.

Der Modus `'observer'` startet bei tatsächlicher Sichtbarkeit im Viewport und verwendet `IntersectionObserver`; `rootMargin` passt den Sichtbereich an. Standardmäßig wird nur beim Austritt nach unten oder rechts ausgeblendet, `mirror: true` blendet bei jedem Austritt aus. Ohne `IntersectionObserver` oder wenn er den `rootMargin` ablehnt, werden Elemente sofort eingeblendet.

```javascript
AvalynxAnimate.init({ trigger: 'observer', rootMargin: '0px 0px -20% 0px', once: true });
```

Ohne JavaScript bleiben Inhalte sichtbar, reduzierte Bewegung wird berücksichtigt, und der animierte Zustand nutzt ausschließlich `avalynx-animate-in`. Layoutänderungen werden über `ResizeObserver` neu berechnet.

## Animationen

**Klassischer Satz**: `fade`, `fade-up`, `fade-down`, `fade-left`, `fade-right`, `fade-up-right`, `fade-up-left`, `fade-down-right`, `fade-down-left`, `flip-left`, `flip-right`, `flip-up`, `flip-down`, `slide-up`, `slide-down`, `slide-left`, `slide-right`, `zoom-in`, `zoom-in-up`, `zoom-in-down`, `zoom-in-left`, `zoom-in-right`, `zoom-out`, `zoom-out-up`, `zoom-out-down`, `zoom-out-left`, `zoom-out-right`.

**Neuer Satz**: `blur-in`, `blur-in-up`, `blur-in-down`, `blur-in-left`, `blur-in-right`, `pop`, `pop-up`, `pop-down`, `tilt-in-left`, `tilt-in-right`, `roll-in-left`, `roll-in-right`, `mask-wipe-left`, `mask-wipe-right`, `mask-wipe-up`, `mask-wipe-down`, `mask-circle`.

## Hover-Animationen

Mikro-Interaktionen beim Mouse-Over — pures AvalynxAnimate, kein zusätzliches CSS nötig:

```html
<!-- Karte hovern, nur das Bild reagiert -->
<div class="card" data-avalynx-animate-hover="shake" data-avalynx-animate-hover-target=".card-img-top">
    <img src="..." class="card-img-top" alt="...">
</div>

<!-- ohne Target reagiert das Element selbst -->
<img src="..." alt="..." data-avalynx-animate-hover="grow">
```

Einmal-Effekte (`shake`, `jiggle`, `pop`, `bounce`, `tada`, `heartbeat`) starten bei jedem neuen Hover neu, Gehalten-Zustände (`grow`, `shrink`) bleiben solange gehovert wird. Wie alle Animationen wird `prefers-reduced-motion` respektiert.

## Beitragen

Beiträge sind willkommen! Wenn Sie etwas beitragen möchten, forken Sie bitte das Repository und senden Sie einen Pull-Request mit Ihren Änderungen oder Verbesserungen. Wir suchen Beiträge in den folgenden Bereichen:

- Fehlerbehebungen (Bug fixes)
- Funktionserweiterungen
- Dokumentationsverbesserungen

Bevor Sie Ihren Pull-Request einreichen, stellen Sie bitte sicher, dass Ihre Änderungen gut dokumentiert sind und dem bestehenden Codestil des Projekts entsprechen.

## Lizenz

AvalynxAnimate ist quelloffene Software, die unter der [MIT-Lizenz](LICENSE) lizenziert ist.

## Kontakt

Wenn Sie Fragen, Funktionswünsche oder Probleme haben, eröffnen Sie bitte ein Issue in unserem [GitHub-Repository](https://github.com/avalynx/avalynx-animate/issues) oder reichen Sie einen Pull-Request ein.

Vielen Dank, dass Sie AvalynxAnimate für Ihr Projekt in Betracht ziehen!
