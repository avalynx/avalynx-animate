/**
 * AvalynxAnimate
 *
 * AvalynxAnimate is a modern, lightweight scroll-animation library based on vanilla JavaScript.
 * It supports scroll-position and visibility-observer triggers. The animated
 * state is signalled by the single `avalynx-animate-in` class; the
 * `data-avalynx-animate` namespace unlocks modern animations (blur, pop, tilt,
 * roll, clip-path masks) and options (DOM observation, reduced-motion respect).
 *
 * @version 1.0.0
 * @license MIT
 * @author https://github.com/avalynx/avalynx-animate/graphs/contributors
 * @website https://github.com/avalynx/
 * @repository https://github.com/avalynx/avalynx-animate.git
 * @bugs https://github.com/avalynx/avalynx-animate/issues
 *
 * @param {string} selector - CSS selector for the elements to animate (default: '[data-avalynx-animate]').
 * @param {object} options - An object containing the following keys:
 * @param {number} options.duration - Default animation duration in milliseconds (default: 400).
 * @param {number} options.delay - Default animation delay in milliseconds, applied when animating in (default: 0).
 * @param {string} options.easing - Default CSS timing function (default: 'ease').
 * @param {string} options.trigger - Trigger mode: 'scroll' or 'observer' (default: 'scroll').
 * @param {string|number} options.rootMargin - Observer root margin in px or %; a single value (numbers are pixels) is applied to the bottom (default: '0px').
 * @param {number} options.offset - Offset in pixels from the original trigger point (default: 120).
 * @param {string} options.anchorPlacement - Which part of the element has to reach which line of the viewport, e.g. 'top-bottom', 'center-center' or 'bottom-top' (default: 'top-bottom').
 * @param {boolean} options.once - Animate only once and keep elements visible after entering (default: false).
 * @param {boolean} options.mirror - Also animate out when an element leaves the observer area (default: false, only with once=false).
 * @param {boolean|string|function} options.disable - Disable animations: true, 'mobile' for small screens or a function returning true (default: false).
 * @param {boolean} options.respectReducedMotion - Skip animations when the user prefers reduced motion (default: true).
 * @param {boolean} options.observeDom - Watch the DOM for added or removed elements and refresh automatically (default: false).
 * @param {function} options.onAnimate - Callback whenever an element has been animated in (default: null).
 */

export class AvalynxAnimate {
    constructor(selector, options = {}) {
        if (!selector) {
            selector = '[data-avalynx-animate]';
        }
        this.selector = selector;
        if (options === null || typeof options !== 'object') {
            options = {};
        }
        this.options = {
            ...options,
            trigger: options.trigger === 'observer' ? 'observer' : 'scroll',
            rootMargin: options.rootMargin !== undefined ? options.rootMargin : '0px',
            duration: options.duration !== undefined ? options.duration : 400,
            delay: options.delay !== undefined ? options.delay : 0,
            easing: options.easing || 'ease',
            offset: options.offset !== undefined ? options.offset : 120,
            anchorPlacement: options.anchorPlacement || 'top-bottom',
            once: options.once !== undefined ? options.once : false,
            mirror: options.mirror !== undefined ? options.mirror : false,
            disable: options.disable !== undefined ? options.disable : false,
            respectReducedMotion: options.respectReducedMotion !== undefined ? options.respectReducedMotion : true,
            observeDom: options.observeDom !== undefined ? options.observeDom : false,
            onAnimate: options.onAnimate || null
        };
        this.items = new Map();
        this.active = false;
        this.frame = null;
        this.recalculate = false;
        this.resizeObserver = null;
        this.observer = null;
        this.domObserver = null;
        this.hoverElements = new Map();
        this.onScroll = () => {
            this.schedule(false);
        };
        this.onResize = () => {
            this.schedule(true);
        };

        this.init();
    }

    /**
     * Whether animations should be skipped for this environment/user.
     *
     * @returns {boolean}
     */
    isDisabled() {
        const disable = this.options.disable;
        if (disable === true) {
            return true;
        }
        if (typeof disable === 'function' && disable() === true) {
            return true;
        }
        if (disable === 'mobile' && window.matchMedia('(max-width: 767px)').matches) {
            return true;
        }
        if (this.options.respectReducedMotion && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return true;
        }
        return false;
    }

    /**
     * Read an animation attribute from the AvalynxAnimate namespace.
     *
     * @param {HTMLElement} element
     * @param {string} key - Attribute suffix, '' for the animation name
     * @returns {string}
     */
    attribute(element, key) {
        const suffix = key === '' ? '' : '-' + key;
        return (element.getAttribute('data-avalynx-animate' + suffix) || '').trim();
    }

    /**
     * Collect the animation settings of an element. The global offset is
     * only applied when the element defines neither its own offset nor its
     * own anchor placement.
     *
     * @param {HTMLElement} element
     * @returns {{name: string, duration: number, delay: number, easing: string, offset: number, anchor: string, anchorPlacement: string, trigger: string, once: boolean, mirror: boolean}|null}
     */
    settingsFor(element) {
        const name = this.attribute(element, '');
        if (name === '') {
            return null;
        }
        const duration = parseInt(this.attribute(element, 'duration'), 10);
        const delay = parseInt(this.attribute(element, 'delay'), 10);
        const offset = parseInt(this.attribute(element, 'offset'), 10);
        const easing = this.attribute(element, 'easing');
        const anchorPlacement = this.attribute(element, 'anchor-placement');
        const once = this.attribute(element, 'once');
        const mirror = this.attribute(element, 'mirror');
        const trigger = this.attribute(element, 'trigger');
        const globalOffset = parseFloat(this.options.offset);
        let elementOffset = offset;
        if (Number.isNaN(offset)) {
            elementOffset = anchorPlacement !== '' || Number.isNaN(globalOffset) ? 0 : globalOffset;
        }

        return {
            name: name,
            duration: Number.isNaN(duration) ? this.options.duration : duration,
            delay: Number.isNaN(delay) ? this.options.delay : delay,
            easing: AvalynxAnimate.easing(easing !== '' ? easing : this.options.easing),
            offset: elementOffset,
            anchor: this.attribute(element, 'anchor'),
            anchorPlacement: anchorPlacement !== '' ? anchorPlacement : this.options.anchorPlacement,
            trigger: trigger === 'observer' || trigger === 'scroll' ? trigger : this.options.trigger,
            once: once !== '' ? once !== 'false' : this.options.once,
            mirror: mirror !== '' ? mirror !== 'false' : this.options.mirror
        };
    }

    /**
     * Prepare an element: initial state via the animation class, timing via
     * CSS custom properties (no inline transition styles, so stylesheets
     * stay in control of the transition itself).
     *
     * @param {HTMLElement} element
     * @param {object} settings
     */
    prepare(element, settings) {
        element.style.setProperty('--avalynx-animate-duration', settings.duration + 'ms');
        element.style.setProperty('--avalynx-animate-delay', settings.delay + 'ms');
        element.style.setProperty('--avalynx-animate-easing', settings.easing);
        element.classList.add('avalynx-animate-prepare');
        element.classList.add('avalynx-animate-' + settings.name);
        window.getComputedStyle(element).transform;
        element.classList.remove('avalynx-animate-prepare');
    }

    /**
     * Resolve the element whose position triggers the animation: the first
     * match of the anchor selector, otherwise the element itself.
     *
     * @param {HTMLElement} element
     * @param {string} anchor
     * @returns {HTMLElement}
     */
    anchorFor(element, anchor) {
        if (anchor === '') {
            return element;
        }
        let target = null;
        try {
            target = document.querySelector(anchor);
        } catch (error) {
            target = null;
        }
        return target !== null ? target : element;
    }

    /**
     * Trigger points of an element in window scroll coordinates, calculated
     * from the layout position of the element (or its anchor):
     * `in` is reached when the anchor placement line plus offset enters the
     * viewport — capped at the largest reachable scroll position, so elements
     * at the very end of a document still animate —, `out` when the element
     * has been scrolled past (mirror: bottom minus offset, at most half of
     * the element height).
     *
     * @param {HTMLElement} element
     * @param {object} settings
     * @param {number} viewport - Viewport height (window.innerHeight)
     * @param {number} maxScroll - Largest reachable window.scrollY
     * @returns {{in: number, out: number}}
     */
    positionsFor(element, settings, viewport, maxScroll) {
        const target = this.anchorFor(element, settings.anchor);
        const top = AvalynxAnimate.layoutTop(target);
        const height = target.offsetHeight || 0;
        const placement = AvalynxAnimate.placement(settings.anchorPlacement);
        return {
            in: Math.min(top + placement[0] * height - viewport + placement[1] * viewport + settings.offset, maxScroll),
            out: top + height - Math.min(settings.offset, height / 2)
        };
    }

    /**
     * Recalculate the trigger points of all registered scroll-triggered elements.
     */
    calculate() {
        const viewport = window.innerHeight;
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - viewport);
        this.items.forEach((item, element) => {
            if (item.settings.trigger === 'scroll') {
                item.positions = this.positionsFor(element, item.settings, viewport, maxScroll);
            }
        });
    }

    /**
     * Apply the animated state of registered scroll-triggered elements for
     * the current position: in at the trigger point, out again when
     * scrolled back above it unless once is set, out after scrolling past
     * with mirror).
     */
    update() {
        const scrollY = window.scrollY;
        this.items.forEach((item, element) => {
            const settings = item.settings;
            if (settings.trigger !== 'scroll') {
                return;
            }
            let visible = item.animated;
            if (settings.mirror && !settings.once && scrollY > item.positions.out) {
                visible = false;
            } else if (scrollY >= item.positions.in) {
                visible = true;
            } else if (!settings.once) {
                visible = false;
            }
            if (visible === item.animated) {
                return;
            }
            item.animated = visible;
            if (visible) {
                this.animateIn(element);
            } else {
                this.animateOut(element);
            }
        });
    }

    /**
     * Run update() (and a recalculation if requested) in the next animation
     * frame — scroll and resize events are coalesced to one run per frame.
     *
     * @param {boolean} recalculate - Recalculate the trigger points first
     */
    schedule(recalculate) {
        if (recalculate) {
            this.recalculate = true;
        }
        if (this.frame !== null) {
            return;
        }
        this.frame = window.requestAnimationFrame(() => {
            this.frame = null;
            if (this.recalculate) {
                this.recalculate = false;
                this.calculate();
            }
            this.update();
        });
    }

    /**
     * Show an element (add the avalynx-animate-in trigger class).
     *
     * @param {HTMLElement} element
     */
    animateIn(element) {
        element.classList.add('avalynx-animate-in');
        if (typeof this.options.onAnimate === 'function') {
            this.options.onAnimate(element);
        }
    }

    /**
     * Hide an element again (once=false or mirror).
     *
     * @param {HTMLElement} element
     */
    animateOut(element) {
        element.classList.remove('avalynx-animate-in');
    }

    /**
     * Wire all hover triggers found in the document. A trigger carries
     * data-avalynx-animate-hover="<effect>" and reacts on mouseenter/
     * mouseleave. Without data-avalynx-animate-hover-target the element
     * itself reacts, otherwise the first matching descendant.
     */
    initHover() {
        document.querySelectorAll('[data-avalynx-animate-hover]').forEach((element) => {
            this.initHoverElement(element);
        });
    }

    /**
     * Wire a single hover trigger: the effect class is added to the target
     * on mouseenter and removed on mouseleave, so one-shot effects re-arm
     * on the next hover.
     *
     * @param {HTMLElement} element
     */
    initHoverElement(element) {
        if (this.hoverElements.has(element)) {
            return;
        }
        const name = element.getAttribute('data-avalynx-animate-hover');
        const target = this.hoverTargetFor(element);
        if (name === '' || target === null) {
            return;
        }
        const className = 'avalynx-animate-hover-' + name;
        const handlers = {
            enter: () => {
                if (this.isDisabled()) {
                    return;
                }
                target.classList.add(className);
            },
            leave: () => {
                target.classList.remove(className);
            }
        };
        element.addEventListener('mouseenter', handlers.enter);
        element.addEventListener('mouseleave', handlers.leave);
        this.hoverElements.set(element, handlers);
    }

    /**
     * Resolve the element a hover trigger should animate: the first
     * descendant matching data-avalynx-animate-hover-target, or the
     * trigger itself when the attribute is absent or blank.
     *
     * @param {HTMLElement} element
     * @returns {HTMLElement|null}
     */
    hoverTargetFor(element) {
        const selector = element.getAttribute('data-avalynx-animate-hover-target');
        if (selector !== null && selector.trim() !== '') {
            return element.querySelector(selector);
        }
        return element;
    }

    /**
     * Register listeners and prepare the selected trigger mode.
     */
    init() {
        this.initHover();

        if (this.isDisabled()) {
            /* Reduced motion / disabled: show everything immediately, no
               transitions — the CSS handles this via the
               avalynx-animate-disabled class on the root element. */
            document.documentElement.classList.add('avalynx-animate-disabled');
            document.querySelectorAll(this.selector).forEach((element) => {
                const settings = this.settingsFor(element);
                if (settings !== null) {
                    element.classList.add('avalynx-animate-' + settings.name);
                    this.animateIn(element);
                }
            });
            return;
        }

        this.active = true;
        window.addEventListener('scroll', this.onScroll, { passive: true });
        window.addEventListener('resize', this.onResize);
        window.addEventListener('orientationchange', this.onResize);

        if (typeof ResizeObserver !== 'undefined') {
            /* Layout changes without a window resize (images, fonts,
               collapses) move trigger points as well. */
            this.resizeObserver = new ResizeObserver(this.onResize);
            this.resizeObserver.observe(document.body);
        }

        if (this.options.observeDom && typeof MutationObserver !== 'undefined') {
            this.domObserver = new MutationObserver((mutations) => {
                this.handleMutations(mutations);
            });
            this.domObserver.observe(document.body, { childList: true, subtree: true });
        }

        this.refresh();
    }

    /**
     * Refresh when added or removed nodes contain animated elements or
     * hover triggers.
     *
     * @param {MutationRecord[]} mutations
     */
    handleMutations(mutations) {
        const selector = this.selector + ', [data-avalynx-animate-hover]';
        const relevant = mutations.some((mutation) => [...mutation.addedNodes, ...mutation.removedNodes].some((node) => {
            return node.nodeType === Node.ELEMENT_NODE && (node.matches(selector) || node.querySelector(selector) !== null);
        }));
        if (relevant) {
            this.refresh();
        }
    }

    /**
     * Re-scan the DOM, prepare new elements, recalculate scroll trigger
     * points and register observer-triggered elements.
     */
    refresh() {
        if (!this.active) {
            this.init();
            return;
        }
        const previousItems = this.items;
        const items = new Map();
        document.querySelectorAll(this.selector).forEach((element) => {
            const settings = this.settingsFor(element);
            if (settings === null) {
                return;
            }
            const known = this.items.get(element);
            if (known === undefined || !element.classList.contains('avalynx-animate-' + settings.name)) {
                this.prepare(element, settings);
            }
            items.set(element, {
                settings: settings,
                positions: null,
                animated: known !== undefined ? known.animated : element.classList.contains('avalynx-animate-in')
            });
        });
        previousItems.forEach((item, element) => {
            const next = items.get(element);
            if (item.settings.trigger === 'observer' && (next === undefined || next.settings.trigger !== 'observer')) {
                this.observer?.unobserve(element);
            }
        });
        this.items = items;
        this.calculate();
        this.update();
        this.items.forEach((item, element) => {
            if (item.settings.trigger === 'observer') {
                this.observe(element);
            }
        });
        this.initHover();
    }

    /**
     * Observe an element in visibility-trigger mode. The observer is created
     * lazily so pages using only scroll triggers do not need this API.
     * Without IntersectionObserver support or when it rejects the root
     * margin, the element is shown immediately — content never stays hidden.
     *
     * @param {HTMLElement} element
     */
    observe(element) {
        if (this.observer === null && typeof IntersectionObserver !== 'undefined') {
            try {
                this.observer = new IntersectionObserver((entries) => {
                    this.handleIntersections(entries);
                }, {
                    rootMargin: this.normalizeRootMargin(this.options.rootMargin),
                    threshold: 0
                });
            } catch (error) {
                this.observer = null;
            }
        }
        if (this.observer === null) {
            const item = this.items.get(element);
            if (item !== undefined && !item.animated) {
                item.animated = true;
                this.animateIn(element);
            }
            return;
        }
        this.observer.observe(element);
    }

    /**
     * Apply visibility changes reported by IntersectionObserver.
     *
     * @param {IntersectionObserverEntry[]} entries
     */
    handleIntersections(entries) {
        entries.forEach((entry) => {
            const element = entry.target;
            const item = this.items.get(element);
            if (item === undefined || item.settings.trigger !== 'observer') {
                return;
            }
            if (entry.isIntersecting) {
                if (!item.animated) {
                    item.animated = true;
                    this.animateIn(element);
                }
                if (item.settings.once) {
                    this.observer.unobserve(element);
                }
                return;
            }
            if (!item.settings.once && (item.settings.mirror || this.isBelowObserverRoot(entry))) {
                if (item.animated) {
                    item.animated = false;
                    this.animateOut(element);
                }
            }
        });
    }

    /**
     * Whether an observer entry has left below or to the right of its root.
     *
     * @param {IntersectionObserverEntry} entry
     * @returns {boolean}
     */
    isBelowObserverRoot(entry) {
        const root = entry.rootBounds;
        if (root === null) {
            return entry.boundingClientRect.top >= window.innerHeight || entry.boundingClientRect.left >= window.innerWidth;
        }
        return entry.boundingClientRect.top >= root.bottom || entry.boundingClientRect.left >= root.right;
    }

    /**
     * Normalize the observer root margin: numbers are pixels, a single px or
     * % value is applied as bottom inset, margin shorthands pass through
     * unchanged.
     *
     * @param {string|number} value
     * @returns {string}
     */
    normalizeRootMargin(value) {
        const margin = (typeof value === 'number' ? value + 'px' : String(value)).trim();
        if (margin === '') {
            return '0px';
        }
        if (/^-?\d+(\.\d+)?(px|%)$/.test(margin)) {
            return '0px 0px ' + margin + ' 0px';
        }
        return margin;
    }

    /**
     * Stop all listeners and observers.
     */
    destroy() {
        this.active = false;
        window.removeEventListener('scroll', this.onScroll);
        window.removeEventListener('resize', this.onResize);
        window.removeEventListener('orientationchange', this.onResize);
        if (this.frame !== null) {
            window.cancelAnimationFrame(this.frame);
            this.frame = null;
        }
        if (this.resizeObserver !== null) {
            this.resizeObserver.disconnect();
            this.resizeObserver = null;
        }
        if (this.domObserver !== null) {
            this.domObserver.disconnect();
            this.domObserver = null;
        }
        if (this.observer !== null) {
            this.observer.disconnect();
            this.observer = null;
        }
        this.items = new Map();
        this.hoverElements.forEach((handlers, element) => {
            element.removeEventListener('mouseenter', handlers.enter);
            element.removeEventListener('mouseleave', handlers.leave);
        });
        this.hoverElements.clear();
    }

    /**
     * Layout position of an element in the document: the sum of
     * the offsetTop chain minus scrolled containers. Transforms are
     * ignored, so animation start states never shift the trigger point.
     *
     * @param {HTMLElement} element
     * @returns {number}
     */
    static layoutTop(element) {
        let top = 0;
        let node = element;
        while (node && typeof node.offsetTop === 'number') {
            top += node.offsetTop - (node.tagName !== 'BODY' ? node.scrollTop : 0);
            node = node.offsetParent;
        }
        return top;
    }

    /**
     * Return a CSS timing function; other values are passed through unchanged.
     *
     * @param {string} name
     * @returns {string}
     */
    static easing(name) {
        return Object.prototype.hasOwnProperty.call(AvalynxAnimate.easings, name) ? AvalynxAnimate.easings[name] : name;
    }

    /**
     * Anchor placement as [share of the element height, share of the
     * viewport height]; unknown names fall back to 'top-bottom'.
     *
     * @param {string} name
     * @returns {number[]}
     */
    static placement(name) {
        return Object.prototype.hasOwnProperty.call(AvalynxAnimate.anchorPlacements, name) ? AvalynxAnimate.anchorPlacements[name] : AvalynxAnimate.anchorPlacements['top-bottom'];
    }

    /**
     * Initialize one global AvalynxAnimate instance.
     *
     * @param {object} options
     * @returns {AvalynxAnimate}
     */
    static init(options = {}) {
        if (AvalynxAnimate.instance === null) {
            AvalynxAnimate.instance = new AvalynxAnimate('[data-avalynx-animate]', options);
        }
        return AvalynxAnimate.instance;
    }

    /**
     * Refresh the global instance.
     */
    static refresh() {
        if (AvalynxAnimate.instance !== null) {
            AvalynxAnimate.instance.refresh();
        }
    }

}

AvalynxAnimate.instance = null;

/* Named easing functions. */
AvalynxAnimate.easings = {
    'ease-in-back': 'cubic-bezier(0.6, -0.28, 0.735, 0.045)',
    'ease-out-back': 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
    'ease-in-out-back': 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
    'ease-in-sine': 'cubic-bezier(0.47, 0, 0.745, 0.715)',
    'ease-out-sine': 'cubic-bezier(0.39, 0.575, 0.565, 1)',
    'ease-in-out-sine': 'cubic-bezier(0.445, 0.05, 0.55, 0.95)',
    'ease-in-quad': 'cubic-bezier(0.55, 0.085, 0.68, 0.53)',
    'ease-out-quad': 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
    'ease-in-out-quad': 'cubic-bezier(0.455, 0.03, 0.515, 0.955)',
    'ease-in-cubic': 'cubic-bezier(0.55, 0.085, 0.68, 0.53)',
    'ease-out-cubic': 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
    'ease-in-out-cubic': 'cubic-bezier(0.455, 0.03, 0.515, 0.955)',
    'ease-in-quart': 'cubic-bezier(0.55, 0.085, 0.68, 0.53)',
    'ease-out-quart': 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
    'ease-in-out-quart': 'cubic-bezier(0.455, 0.03, 0.515, 0.955)'
};

/* Anchor placements: <element part>-<viewport line> as
   [share of the element height, share of the viewport height]. */
AvalynxAnimate.anchorPlacements = {
    'top-bottom': [0, 0],
    'center-bottom': [0.5, 0],
    'bottom-bottom': [1, 0],
    'top-center': [0, 0.5],
    'center-center': [0.5, 0.5],
    'bottom-center': [1, 0.5],
    'top-top': [0, 1],
    'center-top': [0.5, 1],
    'bottom-top': [1, 1]
};

/* istanbul ignore next */
if (typeof window !== 'undefined') {
    window.AvalynxAnimate = AvalynxAnimate;
}

/* istanbul ignore next */
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AvalynxAnimate;
}
