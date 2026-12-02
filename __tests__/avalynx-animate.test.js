/**
 * AvalynxAnimate Jest Tests
 * Comprehensive test suite for all important functionality
 */

const AvalynxAnimate = require('../src/js/avalynx-animate.js');
const fs = require('fs');
const path = require('path');

describe('AvalynxAnimate', () => {
    let animate;
    let frames;
    let resizeObserverInstances;
    let domObserverInstances;
    let intersectionObserverInstances;
    let matchMediaImplementation;

    const flushFrames = () => {
        while (frames.length > 0) {
            frames.shift().callback();
        }
    };

    const setViewport = (height, documentHeight) => {
        Object.defineProperty(window, 'innerHeight', { value: height, configurable: true, writable: true });
        Object.defineProperty(document.documentElement, 'scrollHeight', { value: documentHeight, configurable: true });
    };

    const place = (element, top, height) => {
        Object.defineProperty(element, 'offsetTop', { value: top, configurable: true });
        Object.defineProperty(element, 'offsetHeight', { value: height, configurable: true });
        return element;
    };

    const scrollTo = (y) => {
        Object.defineProperty(window, 'scrollY', { value: y, configurable: true, writable: true });
        window.dispatchEvent(new Event('scroll'));
        flushFrames();
    };

    const isIn = (element) => element.classList.contains('avalynx-animate-in');

    beforeEach(() => {
        document.body.innerHTML = '';
        document.documentElement.classList.remove('avalynx-animate-disabled');
        setViewport(800, 0);
        Object.defineProperty(window, 'scrollY', { value: 0, configurable: true, writable: true });
        resizeObserverInstances = [];
        domObserverInstances = [];
        intersectionObserverInstances = [];

        frames = [];
        let frameId = 0;
        window.requestAnimationFrame = jest.fn((callback) => {
            frameId += 1;
            frames.push({ id: frameId, callback: callback });
            return frameId;
        });
        window.cancelAnimationFrame = jest.fn((id) => {
            frames = frames.filter((frame) => frame.id !== id);
        });

        class ResizeObserverMock {
            constructor(callback) {
                this.callback = callback;
                this.targets = [];
                this.disconnected = false;
                resizeObserverInstances.push(this);
            }
            observe(target) {
                this.targets.push(target);
            }
            disconnect() {
                this.disconnected = true;
            }
        }
        global.ResizeObserver = ResizeObserverMock;

        class MutationObserverMock {
            constructor(callback) {
                this.callback = callback;
                this.disconnected = false;
                domObserverInstances.push(this);
            }
            observe() {}
            disconnect() {
                this.disconnected = true;
            }
        }
        global.MutationObserver = MutationObserverMock;

        class IntersectionObserverMock {
            constructor(callback, options) {
                this.callback = callback;
                this.options = options;
                this.targets = [];
                this.disconnected = false;
                intersectionObserverInstances.push(this);
            }
            observe(target) {
                if (!this.targets.includes(target)) {
                    this.targets.push(target);
                }
            }
            unobserve(target) {
                this.targets = this.targets.filter((item) => item !== target);
            }
            disconnect() {
                this.disconnected = true;
                this.targets = [];
            }
        }
        global.IntersectionObserver = IntersectionObserverMock;

        matchMediaImplementation = (query) => ({ matches: false, media: query });
        window.matchMedia = jest.fn().mockImplementation((query) => matchMediaImplementation(query));

        AvalynxAnimate.instance = null;
        animate = null;
    });

    afterEach(() => {
        if (animate) {
            animate.destroy();
        }
        if (AvalynxAnimate.instance) {
            AvalynxAnimate.instance.destroy();
        }
        delete global.ResizeObserver;
        delete global.MutationObserver;
        delete global.IntersectionObserver;
    });

    describe('Constructor', () => {
        test('should initialize with default selector when none provided', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = new AvalynxAnimate();
            expect(animate.selector).toBe('[data-avalynx-animate]');
        });

        test('should initialize with custom selector', () => {
            document.body.innerHTML = '<div class="my-anim"></div>';
            animate = new AvalynxAnimate('.my-anim');
            expect(animate.selector).toBe('.my-anim');
        });

        test('should apply the default options', () => {
            animate = new AvalynxAnimate();
            expect(animate.options.trigger).toBe('scroll');
            expect(animate.options.rootMargin).toBe('0px');
            expect(animate.options.duration).toBe(400);
            expect(animate.options.delay).toBe(0);
            expect(animate.options.easing).toBe('ease');
            expect(animate.options.offset).toBe(120);
            expect(animate.options.anchorPlacement).toBe('top-bottom');
            expect(animate.options.once).toBe(false);
            expect(animate.options.mirror).toBe(false);
            expect(animate.options.disable).toBe(false);
            expect(animate.options.respectReducedMotion).toBe(true);
            expect(animate.options.observeDom).toBe(false);
            expect(animate.options.onAnimate).toBeNull();
        });

        test('should override options', () => {
            animate = new AvalynxAnimate(null, { duration: 800, delay: 250, once: true, offset: 50, easing: 'linear', anchorPlacement: 'center-center' });
            expect(animate.options.duration).toBe(800);
            expect(animate.options.delay).toBe(250);
            expect(animate.options.once).toBe(true);
            expect(animate.options.offset).toBe(50);
            expect(animate.options.easing).toBe('linear');
            expect(animate.options.anchorPlacement).toBe('center-center');
        });

        test('should tolerate null options', () => {
            animate = new AvalynxAnimate(null, null);
            expect(animate.options.duration).toBe(400);
        });

        test('should normalize explicitly undefined options to the defaults', () => {
            animate = new AvalynxAnimate(null, { duration: undefined, offset: undefined, once: undefined, easing: undefined });
            expect(animate.options.duration).toBe(400);
            expect(animate.options.offset).toBe(120);
            expect(animate.options.once).toBe(false);
            expect(animate.options.easing).toBe('ease');
        });
    });

    describe('Element preparation', () => {
        test('should add animation class and CSS variables', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = new AvalynxAnimate();
            const element = document.querySelector('div');
            expect(element.classList.contains('avalynx-animate-fade-up')).toBe(true);
            expect(element.style.getPropertyValue('--avalynx-animate-duration')).toBe('400ms');
            expect(element.style.getPropertyValue('--avalynx-animate-delay')).toBe('0ms');
            expect(element.style.getPropertyValue('--avalynx-animate-easing')).toBe('ease');
        });

        test('should flush the prepared start state without transitions', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const originalGetComputedStyle = window.getComputedStyle;
            const getComputedStyleSpy = jest.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
                expect(element.classList.contains('avalynx-animate-prepare')).toBe(true);
                return originalGetComputedStyle.call(window, element);
            });

            try {
                animate = new AvalynxAnimate();

                const element = document.querySelector('div');
                expect(getComputedStyleSpy).toHaveBeenCalledWith(element);
                expect(element.classList.contains('avalynx-animate-prepare')).toBe(false);
            } finally {
                getComputedStyleSpy.mockRestore();
            }
        });

        test('should ignore elements outside the animation namespace', () => {
            document.body.innerHTML = '<div data-animation="fade-up"></div>';
            animate = new AvalynxAnimate();
            expect(document.querySelector('div').className).toBe('');
        });

        test('should read namespaced animation attributes', () => {
            document.body.innerHTML = '<div data-avalynx-animate="zoom-in" data-avalynx-animate-duration="900" data-avalynx-animate-delay="150" data-avalynx-animate-easing="ease-in"></div>';
            animate = new AvalynxAnimate();
            const element = document.querySelector('div');
            expect(element.classList.contains('avalynx-animate-zoom-in')).toBe(true);
            expect(element.style.getPropertyValue('--avalynx-animate-duration')).toBe('900ms');
            expect(element.style.getPropertyValue('--avalynx-animate-delay')).toBe('150ms');
            expect(element.style.getPropertyValue('--avalynx-animate-easing')).toBe('ease-in');
        });

        test.each([
            ['ease-in-back', 'cubic-bezier(0.6, -0.28, 0.735, 0.045)'],
            ['ease-out-back', 'cubic-bezier(0.175, 0.885, 0.32, 1.275)'],
            ['ease-in-out-sine', 'cubic-bezier(0.445, 0.05, 0.55, 0.95)'],
            ['ease-out-quart', 'cubic-bezier(0.25, 0.46, 0.45, 0.94)']
        ])('should translate the named easing %s', (name, timing) => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-easing="' + name + '"></div>';
            animate = new AvalynxAnimate();
            expect(document.querySelector('div').style.getPropertyValue('--avalynx-animate-easing')).toBe(timing);
        });

        test('should translate a global named easing', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = new AvalynxAnimate(null, { easing: 'ease-out-quad' });
            expect(document.querySelector('div').style.getPropertyValue('--avalynx-animate-easing')).toBe('cubic-bezier(0.25, 0.46, 0.45, 0.94)');
        });

        test('should pass custom timing functions and inherited object keys through', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-easing="cubic-bezier(0.1, 0.2, 0.3, 0.4)"></div>'
                + '<div data-avalynx-animate="fade-up" data-avalynx-animate-easing="constructor"></div>';
            animate = new AvalynxAnimate();
            const elements = document.querySelectorAll('div');
            expect(elements[0].style.getPropertyValue('--avalynx-animate-easing')).toBe('cubic-bezier(0.1, 0.2, 0.3, 0.4)');
            expect(elements[1].style.getPropertyValue('--avalynx-animate-easing')).toBe('constructor');
        });

        test('should skip elements without animation name', () => {
            document.body.innerHTML = '<div data-avalynx-animate=""></div>';
            animate = new AvalynxAnimate();
            expect(document.querySelector('div').className).toBe('');
        });
    });

    describe('Trigger points', () => {
        beforeEach(() => {
            setViewport(800, 5000);
        });

        test('should animate when the element top plus 120px offset enters the viewport', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const element = place(document.querySelector('div'), 1500, 300);
            animate = new AvalynxAnimate();
            expect(isIn(element)).toBe(false);
            scrollTo(819);
            expect(isIn(element)).toBe(false);
            scrollTo(820);
            expect(isIn(element)).toBe(true);
        });

        test('should animate elements within reach immediately on init', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div><div data-avalynx-animate="fade-up"></div>';
            const elements = document.querySelectorAll('div');
            place(elements[0], 600, 100);
            place(elements[1], 700, 100);
            animate = new AvalynxAnimate();
            expect(isIn(elements[0])).toBe(true);
            expect(isIn(elements[1])).toBe(false);
        });

        test('should sum the offsetTop chain and subtract scrolled containers except the body', () => {
            const body = { offsetTop: 10, scrollTop: 999, tagName: 'BODY', offsetParent: null };
            const wrapper = { offsetTop: 1000, scrollTop: 100, tagName: 'DIV', offsetParent: body };
            const element = { offsetTop: 500, scrollTop: 0, tagName: 'DIV', offsetParent: wrapper };
            expect(AvalynxAnimate.layoutTop(element)).toBe(1410);
        });

        test('should treat elements without layout box (SVG) as top 0', () => {
            document.body.innerHTML = '<svg data-avalynx-animate="fade-up"></svg>';
            animate = new AvalynxAnimate();
            expect(AvalynxAnimate.layoutTop(document.querySelector('svg'))).toBe(0);
            expect(isIn(document.querySelector('svg'))).toBe(true);
        });

        test('should use the element offset attribute instead of the global offset', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-offset="300"></div><div data-avalynx-animate="fade-up" data-avalynx-animate-offset="0"></div>';
            const elements = document.querySelectorAll('div');
            place(elements[0], 1500, 100);
            place(elements[1], 1500, 100);
            animate = new AvalynxAnimate();
            scrollTo(700);
            expect(isIn(elements[0])).toBe(false);
            expect(isIn(elements[1])).toBe(true);
            scrollTo(1000);
            expect(isIn(elements[0])).toBe(true);
        });

        test('should accept a custom global offset in pixels', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const element = place(document.querySelector('div'), 1500, 100);
            animate = new AvalynxAnimate(null, { offset: '50px' });
            scrollTo(749);
            expect(isIn(element)).toBe(false);
            scrollTo(750);
            expect(isIn(element)).toBe(true);
        });

        test('should ignore an invalid global offset', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const element = place(document.querySelector('div'), 1500, 100);
            animate = new AvalynxAnimate(null, { offset: 'foo' });
            scrollTo(699);
            expect(isIn(element)).toBe(false);
            scrollTo(700);
            expect(isIn(element)).toBe(true);
        });

        test.each([
            ['top-bottom', 700],
            ['center-bottom', 850],
            ['bottom-bottom', 1000],
            ['top-center', 1100],
            ['center-center', 1250],
            ['bottom-center', 1400],
            ['top-top', 1500],
            ['center-top', 1650],
            ['bottom-top', 1800]
        ])('should trigger the anchor placement %s', (placement, trigger) => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-anchor-placement="' + placement + '"></div>';
            const element = place(document.querySelector('div'), 1500, 300);
            animate = new AvalynxAnimate();
            scrollTo(trigger - 1);
            expect(isIn(element)).toBe(false);
            scrollTo(trigger);
            expect(isIn(element)).toBe(true);
        });

        test('should keep the global offset with a global anchor placement', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const element = place(document.querySelector('div'), 1500, 300);
            animate = new AvalynxAnimate(null, { anchorPlacement: 'center-center' });
            scrollTo(1369);
            expect(isIn(element)).toBe(false);
            scrollTo(1370);
            expect(isIn(element)).toBe(true);
        });

        test('should fall back to top-bottom for unknown anchor placements', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-anchor-placement="sideways"></div>';
            const element = place(document.querySelector('div'), 1500, 300);
            animate = new AvalynxAnimate();
            scrollTo(699);
            expect(isIn(element)).toBe(false);
            scrollTo(700);
            expect(isIn(element)).toBe(true);
        });

        test('should trigger on the position of an anchor element', () => {
            document.body.innerHTML = '<div id="trigger"></div><div data-avalynx-animate="fade-up" data-avalynx-animate-anchor="#trigger"></div>';
            place(document.getElementById('trigger'), 2000, 100);
            const element = place(document.querySelector('[data-avalynx-animate]'), 500, 100);
            animate = new AvalynxAnimate();
            expect(isIn(element)).toBe(false);
            scrollTo(1319);
            expect(isIn(element)).toBe(false);
            scrollTo(1320);
            expect(isIn(element)).toBe(true);
        });

        test('should fall back to the element itself for missing or invalid anchors', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-anchor="#missing"></div><div data-avalynx-animate="fade-up" data-avalynx-animate-anchor="[invalid"></div>';
            const elements = document.querySelectorAll('div');
            place(elements[0], 1500, 100);
            place(elements[1], 1500, 100);
            animate = new AvalynxAnimate();
            scrollTo(819);
            expect(isIn(elements[0])).toBe(false);
            expect(isIn(elements[1])).toBe(false);
            scrollTo(820);
            expect(isIn(elements[0])).toBe(true);
            expect(isIn(elements[1])).toBe(true);
        });

        test('should cap the trigger point at the end of the document', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const element = place(document.querySelector('div'), 4900, 100);
            animate = new AvalynxAnimate();
            scrollTo(4199);
            expect(isIn(element)).toBe(false);
            scrollTo(4200);
            expect(isIn(element)).toBe(true);
        });

        test('should animate everything immediately when the document does not scroll', () => {
            setViewport(800, 600);
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const element = place(document.querySelector('div'), 700, 100);
            animate = new AvalynxAnimate();
            expect(isIn(element)).toBe(true);
        });
    });

    describe('Observer trigger', () => {
        test('should use the observer and normalize a single root margin', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-trigger="observer"></div>';
            const element = document.querySelector('div');
            animate = new AvalynxAnimate(null, { rootMargin: '-20%' });
            const observer = intersectionObserverInstances[0];
            expect(animate.items.get(element).settings.trigger).toBe('observer');
            expect(animate.items.get(element).positions).toBeNull();
            expect(observer.options).toEqual({ rootMargin: '0px 0px -20% 0px', threshold: 0 });
            expect(observer.targets).toContain(element);
            observer.callback([{ target: element, isIntersecting: true, rootBounds: { top: 0, bottom: 800, left: 0, right: 1000 }, boundingClientRect: { top: 600, left: 0 } }]);
            expect(isIn(element)).toBe(true);
        });

        test('should apply the global trigger and fall back for unknown trigger values', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = new AvalynxAnimate(null, { trigger: 'observer' });
            expect(animate.items.get(document.querySelector('div')).settings.trigger).toBe('observer');
            animate.destroy();
            animate = new AvalynxAnimate(null, { trigger: 'unknown' });
            expect(animate.items.get(document.querySelector('div')).settings.trigger).toBe('scroll');
        });

        test('should normalize blank and full root margin values', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-trigger="observer"></div>';
            animate = new AvalynxAnimate(null, { rootMargin: ' ' });
            expect(intersectionObserverInstances[0].options.rootMargin).toBe('0px');
            animate.destroy();
            animate = new AvalynxAnimate(null, { rootMargin: '1px 2px 3px 4px' });
            expect(intersectionObserverInstances[1].options.rootMargin).toBe('1px 2px 3px 4px');
        });

        test('should treat numeric root margins as pixels and pass other units through', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-trigger="observer"></div>';
            animate = new AvalynxAnimate(null, { rootMargin: -100 });
            expect(intersectionObserverInstances[0].options.rootMargin).toBe('0px 0px -100px 0px');
            expect(animate.normalizeRootMargin('10vh')).toBe('10vh');
        });

        test('should show elements immediately when the observer rejects the root margin', () => {
            global.IntersectionObserver = class {
                constructor() {
                    throw new SyntaxError('rootMargin must be specified in pixels or percent');
                }
            };
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-trigger="observer"></div>';
            animate = new AvalynxAnimate(null, { rootMargin: '10vh' });
            expect(animate.observer).toBeNull();
            expect(isIn(document.querySelector('div'))).toBe(true);
        });

        test('should unobserve once-only elements after they enter', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-trigger="observer" data-avalynx-animate-once="true"></div>';
            const element = document.querySelector('div');
            animate = new AvalynxAnimate();
            const observer = intersectionObserverInstances[0];
            observer.callback([{ target: element, isIntersecting: true, rootBounds: { top: 0, bottom: 800, left: 0, right: 1000 }, boundingClientRect: { top: 600, left: 0 } }]);
            observer.callback([{ target: element, isIntersecting: false, rootBounds: { top: 0, bottom: 800, left: 0, right: 1000 }, boundingClientRect: { top: 810, left: 0 } }]);
            expect(isIn(element)).toBe(true);
            expect(observer.targets).not.toContain(element);
        });

        test('should animate out below the root and mirror on any exit', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-trigger="observer"></div><div data-avalynx-animate="fade-up" data-avalynx-animate-trigger="observer" data-avalynx-animate-mirror="true"></div>';
            const elements = document.querySelectorAll('div');
            animate = new AvalynxAnimate();
            const observer = intersectionObserverInstances[0];
            const rootBounds = { top: 0, bottom: 800, left: 0, right: 1000 };
            elements.forEach((element) => observer.callback([{ target: element, isIntersecting: true, rootBounds, boundingClientRect: { top: 600, left: 0 } }]));
            observer.callback([{ target: elements[0], isIntersecting: true, rootBounds, boundingClientRect: { top: 600, left: 0 } }]);
            observer.callback([{ target: elements[0], isIntersecting: false, rootBounds, boundingClientRect: { top: -100, left: 0 } }]);
            observer.callback([{ target: elements[1], isIntersecting: false, rootBounds, boundingClientRect: { top: -100, left: 0 } }]);
            expect(isIn(elements[0])).toBe(true);
            expect(isIn(elements[1])).toBe(false);
            observer.callback([{ target: elements[0], isIntersecting: false, rootBounds, boundingClientRect: { top: 810, left: 0 } }]);
            observer.callback([{ target: elements[0], isIntersecting: false, rootBounds, boundingClientRect: { top: 810, left: 0 } }]);
            expect(isIn(elements[0])).toBe(false);
        });

        test('should use the viewport when the observer root bounds are unavailable', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-trigger="observer"></div>';
            const element = document.querySelector('div');
            animate = new AvalynxAnimate();
            const observer = intersectionObserverInstances[0];
            observer.callback([{ target: element, isIntersecting: true, rootBounds: null, boundingClientRect: { top: 600, left: 0 } }]);
            observer.callback([{ target: element, isIntersecting: false, rootBounds: null, boundingClientRect: { top: 801, left: 0 } }]);
            expect(isIn(element)).toBe(false);
            observer.callback([{ target: element, isIntersecting: true, rootBounds: null, boundingClientRect: { top: 600, left: 0 } }]);
            observer.callback([{ target: element, isIntersecting: false, rootBounds: null, boundingClientRect: { top: 600, left: 2000 } }]);
            expect(isIn(element)).toBe(false);
        });

        test('should show non-animated elements immediately without IntersectionObserver', () => {
            delete global.IntersectionObserver;
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-trigger="observer"></div><div class="avalynx-animate-in" data-avalynx-animate="fade-up" data-avalynx-animate-trigger="observer"></div>';
            animate = new AvalynxAnimate();
            const elements = document.querySelectorAll('div');
            expect(isIn(elements[0])).toBe(true);
            expect(isIn(elements[1])).toBe(true);
            const detached = document.createElement('div');
            animate.observe(detached);
        });

        test('should ignore intersection entries for unknown or non-observer items', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const element = document.querySelector('div');
            animate = new AvalynxAnimate();
            animate.handleIntersections([{ target: element, isIntersecting: true }]);
            expect(isIn(element)).toBe(true);
            element.classList.remove('avalynx-animate-in');
            animate.items.delete(element);
            animate.handleIntersections([{ target: element, isIntersecting: true }]);
            expect(isIn(element)).toBe(false);
        });

        test('should unobserve elements removed or changed to scroll mode and disconnect on destroy', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-trigger="observer"></div>';
            const element = document.querySelector('div');
            animate = new AvalynxAnimate();
            const observer = intersectionObserverInstances[0];
            element.setAttribute('data-avalynx-animate-trigger', 'scroll');
            animate.refresh();
            expect(observer.targets).not.toContain(element);
            element.setAttribute('data-avalynx-animate-trigger', 'observer');
            animate.refresh();
            expect(observer.targets).toContain(element);
            animate.destroy();
            expect(observer.disconnected).toBe(true);
        });
    });

    describe('Scrolling', () => {
        beforeEach(() => {
            setViewport(800, 5000);
        });

        test('should animate out again when scrolling back above the trigger point', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const element = place(document.querySelector('div'), 1500, 300);
            animate = new AvalynxAnimate();
            scrollTo(900);
            expect(isIn(element)).toBe(true);
            scrollTo(819);
            expect(isIn(element)).toBe(false);
            scrollTo(820);
            expect(isIn(element)).toBe(true);
        });

        test('should keep elements visible with once: true', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const element = place(document.querySelector('div'), 1500, 300);
            animate = new AvalynxAnimate(null, { once: true });
            scrollTo(900);
            scrollTo(0);
            expect(isIn(element)).toBe(true);
        });

        test('should respect data-avalynx-animate-once="true" against the global default', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-once="true"></div>';
            const element = place(document.querySelector('div'), 1500, 300);
            animate = new AvalynxAnimate();
            scrollTo(900);
            scrollTo(0);
            expect(isIn(element)).toBe(true);
        });

        test('should respect data-avalynx-animate-once="false" against a global once: true', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-once="false"></div>';
            const element = place(document.querySelector('div'), 1500, 300);
            animate = new AvalynxAnimate(null, { once: true });
            scrollTo(900);
            scrollTo(0);
            expect(isIn(element)).toBe(false);
        });

        test('should animate out after scrolling past with mirror', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const element = place(document.querySelector('div'), 1500, 300);
            animate = new AvalynxAnimate(null, { mirror: true });
            scrollTo(900);
            expect(isIn(element)).toBe(true);
            scrollTo(1680);
            expect(isIn(element)).toBe(true);
            scrollTo(1681);
            expect(isIn(element)).toBe(false);
            scrollTo(1000);
            expect(isIn(element)).toBe(true);
        });

        test('should not mirror a small element out before half of it has been scrolled past', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-mirror="true"></div>';
            const element = place(document.querySelector('div'), 1500, 100);
            animate = new AvalynxAnimate();
            scrollTo(1550);
            expect(isIn(element)).toBe(true);
            scrollTo(1551);
            expect(isIn(element)).toBe(false);
        });

        test('should ignore mirror with once: true', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const element = place(document.querySelector('div'), 1500, 300);
            animate = new AvalynxAnimate(null, { once: true, mirror: true });
            scrollTo(900);
            scrollTo(3000);
            expect(isIn(element)).toBe(true);
        });

        test('should call onAnimate on every animate-in', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const element = place(document.querySelector('div'), 1500, 300);
            const onAnimate = jest.fn();
            animate = new AvalynxAnimate(null, { onAnimate });
            scrollTo(900);
            scrollTo(0);
            expect(onAnimate).toHaveBeenCalledTimes(1);
            scrollTo(900);
            expect(onAnimate).toHaveBeenCalledTimes(2);
            expect(onAnimate).toHaveBeenCalledWith(element);
        });

        test('should coalesce scroll events into one update per frame', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = new AvalynxAnimate();
            window.requestAnimationFrame.mockClear();
            window.dispatchEvent(new Event('scroll'));
            window.dispatchEvent(new Event('scroll'));
            window.dispatchEvent(new Event('scroll'));
            expect(window.requestAnimationFrame).toHaveBeenCalledTimes(1);
            flushFrames();
        });

        test('should not recalculate trigger points on plain scroll events', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = new AvalynxAnimate();
            const spy = jest.spyOn(animate, 'calculate');
            scrollTo(100);
            expect(spy).not.toHaveBeenCalled();
        });
    });

    describe('Recalculation', () => {
        beforeEach(() => {
            setViewport(800, 5000);
        });

        test.each(['resize', 'orientationchange'])('should recalculate trigger points on %s', (eventName) => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const element = place(document.querySelector('div'), 1500, 300);
            animate = new AvalynxAnimate();
            scrollTo(820);
            expect(isIn(element)).toBe(true);
            place(element, 2000, 300);
            window.dispatchEvent(new Event(eventName));
            flushFrames();
            expect(isIn(element)).toBe(false);
        });

        test('should recalculate trigger points when the document layout changes', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const element = place(document.querySelector('div'), 1500, 300);
            animate = new AvalynxAnimate();
            expect(resizeObserverInstances[0].targets).toContain(document.body);
            scrollTo(820);
            place(element, 2000, 300);
            resizeObserverInstances[0].callback([]);
            flushFrames();
            expect(isIn(element)).toBe(false);
        });

        test('should work without ResizeObserver support', () => {
            delete global.ResizeObserver;
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = new AvalynxAnimate();
            expect(animate.resizeObserver).toBeNull();
            expect(isIn(document.querySelector('div'))).toBe(true);
        });
    });

    describe('Disabled states', () => {
        test('should show elements immediately when disabled', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            matchMediaImplementation = () => ({ matches: true, media: '' });
            animate = new AvalynxAnimate();
            const element = document.querySelector('div');
            expect(document.documentElement.classList.contains('avalynx-animate-disabled')).toBe(true);
            expect(isIn(element)).toBe(true);
            expect(animate.active).toBe(false);
            window.dispatchEvent(new Event('scroll'));
            expect(window.requestAnimationFrame).not.toHaveBeenCalled();
        });

        test('should skip elements without animation name when disabled', () => {
            document.body.innerHTML = '<div data-avalynx-animate=""></div>';
            matchMediaImplementation = () => ({ matches: true, media: '' });
            animate = new AvalynxAnimate();
            expect(document.querySelector('div').className).toBe('');
        });

        test('should disable entirely with disable: true', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = new AvalynxAnimate(null, { disable: true });
            expect(isIn(document.querySelector('div'))).toBe(true);
            expect(animate.active).toBe(false);
        });

        test('should disable on mobile with disable: "mobile"', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            matchMediaImplementation = (query) => ({ matches: query.includes('max-width'), media: query });
            animate = new AvalynxAnimate(null, { disable: 'mobile' });
            expect(isIn(document.querySelector('div'))).toBe(true);
            expect(animate.active).toBe(false);
        });

        test('should ignore disable: "mobile" on desktop', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            matchMediaImplementation = (query) => ({ matches: query.includes('prefers-reduced-motion'), media: query });
            animate = new AvalynxAnimate(null, { disable: 'mobile', respectReducedMotion: false });
            expect(animate.active).toBe(true);
        });

        test('should still respect reduced motion with disable: "mobile" on desktop', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            matchMediaImplementation = (query) => ({ matches: query.includes('prefers-reduced-motion'), media: query });
            animate = new AvalynxAnimate(null, { disable: 'mobile' });
            expect(animate.active).toBe(false);
        });

        test('should disable when the disable function returns true', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = new AvalynxAnimate(null, { disable: () => true });
            expect(animate.active).toBe(false);
            expect(isIn(document.querySelector('div'))).toBe(true);
        });

        test('should stay enabled when the disable function returns false', () => {
            animate = new AvalynxAnimate(null, { disable: () => false });
            expect(animate.active).toBe(true);
        });

        test('should ignore reduced motion when respectReducedMotion is false', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            matchMediaImplementation = () => ({ matches: true, media: '' });
            animate = new AvalynxAnimate(null, { respectReducedMotion: false });
            expect(animate.active).toBe(true);
            expect(document.documentElement.classList.contains('avalynx-animate-disabled')).toBe(false);
        });
    });

    describe('refresh()', () => {
        test('should pick up elements added after init', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = new AvalynxAnimate();
            const element2 = document.createElement('div');
            element2.setAttribute('data-avalynx-animate', 'fade-down');
            document.body.appendChild(element2);
            animate.refresh();
            expect(element2.classList.contains('avalynx-animate-fade-down')).toBe(true);
            expect(isIn(element2)).toBe(true);
            expect(animate.items.size).toBe(2);
        });

        test('should re-init after destroy()', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = new AvalynxAnimate();
            animate.destroy();
            animate.refresh();
            expect(animate.active).toBe(true);
            expect(animate.items.size).toBe(1);
        });

        test('should skip elements without animation name on refresh', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div><div data-avalynx-animate=""></div>';
            animate = new AvalynxAnimate();
            animate.refresh();
            expect(animate.items.size).toBe(1);
        });

        test('should forget elements removed from the document', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = new AvalynxAnimate();
            document.querySelector('div').remove();
            animate.refresh();
            expect(animate.items.size).toBe(0);
        });

        test('should keep the animated state of known elements', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const onAnimate = jest.fn();
            animate = new AvalynxAnimate(null, { onAnimate });
            animate.refresh();
            animate.refresh();
            expect(onAnimate).toHaveBeenCalledTimes(1);
        });

        test('should prepare an element again when its animation changed', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = new AvalynxAnimate();
            const element = document.querySelector('div');
            element.setAttribute('data-avalynx-animate', 'zoom-in');
            animate.refresh();
            expect(element.classList.contains('avalynx-animate-zoom-in')).toBe(true);
        });

        test('should take over an avalynx-animate-in class set before init', () => {
            setViewport(800, 5000);
            document.body.innerHTML = '<div class="avalynx-animate-in" data-avalynx-animate="fade-up"></div>';
            const element = place(document.querySelector('div'), 1500, 300);
            const onAnimate = jest.fn();
            animate = new AvalynxAnimate(null, { once: true, onAnimate });
            expect(isIn(element)).toBe(true);
            expect(onAnimate).not.toHaveBeenCalled();
        });
    });

    describe('observeDom', () => {
        test('should refresh when matching elements are added', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = new AvalynxAnimate(null, { observeDom: true });
            expect(domObserverInstances.length).toBe(1);

            const element = document.createElement('div');
            element.setAttribute('data-avalynx-animate', 'pop');
            document.body.appendChild(element);
            domObserverInstances[0].callback([{ addedNodes: [element], removedNodes: [] }]);
            expect(element.classList.contains('avalynx-animate-pop')).toBe(true);
            expect(isIn(element)).toBe(true);
            expect(animate.items.size).toBe(2);
        });

        test('should find matching elements inside added subtrees', () => {
            animate = new AvalynxAnimate(null, { observeDom: true });
            const wrapper = document.createElement('div');
            const inner = document.createElement('span');
            inner.setAttribute('data-avalynx-animate', 'fade');
            wrapper.appendChild(inner);
            document.body.appendChild(wrapper);
            domObserverInstances[0].callback([{ addedNodes: [wrapper], removedNodes: [] }]);
            expect(inner.classList.contains('avalynx-animate-fade')).toBe(true);
        });

        test('should refresh when matching elements are removed', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = new AvalynxAnimate(null, { observeDom: true });
            const element = document.querySelector('div');
            element.remove();
            domObserverInstances[0].callback([{ addedNodes: [], removedNodes: [element] }]);
            expect(animate.items.size).toBe(0);
        });

        test('should ignore non-element nodes', () => {
            animate = new AvalynxAnimate(null, { observeDom: true });
            const spy = jest.spyOn(animate, 'refresh');
            domObserverInstances[0].callback([{ addedNodes: [document.createTextNode('x')], removedNodes: [] }]);
            expect(spy).not.toHaveBeenCalled();
        });

        test('should ignore unrelated elements', () => {
            animate = new AvalynxAnimate(null, { observeDom: true });
            const spy = jest.spyOn(animate, 'refresh');
            domObserverInstances[0].callback([{ addedNodes: [document.createElement('p')], removedNodes: [] }]);
            expect(spy).not.toHaveBeenCalled();
        });

        test('should work without MutationObserver support', () => {
            delete global.MutationObserver;
            animate = new AvalynxAnimate(null, { observeDom: true });
            expect(animate.domObserver).toBeNull();
            expect(animate.active).toBe(true);
        });
    });

    describe('Hover animations', () => {
        test('should add the hover class on mouseenter and remove it on mouseleave', () => {
            document.body.innerHTML = '<div data-avalynx-animate-hover="shake"></div>';
            animate = new AvalynxAnimate();
            const element = document.querySelector('div');
            element.dispatchEvent(new MouseEvent('mouseenter'));
            expect(element.classList.contains('avalynx-animate-hover-shake')).toBe(true);
            element.dispatchEvent(new MouseEvent('mouseleave'));
            expect(element.classList.contains('avalynx-animate-hover-shake')).toBe(false);
        });

        test('should animate a target element via data-avalynx-animate-hover-target', () => {
            document.body.innerHTML = '<div data-avalynx-animate-hover="grow" data-avalynx-animate-hover-target="img"><img src=""></div>';
            animate = new AvalynxAnimate();
            const trigger = document.querySelector('div');
            const img = document.querySelector('img');
            trigger.dispatchEvent(new MouseEvent('mouseenter'));
            expect(img.classList.contains('avalynx-animate-hover-grow')).toBe(true);
            expect(trigger.classList.contains('avalynx-animate-hover-grow')).toBe(false);
            trigger.dispatchEvent(new MouseEvent('mouseleave'));
            expect(img.classList.contains('avalynx-animate-hover-grow')).toBe(false);
        });

        test('should fall back to the trigger itself for a whitespace-only target selector', () => {
            document.body.innerHTML = '<div data-avalynx-animate-hover="shake" data-avalynx-animate-hover-target="   "></div>';
            animate = new AvalynxAnimate();
            const element = document.querySelector('div');
            element.dispatchEvent(new MouseEvent('mouseenter'));
            expect(element.classList.contains('avalynx-animate-hover-shake')).toBe(true);
        });

        test('should skip triggers whose target selector matches nothing', () => {
            document.body.innerHTML = '<div data-avalynx-animate-hover="shake" data-avalynx-animate-hover-target=".nowhere"></div>';
            animate = new AvalynxAnimate();
            const element = document.querySelector('div');
            element.dispatchEvent(new MouseEvent('mouseenter'));
            expect(element.className).toBe('');
        });

        test('should skip triggers without effect name', () => {
            document.body.innerHTML = '<div data-avalynx-animate-hover=""></div>';
            animate = new AvalynxAnimate();
            const element = document.querySelector('div');
            element.dispatchEvent(new MouseEvent('mouseenter'));
            expect(element.className).toBe('');
        });

        test('should not add hover classes when disabled', () => {
            document.body.innerHTML = '<div data-avalynx-animate-hover="shake"></div>';
            matchMediaImplementation = () => ({ matches: true, media: '' });
            animate = new AvalynxAnimate();
            const element = document.querySelector('div');
            element.dispatchEvent(new MouseEvent('mouseenter'));
            expect(element.classList.contains('avalynx-animate-hover-shake')).toBe(false);
        });

        test('should remove listeners on destroy', () => {
            document.body.innerHTML = '<div data-avalynx-animate-hover="shake"></div>';
            animate = new AvalynxAnimate();
            const element = document.querySelector('div');
            animate.destroy();
            element.dispatchEvent(new MouseEvent('mouseenter'));
            expect(element.classList.contains('avalynx-animate-hover-shake')).toBe(false);
            expect(animate.hoverElements.size).toBe(0);
        });

        test('should not wire a trigger twice on refresh', () => {
            document.body.innerHTML = '<div data-avalynx-animate-hover="shake"></div>';
            animate = new AvalynxAnimate();
            animate.refresh();
            expect(animate.hoverElements.size).toBe(1);
        });

        test('should wire hover triggers added after init on refresh', () => {
            animate = new AvalynxAnimate();
            const element = document.createElement('div');
            element.setAttribute('data-avalynx-animate-hover', 'pop');
            document.body.appendChild(element);
            animate.refresh();
            element.dispatchEvent(new MouseEvent('mouseenter'));
            expect(element.classList.contains('avalynx-animate-hover-pop')).toBe(true);
        });

        test('should wire a hover trigger added to the DOM when observeDom is enabled', () => {
            animate = new AvalynxAnimate(null, { observeDom: true });
            const trigger = document.createElement('div');
            trigger.setAttribute('data-avalynx-animate-hover', 'jiggle');
            document.body.appendChild(trigger);
            domObserverInstances[0].callback([{ addedNodes: [trigger], removedNodes: [] }]);
            trigger.dispatchEvent(new MouseEvent('mouseenter'));
            expect(trigger.classList.contains('avalynx-animate-hover-jiggle')).toBe(true);
        });

        test('should wire hover triggers inside added subtrees when observeDom is enabled', () => {
            animate = new AvalynxAnimate(null, { observeDom: true });
            const wrapper = document.createElement('div');
            const trigger = document.createElement('div');
            trigger.setAttribute('data-avalynx-animate-hover', 'tada');
            wrapper.appendChild(trigger);
            document.body.appendChild(wrapper);
            domObserverInstances[0].callback([{ addedNodes: [wrapper], removedNodes: [] }]);
            trigger.dispatchEvent(new MouseEvent('mouseenter'));
            expect(trigger.classList.contains('avalynx-animate-hover-tada')).toBe(true);
        });
    });

    describe('destroy()', () => {
        test('should disconnect observers and stop listening', () => {
            setViewport(800, 5000);
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const element = place(document.querySelector('div'), 1500, 300);
            animate = new AvalynxAnimate(null, { observeDom: true });
            const resizeObserver = resizeObserverInstances[0];
            animate.destroy();
            expect(animate.domObserver).toBeNull();
            expect(animate.resizeObserver).toBeNull();
            expect(resizeObserver.disconnected).toBe(true);
            expect(domObserverInstances[0].disconnected).toBe(true);
            scrollTo(900);
            expect(window.requestAnimationFrame).not.toHaveBeenCalled();
            expect(isIn(element)).toBe(false);
        });

        test('should cancel a pending frame', () => {
            animate = new AvalynxAnimate();
            window.dispatchEvent(new Event('scroll'));
            expect(frames.length).toBe(1);
            animate.destroy();
            expect(window.cancelAnimationFrame).toHaveBeenCalledWith(1);
            expect(frames.length).toBe(0);
            expect(animate.frame).toBeNull();
        });
    });

    describe('static init() / refresh()', () => {
        test('init() should create one global instance', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = AvalynxAnimate.init({ duration: 250 });
            expect(AvalynxAnimate.instance).toBe(animate);
            expect(AvalynxAnimate.init()).toBe(animate);
        });

        test('refresh() should refresh the global instance', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = AvalynxAnimate.init();
            const spy = jest.spyOn(animate, 'refresh');
            AvalynxAnimate.refresh();
            expect(spy).toHaveBeenCalled();
        });

        test('refresh() should do nothing without instance', () => {
            expect(() => AvalynxAnimate.refresh()).not.toThrow();
        });

    });

    describe('Edge Cases', () => {
        test('should fall back to the default duration for non-numeric data-avalynx-animate-duration', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-duration="fast"></div>';
            animate = new AvalynxAnimate(null, { duration: 700 });
            expect(document.querySelector('div').style.getPropertyValue('--avalynx-animate-duration')).toBe('700ms');
        });

        test('should fall back to the default delay for non-numeric data-avalynx-animate-delay', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-delay="later"></div>';
            animate = new AvalynxAnimate();
            expect(document.querySelector('div').style.getPropertyValue('--avalynx-animate-delay')).toBe('0ms');
        });

        test('should handle unknown animation names', () => {
            document.body.innerHTML = '<div data-avalynx-animate="does-not-exist"></div>';
            animate = new AvalynxAnimate();
            expect(document.querySelector('div').classList.contains('avalynx-animate-does-not-exist')).toBe(true);
        });

        test('should handle whitespace-only animation names', () => {
            document.body.innerHTML = '<div data-avalynx-animate="   "></div>';
            animate = new AvalynxAnimate();
            expect(document.querySelector('div').className).toBe('');
        });

        test('should handle options with extra properties', () => {
            expect(() => {
                animate = new AvalynxAnimate(null, { duration: 300, extraProp: 'ignored', anotherExtra: 123 });
            }).not.toThrow();
            expect(animate.options.duration).toBe(300);
            expect(animate.options.extraProp).toBe('ignored');
        });

        test('should handle many elements at once', () => {
            let markup = '';
            for (let i = 0; i < 100; i++) {
                markup += '<div data-avalynx-animate="fade-up"></div>';
            }
            document.body.innerHTML = markup;
            animate = new AvalynxAnimate();
            expect(document.querySelectorAll('.avalynx-animate-in').length).toBe(100);
        });
    });

    describe('Integration Tests', () => {
        test('should animate namespaced elements across one page', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-duration="900"></div>'
                + '<div data-avalynx-animate="pop" data-avalynx-animate-delay="200"></div>'
                + '<div data-avalynx-animate="blur-in"></div>';
            animate = new AvalynxAnimate();
            const elements = document.querySelectorAll('div');
            expect(elements[0].classList.contains('avalynx-animate-fade-up')).toBe(true);
            expect(elements[0].style.getPropertyValue('--avalynx-animate-duration')).toBe('900ms');
            expect(elements[1].classList.contains('avalynx-animate-pop')).toBe(true);
            expect(elements[1].style.getPropertyValue('--avalynx-animate-delay')).toBe('200ms');
            expect(elements[2].classList.contains('avalynx-animate-blur-in')).toBe(true);
            expect(document.querySelectorAll('.avalynx-animate-in').length).toBe(3);
        });

        test('should animate a long page down and up', () => {
            setViewport(800, 3000);
            document.body.innerHTML = '<div data-avalynx-animate="slide-up"></div><div data-avalynx-animate="slide-left"></div><div data-avalynx-animate="flip-up"></div>';
            const elements = document.querySelectorAll('div');
            place(elements[0], 100, 500);
            place(elements[1], 1300, 900);
            place(elements[2], 2500, 400);
            animate = new AvalynxAnimate();
            expect(Array.from(elements).map(isIn)).toEqual([true, false, false]);
            scrollTo(620);
            expect(Array.from(elements).map(isIn)).toEqual([true, true, false]);
            scrollTo(2200);
            expect(Array.from(elements).map(isIn)).toEqual([true, true, true]);
            scrollTo(619);
            expect(Array.from(elements).map(isIn)).toEqual([true, false, false]);
        });

        test('should pick up dynamically added elements via static refresh()', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = AvalynxAnimate.init();
            const element2 = document.createElement('div');
            element2.setAttribute('data-avalynx-animate', 'zoom-in');
            document.body.appendChild(element2);
            AvalynxAnimate.refresh();
            expect(isIn(element2)).toBe(true);
            expect(document.querySelectorAll('.avalynx-animate-in').length).toBe(2);
        });

        test('should only set namespaced classes on animated elements', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            const element = document.querySelector('div');
            animate = new AvalynxAnimate();
            expect(Array.from(element.classList).sort()).toEqual(['avalynx-animate-fade-up', 'avalynx-animate-in']);
        });

        test('should combine scroll animations and hover animations on one page', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up" data-avalynx-animate-hover="shake"></div>';
            animate = new AvalynxAnimate();
            const element = document.querySelector('div');
            expect(isIn(element)).toBe(true);
            element.dispatchEvent(new MouseEvent('mouseenter'));
            expect(element.classList.contains('avalynx-animate-hover-shake')).toBe(true);
            element.dispatchEvent(new MouseEvent('mouseleave'));
            expect(element.classList.contains('avalynx-animate-hover-shake')).toBe(false);
            expect(isIn(element)).toBe(true);
        });

        test('should support destroy() followed by a fresh init()', () => {
            document.body.innerHTML = '<div data-avalynx-animate="fade-up"></div>';
            animate = new AvalynxAnimate();
            animate.destroy();
            document.querySelector('div').classList.remove('avalynx-animate-in');
            animate = new AvalynxAnimate();
            expect(isIn(document.querySelector('div'))).toBe(true);
        });
    });

    describe('Module Export', () => {
        test('should export AvalynxAnimate as module.exports', () => {
            expect(AvalynxAnimate).toBeDefined();
            expect(typeof AvalynxAnimate).toBe('function');
        });

        test('should be instantiable as a class', () => {
            animate = new AvalynxAnimate();
            expect(animate).toBeInstanceOf(AvalynxAnimate);
        });
    });
});

describe('AvalynxAnimate CSS compatibility', () => {
    const css = fs.readFileSync(path.join(__dirname, '../src/css/avalynx-animate.css'), 'utf8');
    const rule = (selector) => {
        const match = css.match(new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}'));
        return match === null ? null : match[1];
    };

    test('should disable transitions while preparing the initial state', () => {
        expect(css).toMatch(/\.avalynx-animate-prepare\s*\{\s*transition:\s*none\s*!important;/);
    });

    test('should trigger the animated state only via avalynx-animate-in', () => {
        expect(css).toMatch(/\.avalynx-animate-in\[class\*='avalynx-animate-'\]\s*\{/);
    });

    test('should only define classes in the avalynx-animate namespace', () => {
        const classes = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/\.[A-Za-z_][\w-]*/g);
        expect(classes.length).toBeGreaterThan(0);
        expect(classes.filter((name) => !name.startsWith('.avalynx-animate-'))).toEqual([]);
    });

    test('should apply the delay only while animating in', () => {
        expect(rule("[class*='avalynx-animate-']")).toContain('transition-delay: 0ms;');
        expect(rule(".avalynx-animate-in[class*='avalynx-animate-']")).toContain('transition-delay: var(--avalynx-animate-delay, 0ms);');
    });

    test('should fall back to the default easing', () => {
        expect(rule("[class*='avalynx-animate-']")).toContain('transition-timing-function: var(--avalynx-animate-easing, ease);');
    });

    test.each([
        ['slide-left', 'translate3d(100%, 0, 0)'],
        ['slide-right', 'translate3d(-100%, 0, 0)'],
        ['fade-left', 'translate3d(100px, 0, 0)'],
        ['fade-right', 'translate3d(-100px, 0, 0)'],
        ['fade-up-left', 'translate3d(100px, 100px, 0)'],
        ['fade-up-right', 'translate3d(-100px, 100px, 0)'],
        ['fade-down-left', 'translate3d(100px, -100px, 0)'],
        ['fade-down-right', 'translate3d(-100px, -100px, 0)'],
        ['zoom-in-left', 'translate3d(100px, 0, 0) scale(0.6)'],
        ['zoom-in-right', 'translate3d(-100px, 0, 0) scale(0.6)'],
        ['zoom-out-left', 'translate3d(100px, 0, 0) scale(1.2)'],
        ['zoom-out-right', 'translate3d(-100px, 0, 0) scale(1.2)']
    ])('should use the expected start direction for %s', (name, transform) => {
        expect(css).toMatch(new RegExp('\\.avalynx-animate-' + name + '\\s*\\{[^}]*transform: ' + transform.replace(/[().,%]/g, '\\$&') + ';'));
    });

    test.each(['flip-left', 'flip-right', 'flip-up', 'flip-down'])('should use backface hiding without opacity for %s', (name) => {
        const flip = rule('.avalynx-animate-' + name);
        expect(flip).not.toBeNull();
        expect(flip).toContain('backface-visibility: hidden');
        expect(flip).not.toContain('opacity:');
    });

    test.each([
        ['mask-wipe-left', 'inset(0 100% 0 0)'],
        ['mask-wipe-right', 'inset(0 0 0 100%)'],
        ['mask-wipe-up', 'inset(100% 0 0 0)'],
        ['mask-wipe-down', 'inset(0 0 100% 0)'],
        ['mask-circle', 'circle(0% at 50% 50%)']
    ])('should start %s fully hidden', (name, clipPath) => {
        expect(rule('.avalynx-animate-' + name)).toContain('clip-path: ' + clipPath + ';');
    });
});
