# AGENTS

This document contains instructions for AI agents and developers working on this project.

## Project

This project is part of the [Avalynx](https://github.com/avalynx) library family. It is a lightweight, vanilla JavaScript animation library with scroll-position and visibility-observer trigger modes, without framework dependencies.

## Development Environment (Docker)

All development work, especially builds and tests, must be performed within the provided Docker environment.

### Setup

The development environment is managed with `./core.sh`. Create a local `.env.local` from `.env.local.example` (first time only):

```bash
cp .env.local.example .env.local
```

### Start Docker

```bash
./core.sh up
```

### Enter Container

```bash
./core.sh shell
```

## Build & Test

All commands run inside the Docker container via `core.sh`:

### Install Dependencies

```bash
./core.sh npm install
```

### Build Project

```bash
./core.sh npm run build
```

### Run Tests

```bash
./core.sh npm test
```

## Quality Standards

### Test Coverage (Codecov)

*   **IMPORTANT:** All tests must achieve **100%** code coverage.
*   No changes shall be accepted that lower the coverage below 100%.
*   Coverage can be checked with the following command:
    ```bash
    ./core.sh npm test -- --coverage
    ```

### Code Style

*   Maintain existing naming conventions and code structures.
*   Do not add framework dependencies.
*   Write lightweight, framework-independent vanilla JavaScript code.
*   Follow ESM (ECMAScript Modules) standards where applicable.
*   Use Jest for testing.
*   All JSDoc `@param` blocks must follow the project-wide style:
    *   `@param {object} options - An object containing the following keys:` followed by indented `@param` lines for each option.
    *   One blank `*` line between the `options` and `language` parameter blocks (where applicable).
    *   All defaults documented inline as `(default: value)` — never use backticks around the default value.
    *   Class-level JSDoc description must start with `AvalynxXxx is ...`.

## Library Conventions

*   `src/js/avalynx-animate.js` is the single source for both the classic script and the ESM module — `build.js` only prepends the `export` statements for the ESM variant. Never edit `dist/` directly.
*   `src/css/avalynx-animate.css` contains all animations. Initial states are class based (`avalynx-animate-<name>`), the animated state is triggered by `avalynx-animate-in` only. `clip-path` final states must stay per shape (`inset`/`circle`) because `none` is not interpolatable.
*   Hover animations are part of the library: `data-avalynx-animate-hover="<effect>"` on the hovered element (optional `data-avalynx-animate-hover-target` selector for a reacting descendant). Effect classes are `avalynx-animate-hover-<name>`, wired via `mouseenter`/`mouseleave` in `initHover()`/`initHoverElement()`, cleaned up in `destroy()`, picked up by `refresh()` and `observeDom`. Reduced motion must keep disabling them.
*   The only public markup namespace is `data-avalynx-animate*`; the trigger mode is selected with the `trigger` option or `data-avalynx-animate-trigger`. Do not add foreign markup aliases or class names.
*   Scroll trigger points come from layout position via `layoutTop()` (offsetTop chain, transform independent), anchor placement and offset, evaluated against `window.scrollY` in one `requestAnimationFrame`-coalesced passive scroll handler. Never derive them from `getBoundingClientRect()` or an IntersectionObserver — start transforms (e.g. `slide-up` = 100 % of the element height) would shift them. The observer trigger is a separate, opt-in mode using `IntersectionObserver`; global and per-element configuration must both be covered by tests.
*   The `dist/` directory is committed to the repository (npm and Packagist consume it via `files`/`assetscomposer.json`). Always rebuild it with `./core.sh npm run build` after changes to `src/` and before publishing.
