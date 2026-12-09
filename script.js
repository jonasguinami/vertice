'use strict';

/* =========================================================
   VÉRTICE MÍDIA
   JAVASCRIPT VANILLA | VERSÃO 6.0
========================================================= */

(() => {

    /* =====================================================
       01. CONFIGURAÇÕES OFICIAIS
    ===================================================== */

    const CONFIG = Object.freeze({
        whatsappNumber: '5594992173050',
        instagramUrl: 'https://www.instagram.com/vertice_outdoor/?hl=en',
        linkedinUrl: '',
        websiteUrl: '',

        themeStorageKey: 'vertice-midia-theme',
        previousThemeStorageKey: 'signage-theme',
        defaultTheme: 'dark',

        dragThreshold: 5,
        clickSuppressionDuration: 450,
        scrollLockDuration: 2200,

        locations: Object.freeze({
            'pop-center': Object.freeze({
                name: 'Pop Center',
                address: 'Av. Júlio de Castilhos, 150 - Centro Histórico, Porto Alegre - RS',
                audience: '+450 mil pessoas/mês',
                googleMaps: 'https://www.google.com/maps/search/?api=1&query=Pop+Center+Av+Julio+de+Castilhos+150+Porto+Alegre+RS',
                appleMaps: 'https://maps.apple.com/?q=Pop+Center+Porto+Alegre+RS'
            }),

            'intercity-canoas': Object.freeze({
                name: 'Intercity Canoas',
                address: 'Av. Getúlio Vargas, 5337 - Centro, Canoas - RS',
                audience: '+85 mil pessoas/mês',
                googleMaps: 'https://www.google.com/maps/search/?api=1&query=Intercity+Canoas+Av+Getulio+Vargas+5337+Canoas+RS',
                appleMaps: 'https://maps.apple.com/?q=Intercity+Canoas+RS'
            })
        })
    });


    /* =====================================================
       02. UTILITÁRIOS GLOBAIS
    ===================================================== */

    const root = document.documentElement;

    const $ = (selector, scope = document) =>
        scope.querySelector(selector);

    const $$ = (selector, scope = document) =>
        Array.from(scope.querySelectorAll(selector));

    const clamp = (value, min, max) =>
        Math.min(Math.max(value, min), max);

    const normalizeText = value =>
        String(value ?? '').replace(/\s+/g, ' ').trim();

    const passive = { passive: true };

    const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    );

    const finePointer = window.matchMedia(
        '(any-hover: hover) and (any-pointer: fine)'
    );

    const initializedLogos = new WeakSet();

    function listenMediaQuery(query, callback) {
        if (typeof query.addEventListener === 'function') {
            query.addEventListener('change', callback);
        } else if (typeof query.addListener === 'function') {
            query.addListener(callback);
        }
    }

    function getScrollY() {
        return window.scrollY || root.scrollTop || 0;
    }

    function getMaximumScroll() {
        return Math.max(
            0,
            root.scrollHeight - window.innerHeight
        );
    }

    function getScrollBehavior() {
        return reducedMotion.matches ? 'instant' : 'smooth';
    }

    function stopCurrentScroll() {
        window.scrollTo({
            top: getScrollY(),
            behavior: 'instant'
        });
    }

    function focusWithoutScrolling(element) {
        if (!element?.isConnected) return;

        try {
            element.focus({ preventScroll: true });
        } catch {
            element.focus();
        }
    }

    function readStorage(key) {
        try {
            return localStorage.getItem(key);
        } catch {
            return null;
        }
    }

    function writeStorage(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch {
            // Mantém o funcionamento sem armazenamento local.
        }
    }

    function isValidTheme(theme) {
        return theme === 'dark' || theme === 'light';
    }

    function isValidExternalUrl(value) {
        if (!value) return false;

        try {
            const url = new URL(value);

            return (
                url.protocol === 'https:' &&
                !url.username &&
                !url.password
            );
        } catch {
            return false;
        }
    }

    function isValidWhatsAppNumber(number) {
        return /^55[1-9]\d(?:\d{8}|\d{9})$/.test(
            String(number).trim()
        );
    }

    function getWhatsAppUrl(message = '') {
        const number = CONFIG.whatsappNumber.trim();

        if (!isValidWhatsAppNumber(number)) {
            return null;
        }

        if (!message) {
            return `https://wa.me/${number}`;
        }

        return (
            'https://api.whatsapp.com/send' +
            `?phone=${number}` +
            `&text=${encodeURIComponent(message)}`
        );
    }

    function formatCommercialPhone(number) {
        const digits = String(number).trim();

        if (!isValidWhatsAppNumber(digits)) return '';

        const country = digits.slice(0, 2);
        const areaCode = digits.slice(2, 4);
        const subscriber = digits.slice(4);

        return (
            `+${country} (${areaCode}) ` +
            `${subscriber.slice(0, -4)}-${subscriber.slice(-4)}`
        );
    }

    function getPublishedWebsiteUrl() {
        if (isValidExternalUrl(CONFIG.websiteUrl)) {
            return CONFIG.websiteUrl;
        }

        try {
            const url = new URL(window.location.href);

            const localHosts = [
                'localhost',
                '127.0.0.1',
                '0.0.0.0',
                '[::1]'
            ];

            if (
                url.protocol !== 'https:' ||
                localHosts.includes(url.hostname)
            ) {
                return '';
            }

            url.search = '';
            url.hash = '';
            url.pathname = url.pathname.replace(
                /index\.html$/,
                ''
            );

            return url.href;

        } catch {
            return '';
        }
    }

    function updateCurrentYear() {
        const year = String(new Date().getFullYear());
        const copyright = $('#current-year');

        if (copyright) {
            copyright.textContent = year;
        }

        $$('[data-kit-year]').forEach(element => {
            element.textContent = year;
        });
    }


    /* =====================================================
       03. DARK MODE / LIGHT MODE
    ===================================================== */

    function initializeTheme() {
        const toggle = $('#theme-toggle');
        const themeColor = $('meta[name="theme-color"]');

        const storedTheme = readStorage(
            CONFIG.themeStorageKey
        );

        const previousTheme = readStorage(
            CONFIG.previousThemeStorageKey
        );

        let currentTheme = [
            storedTheme,
            previousTheme,
            root.dataset.theme,
            CONFIG.defaultTheme
        ].find(isValidTheme);

        function applyTheme(theme) {
            currentTheme = isValidTheme(theme)
                ? theme
                : CONFIG.defaultTheme;

            root.dataset.theme = currentTheme;

            const isDark = currentTheme === 'dark';

            if (themeColor) {
                themeColor.content = isDark
                    ? '#0A0A0B'
                    : '#F1F2F4';
            }

            if (toggle) {
                const label = isDark
                    ? 'Ativar modo claro'
                    : 'Ativar modo escuro';

                toggle.setAttribute('aria-label', label);
                toggle.setAttribute('title', label);
                toggle.setAttribute(
                    'aria-pressed',
                    String(!isDark)
                );
            }
        }

        applyTheme(currentTheme);

        toggle?.addEventListener('click', () => {
            const nextTheme = currentTheme === 'dark'
                ? 'light'
                : 'dark';

            applyTheme(nextTheme);
            writeStorage(CONFIG.themeStorageKey, nextTheme);
        });

        window.addEventListener('storage', event => {
            if (event.key !== CONFIG.themeStorageKey) return;

            if (isValidTheme(event.newValue)) {
                applyTheme(event.newValue);
            } else if (event.newValue === null) {
                applyTheme(CONFIG.defaultTheme);
            }
        });
    }


    /* =====================================================
       04. IMAGENS E FALLBACKS AUTOMÁTICOS
    ===================================================== */

    function initializeBrandLogos(scope = document) {
        $$('.brand-logo', scope).forEach(logo => {
            if (initializedLogos.has(logo)) return;

            initializedLogos.add(logo);

            const updateLogo = () => {
                logo.hidden = logo.naturalWidth === 0;
            };

            logo.addEventListener('load', updateLogo);
            logo.addEventListener('error', updateLogo);

            if (logo.complete) {
                updateLogo();
            }
        });
    }

    function initializeMediaImages() {
        $$('.media-image').forEach(image => {
            const slot = image.closest('.media-slot');

            if (!slot) return;

            const fallback = $('.media-fallback', slot);

            const source = (
                image.getAttribute('data-src') ||
                image.getAttribute('src') ||
                ''
            ).trim();

            function updateImageState() {
                const loaded = image.naturalWidth > 0;

                slot.classList.toggle('has-image', loaded);

                if (loaded) {
                    image.removeAttribute('aria-hidden');

                    fallback?.setAttribute(
                        'aria-hidden',
                        'true'
                    );
                } else {
                    image.setAttribute(
                        'aria-hidden',
                        'true'
                    );

                    if (fallback?.getAttribute('role') === 'img') {
                        fallback.removeAttribute('aria-hidden');
                    }
                }
            }

            image.addEventListener('load', updateImageState);
            image.addEventListener('error', updateImageState);

            if (!source) {
                image.removeAttribute('src');
                updateImageState();
                return;
            }

            if (image.getAttribute('src') !== source) {
                image.setAttribute('src', source);
            }

            if (image.complete) {
                updateImageState();
            }
        });

        initializeBrandLogos();
    }


    /* =====================================================
       05. BACKGROUND INTERATIVO DA HERO

       Interpolação temporal independente do FPS.
       Atualizações agrupadas em requestAnimationFrame.
       Animação automática via CSS em dispositivos touch.
    ===================================================== */

    function initializeHeroGlow() {
        const hero = $('#inicio');

        if (!hero) return;

        const ambient = $('.hero-ambient', hero);

        if (!ambient) return;

        let currentX = 0;
        let currentY = 0;

        let targetX = 0;
        let targetY = 0;

        let latestPointer = null;
        let frame = 0;
        let previousTime = 0;

        let enabled = false;
        let pointerInside = false;

        function paintGlow() {
            ambient.style.setProperty(
                '--mx',
                `${currentX.toFixed(2)}px`
            );

            ambient.style.setProperty(
                '--my',
                `${currentY.toFixed(2)}px`
            );
        }

        function stopAnimation() {
            if (frame) {
                cancelAnimationFrame(frame);
                frame = 0;
            }

            previousTime = 0;
            hero.classList.remove('pointer-moving');
        }

        function animateGlow(timestamp) {
            frame = 0;

            if (
                !enabled ||
                document.hidden ||
                hero.classList.contains('motion-paused')
            ) {
                stopAnimation();
                return;
            }

            if (latestPointer) {
                const rect = hero.getBoundingClientRect();

                targetX = clamp(
                    latestPointer.x - rect.left - rect.width / 2,
                    -rect.width * 0.45,
                    rect.width * 0.45
                );

                targetY = clamp(
                    latestPointer.y - rect.top - rect.height / 2,
                    -rect.height * 0.45,
                    rect.height * 0.45
                );

                latestPointer = null;
            }

            const deltaTime = previousTime
                ? Math.min(timestamp - previousTime, 50)
                : 16.67;

            previousTime = timestamp;

            const smoothing =
                1 - Math.exp(-deltaTime / 110);

            currentX += (targetX - currentX) * smoothing;
            currentY += (targetY - currentY) * smoothing;

            const finished =
                Math.abs(targetX - currentX) < 0.15 &&
                Math.abs(targetY - currentY) < 0.15;

            if (finished) {
                currentX = targetX;
                currentY = targetY;

                paintGlow();
                stopAnimation();

                if (!pointerInside) {
                    hero.classList.remove('pointer-glow');
                }

                return;
            }

            paintGlow();

            frame = requestAnimationFrame(animateGlow);
        }

        function scheduleAnimation() {
            if (
                frame ||
                !enabled ||
                document.hidden ||
                hero.classList.contains('motion-paused')
            ) return;

            hero.classList.add('pointer-moving');
            frame = requestAnimationFrame(animateGlow);
        }

        function handlePointerMove(event) {
            if (!enabled) return;

            if (
                event.pointerType &&
                event.pointerType !== 'mouse'
            ) {
                pointerInside = false;
                latestPointer = null;

                stopAnimation();
                hero.classList.remove('pointer-glow');

                return;
            }

            pointerInside = true;

            hero.classList.add('pointer-glow');

            latestPointer = {
                x: event.clientX,
                y: event.clientY
            };

            scheduleAnimation();
        }

        function handlePointerLeave() {
            if (!enabled || !pointerInside) return;

            pointerInside = false;
            latestPointer = null;

            targetX = 0;
            targetY = 0;

            scheduleAnimation();
        }

        function configureGlow() {
            enabled =
                finePointer.matches &&
                !reducedMotion.matches;

            pointerInside = false;
            latestPointer = null;

            stopAnimation();

            currentX = 0;
            currentY = 0;
            targetX = 0;
            targetY = 0;

            paintGlow();

            hero.classList.remove('pointer-glow');
        }

        if ('PointerEvent' in window) {
            hero.addEventListener(
                'pointermove',
                handlePointerMove,
                passive
            );

            hero.addEventListener(
                'pointerleave',
                handlePointerLeave,
                passive
            );
        } else {
            hero.addEventListener(
                'mousemove',
                handlePointerMove,
                passive
            );

            hero.addEventListener(
                'mouseleave',
                handlePointerLeave,
                passive
            );
        }

        listenMediaQuery(reducedMotion, configureGlow);
        listenMediaQuery(finePointer, configureGlow);

        document.addEventListener(
            'visibilitychange',
            configureGlow
        );

        configureGlow();
    }


    /* =====================================================
       06. FLOATING DOCK

       Drag com mouse e touch.
       Pointer Events e fallback legado.
       ScrollSpy, Snap e navegação por teclado.
       Geometria reutilizada durante os movimentos.
    ===================================================== */

    function initializeDock() {
        const dock = $('#floating-dock');
        const header = $('.header-wrap');

        if (!dock) return;

        const slider = $('.dock-slider', dock);
        const links = $$('.dock-item', dock);

        if (!slider || !links.length) return;

        const sections = links.map(link => {
            const hash = link.getAttribute('href') || '';

            return {
                hash,
                section: document.getElementById(
                    hash.slice(1)
                )
            };
        });

        const galleryIndex = sections.findIndex(
            item => item.hash === '#galeria'
        );

        let activeIndex = 0;
        let geometry = null;
        let gesture = null;

        let dragFrame = 0;
        let scrollFrame = 0;
        let resizeFrame = 0;
        let resizeReleaseFrame = 0;

        let navigationLock = null;
        let suppressClickUntil = 0;


        /* -------------------------------------------------
           GEOMETRIA DA DOCK
        ------------------------------------------------- */

        function measureDock() {
            const rect = dock.getBoundingClientRect();

            if (!rect.width || !rect.height) {
                return false;
            }

            const originX = rect.left + dock.clientLeft;
            const originY = rect.top + dock.clientTop;

            const items = links.map((link, index) => {
                const item = link.getBoundingClientRect();
                const left = item.left - originX;

                return {
                    index,
                    left,
                    top: item.top - originY,
                    width: item.width,
                    height: item.height,
                    center: left + item.width / 2
                };
            });

            geometry = { originX, items };

            return true;
        }

        function paintPosition(x, y) {
            dock.style.setProperty('--slider-x', `${x}px`);
            dock.style.setProperty('--slider-y', `${y}px`);
        }

        function paintDimensions(item) {
            if (!item) return;

            dock.style.setProperty(
                '--slider-w',
                `${item.width}px`
            );

            dock.style.setProperty(
                '--slider-h',
                `${item.height}px`
            );
        }

        function moveSliderToIndex(index) {
            if (!geometry && !measureDock()) return;

            const item = geometry.items[index];

            if (!item) return;

            paintDimensions(item);
            paintPosition(item.left, item.top);

            dock.classList.add('slider-ready');
        }

        function getClosestIndex(position) {
            if (!geometry) return activeIndex;

            let closest = activeIndex;
            let minimumDistance = Infinity;

            geometry.items.forEach(item => {
                const distance = Math.abs(
                    position - item.center
                );

                if (distance < minimumDistance) {
                    minimumDistance = distance;
                    closest = item.index;
                }
            });

            return closest;
        }


        /* -------------------------------------------------
           ESTADO ATIVO E PREVIEW
        ------------------------------------------------- */

        function clearPreview() {
            links.forEach(link => {
                link.classList.remove('is-preview');
            });
        }

        function setPreview(index) {
            links.forEach((link, currentIndex) => {
                link.classList.toggle(
                    'is-preview',
                    currentIndex === index
                );
            });
        }

        function setActive(index) {
            activeIndex = clamp(index, 0, links.length - 1);

            links.forEach((link, currentIndex) => {
                const active = currentIndex === activeIndex;

                link.classList.toggle('is-active', active);

                if (active) {
                    link.setAttribute(
                        'aria-current',
                        'location'
                    );
                } else {
                    link.removeAttribute('aria-current');
                }
            });

            clearPreview();
            moveSliderToIndex(activeIndex);
        }


        /* -------------------------------------------------
           SCROLLSPY
        ------------------------------------------------- */

        function getVisibleSectionIndex() {
            const scrollY = getScrollY();
            const maximumScroll = getMaximumScroll();

            const headerBottom = header
                ? header.getBoundingClientRect().bottom
                : 85;

            const referenceLine = Math.max(
                headerBottom + 24,
                window.innerHeight * 0.28
            );

            let index = 0;

            sections.forEach((item, currentIndex) => {
                if (!item.section) return;

                const top =
                    item.section.getBoundingClientRect().top;

                if (top <= referenceLine) {
                    index = currentIndex;
                }
            });

            if (
                maximumScroll > 100 &&
                scrollY >= maximumScroll - 6
            ) {
                index = links.length - 1;
            }

            return index;
        }

        function updateScrollSpy(timestamp) {
            scrollFrame = 0;

            if (gesture?.started) return;

            if (navigationLock) {
                const distance = Math.abs(
                    getScrollY() -
                    navigationLock.destination
                );

                const elapsed =
                    timestamp - navigationLock.startedAt;

                if (
                    distance > 4 &&
                    elapsed < CONFIG.scrollLockDuration
                ) {
                    scheduleScrollSpy();
                    return;
                }

                navigationLock = null;
            }

            const index = getVisibleSectionIndex();

            if (index !== activeIndex) {
                setActive(index);
            }
        }

        function scheduleScrollSpy() {
            if (scrollFrame || document.hidden) return;

            scrollFrame = requestAnimationFrame(
                updateScrollSpy
            );
        }


        /* -------------------------------------------------
           NAVEGAÇÃO AUTOMÁTICA
        ------------------------------------------------- */

        function getTargetScroll(section) {
            if (!section) return getScrollY();

            if (section.id === 'inicio') return 0;

            const configuredOffset = parseFloat(
                getComputedStyle(root).scrollPaddingTop
            ) || 96;

            const headerOffset = header
                ? header.getBoundingClientRect().bottom + 12
                : configuredOffset;

            const offset = Math.max(
                configuredOffset,
                headerOffset
            );

            const destination =
                section.getBoundingClientRect().top +
                getScrollY() -
                offset;

            return clamp(
                destination,
                0,
                getMaximumScroll()
            );
        }

        function updateUrlHash(hash) {
            if (!hash || location.hash === hash) return;

            try {
                history.replaceState(
                    history.state,
                    '',
                    hash
                );
            } catch {
                // A navegação permanece funcional.
            }
        }

        function navigateToSection(
            index,
            customSection = null,
            updateHash = true
        ) {
            const target =
                customSection || sections[index]?.section;

            if (!target) return;

            if (navigationLock) {
                stopCurrentScroll();
            }

            setActive(index);

            const destination = getTargetScroll(target);

            navigationLock = {
                section: target,
                destination,
                startedAt: performance.now()
            };

            if (updateHash) {
                updateUrlHash(`#${target.id}`);
            }

            window.scrollTo({
                top: destination,
                behavior: getScrollBehavior()
            });

            scheduleScrollSpy();
        }

        function navigateToHash(hash, updateHash = true) {
            if (!hash || hash === '#') return false;

            const index = sections.findIndex(
                item => item.hash === hash
            );

            if (index !== -1) {
                navigateToSection(
                    index,
                    null,
                    updateHash
                );

                return true;
            }

            if (
                galleryIndex !== -1 &&
                (hash === '#planos' || hash === '#pontos')
            ) {
                const target = document.getElementById(
                    hash.slice(1)
                );

                if (!target) return false;

                navigateToSection(
                    galleryIndex,
                    target,
                    updateHash
                );

                return true;
            }

            return false;
        }

        function interruptNavigation(event) {
            if (!navigationLock) return;

            if (
                event?.target instanceof Node &&
                dock.contains(event.target)
            ) return;

            stopCurrentScroll();
            navigationLock = null;

            scheduleScrollSpy();
        }


        /* -------------------------------------------------
           INÍCIO DO GESTO DE ARRASTO
        ------------------------------------------------- */

        function beginGesture(
            clientX,
            clientY,
            identifier,
            pointerId = null
        ) {
            if (gesture || !measureDock()) return;

            const item = geometry.items[activeIndex];

            if (!item) return;

            const localX = clientX - geometry.originX;

            const startedOnActive =
                localX >= item.left &&
                localX <= item.left + item.width;

            gesture = {
                identifier,
                pointerId,

                startX: clientX,
                startY: clientY,

                lastX: clientX,
                lastY: clientY,

                originalIndex: activeIndex,
                previewIndex: activeIndex,

                grabOffset: startedOnActive
                    ? localX - item.center
                    : 0,

                started: false
            };

            suppressClickUntil = 0;
        }


        /* -------------------------------------------------
           RENDERIZAÇÃO DO ARRASTO EM TEMPO REAL
        ------------------------------------------------- */

        function renderDrag() {
            dragFrame = 0;

            if (!gesture?.started || !geometry) return;

            const items = geometry.items;
            const first = items[0];
            const last = items[items.length - 1];

            const original = items[gesture.originalIndex];

            const pointerPosition =
                gesture.lastX - geometry.originX;

            const center = clamp(
                pointerPosition - gesture.grabOffset,
                first.center,
                last.center
            );

            const sliderX = clamp(
                center - original.width / 2,
                first.left,
                Math.max(
                    first.left,
                    last.left + last.width - original.width
                )
            );

            paintPosition(sliderX, original.top);

            const preview = getClosestIndex(center);

            if (preview !== gesture.previewIndex) {
                gesture.previewIndex = preview;
                setPreview(preview);
            }
        }

        function scheduleDrag() {
            if (dragFrame) return;

            dragFrame = requestAnimationFrame(renderDrag);
        }

        function updateGesture(
            clientX,
            clientY,
            identifier
        ) {
            if (
                !gesture ||
                gesture.identifier !== identifier
            ) return false;

            gesture.lastX = clientX;
            gesture.lastY = clientY;

            if (!gesture.started) {
                const deltaX = Math.abs(
                    clientX - gesture.startX
                );

                const deltaY = Math.abs(
                    clientY - gesture.startY
                );

                // Permite a rolagem vertical convencional.
                if (deltaY > 9 && deltaY > deltaX) {
                    cancelGesture();
                    return false;
                }

                if (
                    deltaX < CONFIG.dragThreshold ||
                    deltaX <= deltaY
                ) return false;

                gesture.started = true;

                if (navigationLock) {
                    stopCurrentScroll();
                    navigationLock = null;
                }

                dock.classList.add('is-dragging');
                root.classList.add('dock-dragging');

                setPreview(gesture.originalIndex);

                if (
                    gesture.pointerId !== null &&
                    typeof dock.setPointerCapture === 'function'
                ) {
                    try {
                        dock.setPointerCapture(
                            gesture.pointerId
                        );
                    } catch {
                        // Listeners globais mantêm o gesto.
                    }
                }
            }

            scheduleDrag();

            return true;
        }


        /* -------------------------------------------------
           FINALIZAÇÃO E SNAP
        ------------------------------------------------- */

        function finishGesture(
            clientX,
            identifier,
            cancelled = false
        ) {
            if (
                !gesture ||
                gesture.identifier !== identifier
            ) return;

            const previous = gesture;

            previous.lastX = clientX;

            if (dragFrame) {
                cancelAnimationFrame(dragFrame);
                dragFrame = 0;
            }

            if (previous.started && !cancelled) {
                renderDrag();

                // Consolida a posição antes do snap animado.
                void slider.offsetWidth;
            }

            gesture = null;

            dock.classList.remove('is-dragging');
            root.classList.remove('dock-dragging');

            clearPreview();

            if (
                previous.pointerId !== null &&
                typeof dock.hasPointerCapture === 'function' &&
                dock.hasPointerCapture(previous.pointerId)
            ) {
                try {
                    dock.releasePointerCapture(
                        previous.pointerId
                    );
                } catch {
                    // Captura já liberada.
                }
            }

            if (!previous.started) {
                scheduleScrollSpy();
                return;
            }

            suppressClickUntil =
                performance.now() +
                CONFIG.clickSuppressionDuration;

            if (cancelled) {
                setActive(previous.originalIndex);
                scheduleScrollSpy();
                return;
            }

            const center =
                clientX -
                geometry.originX -
                previous.grabOffset;

            const targetIndex = getClosestIndex(center);

            navigateToSection(targetIndex);
        }

        function cancelGesture() {
            if (!gesture) return;

            finishGesture(
                gesture.lastX,
                gesture.identifier,
                true
            );
        }

        function hasModifier(event) {
            return (
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                event.altKey
            );
        }


        /* -------------------------------------------------
           POINTER EVENTS
        ------------------------------------------------- */

        function initializePointerEvents() {
            dock.addEventListener('pointerdown', event => {
                if (!event.isPrimary) return;

                if (
                    event.pointerType === 'mouse' &&
                    event.button !== 0
                ) return;

                if (hasModifier(event)) return;

                beginGesture(
                    event.clientX,
                    event.clientY,
                    event.pointerId,
                    event.pointerId
                );
            }, passive);

            window.addEventListener('pointermove', event => {
                if (
                    !gesture ||
                    gesture.identifier !== event.pointerId
                ) return;

                if (
                    event.pointerType === 'mouse' &&
                    event.buttons === 0
                ) {
                    cancelGesture();
                    return;
                }

                updateGesture(
                    event.clientX,
                    event.clientY,
                    event.pointerId
                );
            }, passive);

            window.addEventListener('pointerup', event => {
                finishGesture(
                    event.clientX,
                    event.pointerId
                );
            }, passive);

            window.addEventListener('pointercancel', event => {
                finishGesture(
                    event.clientX,
                    event.pointerId,
                    true
                );
            }, passive);

            dock.addEventListener(
                'lostpointercapture',
                event => {
                    if (
                        event.target === dock &&
                        gesture?.pointerId === event.pointerId
                    ) {
                        cancelGesture();
                    }
                },
                passive
            );
        }


        /* -------------------------------------------------
           FALLBACK TOUCH E MOUSE
        ------------------------------------------------- */

        function initializeLegacyEvents() {
            let lastTouchTime = -Infinity;

            const findTouch = (list, identifier) =>
                Array.from(list).find(
                    touch => touch.identifier === identifier
                );

            dock.addEventListener('touchstart', event => {
                lastTouchTime = performance.now();

                if (event.touches.length !== 1) {
                    cancelGesture();
                    return;
                }

                const touch = event.changedTouches[0];

                if (!touch) return;

                beginGesture(
                    touch.clientX,
                    touch.clientY,
                    touch.identifier
                );
            }, passive);

            /*
             * Fallback legado não passivo para permitir
             * preventDefault durante gestos horizontais.
             */

            window.addEventListener('touchmove', event => {
                if (!gesture) return;

                if (event.touches.length > 1) {
                    cancelGesture();
                    return;
                }

                const touch = findTouch(
                    event.touches,
                    gesture.identifier
                );

                if (!touch) return;

                const dragging = updateGesture(
                    touch.clientX,
                    touch.clientY,
                    touch.identifier
                );

                if (dragging && event.cancelable) {
                    event.preventDefault();
                }
            }, { passive: false });

            window.addEventListener('touchend', event => {
                lastTouchTime = performance.now();

                if (!gesture) return;

                const touch = findTouch(
                    event.changedTouches,
                    gesture.identifier
                );

                if (!touch) return;

                if (gesture.started && event.cancelable) {
                    event.preventDefault();
                }

                finishGesture(
                    touch.clientX,
                    touch.identifier
                );
            }, { passive: false });

            window.addEventListener('touchcancel', event => {
                if (!gesture) return;

                const touch = findTouch(
                    event.changedTouches,
                    gesture.identifier
                );

                if (touch) {
                    finishGesture(
                        touch.clientX,
                        touch.identifier,
                        true
                    );
                }
            }, passive);

            dock.addEventListener('mousedown', event => {
                if (
                    event.button !== 0 ||
                    hasModifier(event) ||
                    performance.now() - lastTouchTime < 750
                ) return;

                beginGesture(
                    event.clientX,
                    event.clientY,
                    'mouse'
                );
            }, passive);

            window.addEventListener('mousemove', event => {
                if (gesture?.identifier !== 'mouse') return;

                if (event.buttons === 0) {
                    cancelGesture();
                    return;
                }

                updateGesture(
                    event.clientX,
                    event.clientY,
                    'mouse'
                );
            }, passive);

            window.addEventListener('mouseup', event => {
                finishGesture(event.clientX, 'mouse');
            }, passive);
        }


        /* -------------------------------------------------
           CLIQUES CONVENCIONAIS
        ------------------------------------------------- */

        dock.addEventListener('click', event => {
            if (
                event.detail !== 0 &&
                performance.now() < suppressClickUntil
            ) {
                event.preventDefault();
                event.stopPropagation();

                suppressClickUntil = 0;

                return;
            }

            if (
                !(event.target instanceof Element) ||
                hasModifier(event)
            ) return;

            const link = event.target.closest('.dock-item');

            if (!link || !dock.contains(link)) return;

            const index = links.indexOf(link);

            if (index === -1) return;

            event.preventDefault();
            navigateToSection(index);
        });


        /* -------------------------------------------------
           ACESSIBILIDADE POR TECLADO
        ------------------------------------------------- */

        dock.addEventListener('keydown', event => {
            const index = links.indexOf(
                document.activeElement
            );

            if (index === -1) return;

            let nextIndex = index;

            switch (event.key) {
                case 'ArrowRight':
                    nextIndex = (index + 1) % links.length;
                    break;

                case 'ArrowLeft':
                    nextIndex =
                        (index - 1 + links.length) %
                        links.length;
                    break;

                case 'Home':
                    nextIndex = 0;
                    break;

                case 'End':
                    nextIndex = links.length - 1;
                    break;

                case ' ':
                    event.preventDefault();
                    navigateToSection(index);
                    return;

                default:
                    return;
            }

            event.preventDefault();

            focusWithoutScrolling(links[nextIndex]);
            navigateToSection(nextIndex);
        });


        /* -------------------------------------------------
           BLOQUEIO DO ARRASTO NATIVO
        ------------------------------------------------- */

        dock.addEventListener('dragstart', event => {
            event.preventDefault();
        });

        dock.addEventListener('selectstart', event => {
            event.preventDefault();
        });


        /* -------------------------------------------------
           INTERRUPÇÃO DA ROLAGEM AUTOMÁTICA
        ------------------------------------------------- */

        window.addEventListener(
            'wheel',
            interruptNavigation,
            passive
        );

        if ('PointerEvent' in window) {
            window.addEventListener(
                'pointerdown',
                interruptNavigation,
                passive
            );
        } else {
            window.addEventListener(
                'touchstart',
                interruptNavigation,
                passive
            );

            window.addEventListener(
                'mousedown',
                interruptNavigation,
                passive
            );
        }

        const scrollKeys = new Set([
            'ArrowUp',
            'ArrowDown',
            'PageUp',
            'PageDown',
            'Home',
            'End',
            ' '
        ]);

        window.addEventListener('keydown', event => {
            if (
                !navigationLock ||
                event.defaultPrevented ||
                !scrollKeys.has(event.key)
            ) return;

            const interactive =
                event.target instanceof Element &&
                event.target.closest(
                    'input, select, textarea, button, dialog, [contenteditable]'
                );

            if (!interactive) {
                interruptNavigation(event);
            }
        });


        /* -------------------------------------------------
           ÂNCORAS INTERNAS
        ------------------------------------------------- */

        document.addEventListener('click', event => {
            if (
                event.defaultPrevented ||
                hasModifier(event) ||
                !(event.target instanceof Element)
            ) return;

            const anchor = event.target.closest(
                'a[href^="#"]'
            );

            if (
                !anchor ||
                dock.contains(anchor) ||
                anchor.classList.contains('skip-link')
            ) return;

            const hash = anchor.getAttribute('href');

            if (navigateToHash(hash)) {
                event.preventDefault();
            }
        });


        /* -------------------------------------------------
           REDIMENSIONAMENTO RESPONSIVO
        ------------------------------------------------- */

        function updateDockSize() {
            resizeFrame = 0;

            if (!measureDock()) return;

            dock.classList.add('is-resizing');

            if (gesture?.started) {
                paintDimensions(
                    geometry.items[gesture.originalIndex]
                );

                if (dragFrame) {
                    cancelAnimationFrame(dragFrame);
                    dragFrame = 0;
                }

                renderDrag();
            } else {
                moveSliderToIndex(activeIndex);
            }

            if (resizeReleaseFrame) {
                cancelAnimationFrame(resizeReleaseFrame);
            }

            resizeReleaseFrame = requestAnimationFrame(() => {
                resizeReleaseFrame = 0;
                dock.classList.remove('is-resizing');
            });

            if (navigationLock?.section) {
                const destination = getTargetScroll(
                    navigationLock.section
                );

                if (
                    Math.abs(
                        destination - navigationLock.destination
                    ) > 4
                ) {
                    navigationLock.destination = destination;
                    navigationLock.startedAt = performance.now();

                    window.scrollTo({
                        top: destination,
                        behavior: getScrollBehavior()
                    });
                }
            }

            scheduleScrollSpy();
        }

        function scheduleResize() {
            if (resizeFrame) return;

            resizeFrame = requestAnimationFrame(
                updateDockSize
            );
        }

        window.addEventListener(
            'resize',
            scheduleResize,
            passive
        );

        window.addEventListener(
            'orientationchange',
            scheduleResize,
            passive
        );

        if ('ResizeObserver' in window) {
            const observer = new ResizeObserver(
                scheduleResize
            );

            observer.observe(dock);

            if (header) {
                observer.observe(header);
            }
        }

        document.fonts?.ready.then(scheduleResize);


        /* -------------------------------------------------
           RESTAURAÇÃO E CICLO DE VIDA
        ------------------------------------------------- */

        window.addEventListener('hashchange', () => {
            if (!navigateToHash(location.hash, false)) {
                scheduleScrollSpy();
            }
        });

        window.addEventListener('pageshow', () => {
            cancelGesture();
            navigationLock = null;
            scheduleResize();
        });

        window.addEventListener('blur', cancelGesture);

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                cancelGesture();
                navigationLock = null;

                if (scrollFrame) {
                    cancelAnimationFrame(scrollFrame);
                    scrollFrame = 0;
                }
            } else {
                scheduleResize();
            }
        });


        /* -------------------------------------------------
           INICIALIZAÇÃO DA DOCK
        ------------------------------------------------- */

        if ('PointerEvent' in window) {
            initializePointerEvents();
        } else {
            initializeLegacyEvents();
        }

        window.addEventListener(
            'scroll',
            scheduleScrollSpy,
            passive
        );

        measureDock();

        setActive(getVisibleSectionIndex());

        scheduleResize();
    }


    /* =====================================================
       07. REVEAL BIDIRECIONAL / STAGGER

       Os delays de 0, 90, 180 e 270ms são definidos
       pelo CSS através da variável --reveal-delay.
    ===================================================== */

    function initializeRevealAnimations() {
        const elements = $$('.reveal');

        if (!elements.length) return;

        let observer = null;

        function configureAnimations() {
            observer?.disconnect();
            observer = null;

            root.classList.remove('reveal-enabled');

            if (
                reducedMotion.matches ||
                !('IntersectionObserver' in window)
            ) {
                elements.forEach(element => {
                    element.classList.add('is-visible');
                });

                return;
            }

            const viewportHeight = window.innerHeight;

            const visibility = elements.map(element => {
                const rect = element.getBoundingClientRect();

                return (
                    rect.bottom > 0 &&
                    rect.top < viewportHeight
                );
            });

            elements.forEach((element, index) => {
                element.classList.toggle(
                    'is-visible',
                    visibility[index]
                );
            });

            root.classList.add('reveal-enabled');

            observer = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    entry.target.classList.toggle(
                        'is-visible',
                        entry.isIntersecting
                    );
                });
            }, {
                root: null,
                rootMargin: '0px 0px -12px 0px',
                threshold: [0, 0.05]
            });

            elements.forEach(element => {
                observer.observe(element);
            });
        }

        configureAnimations();

        listenMediaQuery(
            reducedMotion,
            configureAnimations
        );
    }


    /* =====================================================
       08. CONTROLE DOS EFEITOS AMBIENTAIS

       Pausa animações contínuas fora da viewport.
    ===================================================== */

    function initializeAmbientMotion() {
        if (!('IntersectionObserver' in window)) return;

        const targets = $$(
            '#inicio, .map-preview, .contact-panel'
        );

        if (!targets.length) return;

        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                entry.target.classList.toggle(
                    'motion-paused',
                    !entry.isIntersecting
                );
            });
        }, {
            root: null,
            rootMargin: '0px',
            threshold: 0
        });

        targets.forEach(element => {
            observer.observe(element);
        });
    }


    /* =====================================================
       09. GERENCIADOR CENTRAL DE MODAIS

       Dialog nativo.
       ESC, clique externo, foco e bloqueio de scroll.
       Suporte a modais sobrepostos.
    ===================================================== */

    function createModalManager() {
        const dialogs = $$('dialog.modal');

        const previousFocus = new WeakMap();
        const backdropPress = new WeakMap();

        let lockedPosition = null;

        function hasOpenDialogs() {
            return dialogs.some(dialog => dialog.open);
        }

        function lockPageScroll() {
            if (lockedPosition !== null) return;

            lockedPosition = getScrollY();

            document.body.classList.add('modal-open');
        }

        function unlockPageScroll() {
            if (
                hasOpenDialogs() ||
                lockedPosition === null
            ) return;

            const position = lockedPosition;

            lockedPosition = null;

            document.body.classList.remove('modal-open');

            if (Math.abs(getScrollY() - position) > 1) {
                window.scrollTo({
                    top: position,
                    behavior: 'instant'
                });
            }
        }

        function open(
            dialog,
            trigger = document.activeElement
        ) {
            if (
                !dialog ||
                dialog.open ||
                typeof dialog.showModal !== 'function'
            ) return false;

            previousFocus.set(
                dialog,
                trigger instanceof HTMLElement
                    ? trigger
                    : null
            );

            lockPageScroll();

            try {
                dialog.showModal();
            } catch {
                previousFocus.delete(dialog);
                unlockPageScroll();
                return false;
            }

            dialog.scrollTop = 0;

            focusWithoutScrolling(
                $('.modal-close', dialog)
            );

            return true;
        }

        function close(dialog) {
            if (dialog?.open) {
                dialog.close();
            }
        }

        function isOutsideDialog(event, dialog) {
            const rect = dialog.getBoundingClientRect();

            return (
                event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom
            );
        }

        dialogs.forEach(dialog => {
            const pressEvent = 'PointerEvent' in window
                ? 'pointerdown'
                : 'mousedown';

            dialog.addEventListener(pressEvent, event => {
                backdropPress.set(
                    dialog,
                    event.target === dialog &&
                    isOutsideDialog(event, dialog)
                );
            }, passive);

            dialog.addEventListener('click', event => {
                const startedOutside =
                    backdropPress.get(dialog);

                backdropPress.delete(dialog);

                if (
                    startedOutside &&
                    event.target === dialog &&
                    isOutsideDialog(event, dialog)
                ) {
                    close(dialog);
                }
            });

            dialog.addEventListener('cancel', event => {
                event.preventDefault();
                close(dialog);
            });

            dialog.addEventListener('close', () => {
                if (dialog.open) return;

                backdropPress.delete(dialog);

                const trigger = previousFocus.get(dialog);

                previousFocus.delete(dialog);

                unlockPageScroll();

                if (
                    trigger?.isConnected &&
                    !trigger.closest('dialog:not([open])')
                ) {
                    focusWithoutScrolling(trigger);
                }
            });
        });

        return Object.freeze({ open, close });
    }


    /* =====================================================
       10. SELETOR DE MAPAS

       Google Maps e Apple Maps.
    ===================================================== */

    function createMapController(modalManager) {
        const dialog = $('#map-dialog');
        const title = $('#map-title');
        const address = $('#map-address-text');

        const googleLink = $('#google-maps-link');
        const appleLink = $('#apple-maps-link');

        return function openMap(trigger) {
            if (
                !dialog ||
                !title ||
                !address ||
                !googleLink ||
                !appleLink
            ) return;

            const key = trigger.dataset.map;

            if (
                !Object.prototype.hasOwnProperty.call(
                    CONFIG.locations,
                    key
                )
            ) return;

            const location = CONFIG.locations[key];

            title.textContent = location.name;
            address.textContent = location.address;

            googleLink.href = location.googleMaps;
            appleLink.href = location.appleMaps;

            [googleLink, appleLink].forEach(link => {
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
            });

            modalManager.open(dialog, trigger);
        };
    }


    /* =====================================================
       11. DOCUMENTOS JURÍDICOS

       Termos de Uso e Política de Privacidade.
    ===================================================== */

    function createLegalController(modalManager) {
        const dialog = $('#legal-dialog');
        const title = $('#legal-title');
        const content = $('#legal-content');

        const documents = Object.freeze({
            terms: {
                title: 'Termos de Uso',
                template: '#terms-template'
            },

            privacy: {
                title: 'Política de Privacidade',
                template: '#privacy-template'
            }
        });

        return function openLegal(trigger) {
            if (!dialog || !title || !content) return;

            const type = trigger.dataset.legal;

            if (
                !Object.prototype.hasOwnProperty.call(
                    documents,
                    type
                )
            ) return;

            const definition = documents[type];
            const template = $(definition.template);

            if (!template?.content) return;

            title.textContent = definition.title;

            content.replaceChildren(
                template.content.cloneNode(true)
            );

            modalManager.open(dialog, trigger);
        };
    }


    /* =====================================================
       12. FORMULÁRIO INTELIGENTE DE ORÇAMENTO
    ===================================================== */

    function createQuoteController(modalManager) {
        const dialog = $('#quote-dialog');
        const form = $('#quote-form');

        if (!dialog || !form) return null;

        const status = $('#form-status');
        const statusText = $('#form-status-text');
        const statusActions = $('#form-status-actions');

        const messageLink = $('#whatsapp-message-link');
        const fallback = $('#whatsapp-fallback');

        const fields = {
            name: $('#quote-name', form),
            company: $('#quote-company', form),
            segment: $('#quote-segment', form),
            campaign: $('#quote-campaign', form),
            duration: $('#quote-duration', form),
            plan: $('#quote-plan', form),
            point: $('#quote-point', form)
        };

        if (Object.values(fields).some(field => !field)) {
            return null;
        }

        const controls = $$(
            'input, select, textarea',
            form
        );

        const creativeRadios = $$(
            'input[name="creative"]',
            form
        );

        if (fallback) {
            const url = getWhatsAppUrl();

            if (url) {
                fallback.href = url;
                fallback.hidden = false;
                fallback.target = '_blank';
                fallback.rel = 'noopener noreferrer';
            } else {
                fallback.hidden = true;
                fallback.removeAttribute('href');
            }
        }


        /* -------------------------------------------------
           MENSAGENS DE STATUS
        ------------------------------------------------- */

        function clearStatus() {
            if (!status) return;

            status.hidden = true;
            status.classList.remove('is-error');

            if (statusText) {
                statusText.textContent = '';
            } else {
                status.textContent = '';
            }

            if (statusActions) {
                statusActions.hidden = true;
            }

            if (messageLink) {
                messageLink.hidden = true;
                messageLink.removeAttribute('href');
            }
        }

        function setStatus(
            message,
            isError = false,
            whatsappUrl = null
        ) {
            if (!status) return;

            status.classList.toggle('is-error', isError);

            if (statusText) {
                statusText.textContent = message;
            } else {
                status.textContent = message;
            }

            status.hidden = false;

            if (statusActions) {
                statusActions.hidden = !whatsappUrl;
            }

            if (messageLink) {
                messageLink.hidden = !whatsappUrl;

                if (whatsappUrl) {
                    messageLink.href = whatsappUrl;
                } else {
                    messageLink.removeAttribute('href');
                }
            }

            // Compatibilidade com o HTML das versões anteriores.
            if (whatsappUrl && !messageLink) {
                const link = document.createElement('a');

                link.href = whatsappUrl;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                link.className = 'inline-link';

                link.textContent =
                    'Abrir WhatsApp novamente.';

                status.append(
                    document.createTextNode(' '),
                    link
                );
            }
        }


        /* -------------------------------------------------
           VALIDAÇÃO DOS CAMPOS
        ------------------------------------------------- */

        function clearFieldError(field) {
            if (
                !field ||
                typeof field.setCustomValidity !== 'function'
            ) return;

            field.setCustomValidity('');
            field.classList.remove('is-invalid');
            field.removeAttribute('aria-invalid');
        }

        function markFieldError(field, message) {
            if (!field) return;

            field.setCustomValidity(message);
            field.classList.add('is-invalid');

            field.setAttribute('aria-invalid', 'true');
        }

        function resetValidation() {
            controls.forEach(clearFieldError);
        }

        const textRules = [
            {
                field: fields.name,
                minimum: 3,
                maximum: 100,
                message: 'Informe o nome do responsável.'
            },
            {
                field: fields.company,
                minimum: 2,
                maximum: 120,
                message: 'Informe o nome da empresa ou marca.'
            },
            {
                field: fields.segment,
                minimum: 2,
                maximum: 100,
                message: 'Informe o segmento de atuação.'
            }
        ];

        function validateForm() {
            resetValidation();
            clearStatus();

            textRules.forEach(rule => {
                const value = normalizeText(rule.field.value);

                rule.field.value = value;

                if (value.length < rule.minimum) {
                    markFieldError(
                        rule.field,
                        rule.message
                    );
                } else if (value.length > rule.maximum) {
                    markFieldError(
                        rule.field,
                        `Utilize no máximo ${rule.maximum} caracteres.`
                    );
                }
            });

            if (!fields.campaign.value) {
                markFieldError(
                    fields.campaign,
                    'Selecione o objetivo da campanha.'
                );
            }

            if (!fields.duration.value) {
                markFieldError(
                    fields.duration,
                    'Selecione o período de veiculação.'
                );
            }

            if (
                creativeRadios.length &&
                !creativeRadios.some(radio => radio.checked)
            ) {
                markFieldError(
                    creativeRadios[0],
                    'Informe se já possui arte ou vídeo.'
                );
            }

            const invalidFields = controls.filter(
                field => !field.validity.valid
            );

            invalidFields.forEach(field => {
                field.classList.add('is-invalid');
                field.setAttribute('aria-invalid', 'true');
            });

            if (invalidFields.length) {
                setStatus(
                    'Revise os campos obrigatórios antes de continuar.',
                    true
                );

                form.reportValidity();

                return false;
            }

            return true;
        }

        form.addEventListener('input', event => {
            const field = event.target;

            if (!controls.includes(field)) return;

            if (field.type === 'radio') {
                creativeRadios.forEach(clearFieldError);
            } else {
                clearFieldError(field);
            }

            clearStatus();
        });


        /* -------------------------------------------------
           PRÉ-SELEÇÃO DE PLANOS E PONTOS
        ------------------------------------------------- */

        function selectOption(select, value) {
            if (!select || !value) return false;

            const normalizeOption = text =>
                normalizeText(text)
                    .replace(/[–—]/g, '-')
                    .toLowerCase();

            const normalized = normalizeOption(value);

            const option = Array.from(select.options).find(
                item =>
                    normalizeOption(item.value) === normalized ||
                    normalizeOption(item.textContent) === normalized
            );

            if (!option) return false;

            select.value = option.value;

            clearFieldError(select);

            return true;
        }

        function openQuote(trigger) {
            clearStatus();
            resetValidation();

            if (trigger.dataset.plan) {
                selectOption(
                    fields.plan,
                    trigger.dataset.plan
                );
            }

            if (trigger.dataset.point) {
                selectOption(
                    fields.point,
                    trigger.dataset.point
                );
            }

            // Preserva os dados preenchidos anteriormente.
            modalManager.open(dialog, trigger);
        }


        /* -------------------------------------------------
           EXTRAÇÃO DOS DADOS
        ------------------------------------------------- */

        function getFormData() {
            const data = new FormData(form);

            return {
                name: normalizeText(data.get('name')),

                company: normalizeText(data.get('company')),

                segment: normalizeText(data.get('segment')),

                campaign: normalizeText(data.get('campaign')),

                duration: normalizeText(data.get('duration')),

                plan: normalizeText(data.get('plan')) ||
                    'Ainda não definido',

                point: normalizeText(data.get('point')) ||
                    'Ainda não definido',

                creative: normalizeText(data.get('creative')) ||
                    'Ainda não definido'
            };
        }


        /* -------------------------------------------------
           MENSAGEM COMERCIAL DO WHATSAPP
        ------------------------------------------------- */

        function buildWhatsAppMessage(data) {
            return [
                '*VÉRTICE MÍDIA | SOLICITAÇÃO DE PROPOSTA*',

                '',

                'Olá! Gostaria de solicitar uma proposta de veiculação publicitária em mídia DOOH.',

                '',

                '*DADOS DO ANUNCIANTE*',

                `Responsável: ${data.name}`,
                `Empresa / Marca: ${data.company}`,
                `Segmento de atuação: ${data.segment}`,

                '',

                '*INFORMAÇÕES DA CAMPANHA*',

                `Objetivo: ${data.campaign}`,
                `Tempo de veiculação: ${data.duration}`,
                `Plano de interesse: ${data.plan}`,
                `Ponto comercial: ${data.point}`,
                `Arte / Vídeo: ${data.creative}`,

                '',

                'Gostaria de receber informações sobre disponibilidade dos pontos, frequência de inserções, condições comerciais e valores de veiculação.',

                '',

                'Aguardo o retorno da equipe comercial. Obrigado!'
            ].join('\n');
        }


        /* -------------------------------------------------
           SUBMISSÃO DO FORMULÁRIO
        ------------------------------------------------- */

        form.addEventListener('submit', event => {
            event.preventDefault();

            if (!validateForm()) return;

            const data = getFormData();
            const message = buildWhatsAppMessage(data);
            const whatsappUrl = getWhatsAppUrl(message);

            if (!whatsappUrl) {
                setStatus(
                    'Não foi possível abrir o atendimento comercial.',
                    true
                );

                return;
            }

            // Prepara os links alternativos antes da abertura.
            setStatus(
                'Sua solicitação está pronta. Revise os dados e envie a mensagem pelo WhatsApp.',
                false,
                whatsappUrl
            );

            try {
                window.open(
                    whatsappUrl,
                    '_blank',
                    'noopener,noreferrer'
                );
            } catch {
                // O link alternativo permanece disponível.
            }

            /*
             * Não limpa os campos automaticamente.
             * O envio definitivo acontece no WhatsApp.
             */
        });

        return openQuote;
    }


    /* =====================================================
       13. MÍDIA KIT / EXPORTAÇÃO PDF

       Template único.
       Renderização sob demanda.
       Documento A4 independente da interface.
    ===================================================== */

    function createMediaKitController(modalManager) {
        const dialog = $('#mediakit-dialog');
        const template = $('#mediakit-template');
        const preview = $('#mediakit-preview');

        const printRoot = $('#mediakit-print-root');
        const printButton = $('#mediakit-print');
        const status = $('#mediakit-status');

        if (
            !dialog ||
            !template?.content ||
            !preview ||
            !printRoot ||
            !printButton
        ) return null;

        let originalTitle = document.title;
        let printRequested = false;


        /* -------------------------------------------------
           STATUS DA EXPORTAÇÃO
        ------------------------------------------------- */

        function clearStatus() {
            if (!status) return;

            status.hidden = true;
            status.textContent = '';
            status.classList.remove('is-error');
        }

        function showError(message) {
            if (!status) return;

            status.textContent = message;
            status.hidden = false;
            status.classList.add('is-error');
        }


        /* -------------------------------------------------
           DADOS COMERCIAIS DINÂMICOS
        ------------------------------------------------- */

        function populateMediaKit(container) {
            const year = String(new Date().getFullYear());

            $$('[data-kit-year]', container).forEach(element => {
                element.textContent = year;
            });

            const phone = formatCommercialPhone(
                CONFIG.whatsappNumber
            );

            const whatsappUrl = getWhatsAppUrl();

            $$('[data-kit-whatsapp]', container).forEach(link => {
                if (phone && whatsappUrl) {
                    link.href = whatsappUrl;
                    link.textContent = phone;
                    link.hidden = false;

                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                } else {
                    link.removeAttribute('href');
                    link.textContent = '';
                    link.hidden = true;
                }
            });

            const websiteUrl = getPublishedWebsiteUrl();

            $$('[data-kit-website]', container).forEach(link => {
                if (!websiteUrl) {
                    link.removeAttribute('href');
                    link.textContent = '';
                    link.hidden = true;
                    return;
                }

                link.href = websiteUrl;

                link.textContent = websiteUrl
                    .replace(/^https:\/\//, '')
                    .replace(/\/$/, '');

                link.hidden = false;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
            });

            initializeBrandLogos(container);
        }


        /* -------------------------------------------------
           RENDERIZAÇÃO SOB DEMANDA
        ------------------------------------------------- */

        function ensureMediaKit(container) {
            if (!container.firstElementChild) {
                container.replaceChildren(
                    template.content.cloneNode(true)
                );
            }

            populateMediaKit(container);
        }

        function openMediaKit(trigger) {
            clearStatus();

            ensureMediaKit(preview);
            ensureMediaKit(printRoot);

            if (modalManager.open(dialog, trigger)) {
                root.classList.add('print-mediakit');
            }
        }


        /* -------------------------------------------------
           PREPARAÇÃO DO DOCUMENTO PDF
        ------------------------------------------------- */

        function preparePrintDocument() {
            ensureMediaKit(printRoot);

            root.classList.add('print-mediakit');

            if (!printRequested) {
                originalTitle = document.title;
            }

            const year = new Date().getFullYear();

            document.title =
                `Vertice-Midia-Midia-Kit-${year}`;

            printRequested = true;
        }

        function restoreDocumentTitle() {
            if (!printRequested) return;

            document.title = originalTitle;

            printRequested = false;
        }

        function finishPrinting() {
            restoreDocumentTitle();

            if (!dialog.open) {
                root.classList.remove('print-mediakit');
            }
        }


        /* -------------------------------------------------
           BOTÃO SALVAR / BAIXAR PDF
        ------------------------------------------------- */

        printButton.addEventListener('click', () => {
            if (!dialog.open) return;

            clearStatus();

            if (typeof window.print !== 'function') {
                showError(
                    'A impressão não está disponível neste navegador. Utilize um navegador compatível com exportação em PDF.'
                );

                return;
            }

            preparePrintDocument();

            try {
                /*
                 * As regras @media print do style.css
                 * exibem somente #mediakit-print-root.
                 */

                window.print();

            } catch {
                finishPrinting();

                showError(
                    'Não foi possível abrir a impressão. Utilize a função de impressão do navegador para salvar o documento em PDF.'
                );
            }
        });


        /* -------------------------------------------------
           EVENTOS NATIVOS DE IMPRESSÃO
        ------------------------------------------------- */

        window.addEventListener('beforeprint', () => {
            if (dialog.open) {
                preparePrintDocument();
            }
        });

        window.addEventListener(
            'afterprint',
            finishPrinting
        );

        const printMediaQuery = window.matchMedia('print');

        listenMediaQuery(printMediaQuery, event => {
            if (event.matches) {
                if (dialog.open) {
                    preparePrintDocument();
                }
            } else {
                finishPrinting();
            }
        });


        /* -------------------------------------------------
           LIMPEZA AO FECHAR O MODAL
        ------------------------------------------------- */

        dialog.addEventListener('close', () => {
            if (dialog.open) return;

            root.classList.remove('print-mediakit');

            restoreDocumentTitle();
            clearStatus();
        });

        return openMediaKit;
    }


    /* =====================================================
       14. REDES SOCIAIS OFICIAIS
    ===================================================== */

    function initializeSocialLinks() {
        function configureLink(selector, url) {
            const element = $(selector);

            if (!element) return;

            if (!isValidExternalUrl(url)) {
                element.hidden = true;
                element.removeAttribute('href');
                return;
            }

            element.hidden = false;

            element.href = url;
            element.target = '_blank';
            element.rel = 'noopener noreferrer';

            element.removeAttribute('aria-disabled');
            element.removeAttribute('tabindex');
        }

        configureLink(
            '#instagram-link',
            CONFIG.instagramUrl
        );

        configureLink(
            '#whatsapp-link',
            getWhatsAppUrl()
        );

        configureLink(
            '#linkedin-link',
            CONFIG.linkedinUrl
        );

        configureLink(
            '#whatsapp-fallback',
            getWhatsAppUrl()
        );
    }


    /* =====================================================
       15. DELEGAÇÃO CENTRAL DE EVENTOS

       Todos os botões de abertura e fechamento
       dos modais utilizam um listener compartilhado.
    ===================================================== */

    function initializeModalActions(modalManager) {
        const openQuote =
            createQuoteController(modalManager);

        const openMap =
            createMapController(modalManager);

        const openLegal =
            createLegalController(modalManager);

        const openMediaKit =
            createMediaKitController(modalManager);

        document.addEventListener('click', event => {
            if (
                event.defaultPrevented ||
                !(event.target instanceof Element)
            ) return;

            const trigger = event.target.closest(
                '[data-close], ' +
                '[data-quote], ' +
                '[data-map], ' +
                '[data-legal], ' +
                '[data-mediakit]'
            );

            if (!trigger || trigger.disabled) return;

            if (trigger.hasAttribute('data-close')) {
                event.preventDefault();

                modalManager.close(
                    trigger.closest('dialog')
                );

                return;
            }

            if (trigger.hasAttribute('data-quote')) {
                event.preventDefault();

                openQuote?.(trigger);

                return;
            }

            if (trigger.hasAttribute('data-map')) {
                event.preventDefault();

                openMap(trigger);

                return;
            }

            if (trigger.hasAttribute('data-legal')) {
                event.preventDefault();

                openLegal(trigger);

                return;
            }

            if (trigger.hasAttribute('data-mediakit')) {
                event.preventDefault();

                openMediaKit?.(trigger);
            }
        });
    }


    /* =====================================================
       16. INICIALIZAÇÃO GERAL
    ===================================================== */

    let initialized = false;

    function initializeApp() {
        if (initialized) return;

        initialized = true;

        initializeTheme();

        initializeMediaImages();

        initializeHeroGlow();

        initializeDock();

        initializeRevealAnimations();

        initializeAmbientMotion();

        initializeSocialLinks();

        const modalManager = createModalManager();

        initializeModalActions(modalManager);

        updateCurrentYear();
    }


    /* =====================================================
       17. DOM READY

       Compatível com script defer e carregamento
       convencional no final do documento.
    ===================================================== */

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded',
            initializeApp,
            { once: true }
        );
    } else {
        initializeApp();
    }

})();

/* =========================================================
   FIM DO SCRIPT.JS
   VÉRTICE MÍDIA | VERSÃO 6.0
========================================================= */