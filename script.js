/* Abdullah's portfolio — responsive behavior and lightweight animations.
   All sections, links, typing titles and existing interactions are retained. */
(() => {
    "use strict";

    const root = document.documentElement;
    const body = document.body;
    const header = document.querySelector("header");
    const menu = document.getElementById("menu");
    const navbar = document.getElementById("navbar");
    const menuIcon = menu?.querySelector("i") || menu;
    const modeIcon = document.getElementById("mode");
    const themeButton = document.getElementById("themeToggle") || modeIcon;
    const topButton = document.getElementById("scrollTop");
    const hero = document.querySelector(".hero");
    const portrait = document.querySelector(".image-box");
    const typing = document.getElementById("typing");
    const navLinks = Array.from(document.querySelectorAll("#navbar a[href^='#']"));
    const mobileLayout = window.matchMedia("(max-width: 1100px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const supportsObserver = "IntersectionObserver" in window;
    const originalTitle = document.title;
    let menuOpen = false;

    root.classList.add("js-enabled");

    function onMediaChange(query, callback) {
        if (query.addEventListener) query.addEventListener("change", callback);
        else if (query.addListener) query.addListener(callback);
    }

    /* The loader never waits indefinitely for a map, font or external image. */
    const loader = document.getElementById("loader");
    let loaderDismissed = false;
    function dismissLoader() {
        if (!loader || loaderDismissed) return;
        loaderDismissed = true;
        loader.style.opacity = "0";
        loader.style.visibility = "hidden";
        loader.style.pointerEvents = "none";
        loader.setAttribute("aria-hidden", "true");
        window.setTimeout(() => { loader.hidden = true; }, 250);
    }
    window.setTimeout(dismissLoader, reducedMotion.matches ? 0 : 400);

    /* Mobile navigation: preserve the original active class and icon states. */
    function setMenu(open, returnFocus = false) {
        if (!menu || !navbar) return;
        menuOpen = Boolean(open && mobileLayout.matches);
        navbar.classList.toggle("active", menuOpen);
        body.classList.toggle("menu-open", menuOpen);
        menu.setAttribute("aria-expanded", String(menuOpen));
        menu.setAttribute("aria-label", menuOpen ? "Close navigation" : "Open navigation");
        menuIcon?.classList.toggle("fa-bars", !menuOpen);
        menuIcon?.classList.toggle("fa-times", menuOpen);

        const hideNavigation = mobileLayout.matches && !menuOpen;
        navbar.inert = hideNavigation;
        if (hideNavigation) navbar.setAttribute("aria-hidden", "true");
        else navbar.removeAttribute("aria-hidden");
        if (returnFocus && mobileLayout.matches) menu.focus();
    }
    menu?.addEventListener("click", () => setMenu(!menuOpen));
    navLinks.forEach(link => link.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && menuOpen) setMenu(false, true);
    });
    document.addEventListener("pointerdown", event => {
        if (menuOpen && !header?.contains(event.target)) setMenu(false);
    }, { passive: true });
    document.addEventListener("focusin", event => {
        if (menuOpen && !header?.contains(event.target)) setMenu(false);
    });
    onMediaChange(mobileLayout, () => setMenu(false));
    setMenu(false);

    /* Theme selection survives reloads; blocked storage never breaks the page. */
    function applyTheme(theme) {
        const isLight = theme === "light";
        body.classList.toggle("light", isLight);
        body.classList.toggle("dark", !isLight);
        root.style.colorScheme = isLight ? "light" : "dark";
        modeIcon?.classList.toggle("fa-moon", !isLight);
        modeIcon?.classList.toggle("fa-sun", isLight);
        themeButton?.setAttribute("aria-pressed", String(isLight));
        themeButton?.setAttribute("aria-label", isLight ? "Switch to dark mode" : "Switch to light mode");
    }
    let savedTheme = body.classList.contains("light") ? "light" : "dark";
    try {
        const preference = localStorage.getItem("abdullah-portfolio-theme");
        if (preference === "light" || preference === "dark") savedTheme = preference;
    } catch { /* Private browsing can restrict storage. */ }
    applyTheme(savedTheme);
    themeButton?.addEventListener("click", () => {
        const theme = body.classList.contains("light") ? "dark" : "light";
        applyTheme(theme);
        try { localStorage.setItem("abdullah-portfolio-theme", theme); } catch { /* Optional persistence. */ }
    });

    /* One passive scroll listener updates the header, navigation and top button. */
    const navSections = navLinks.map(link => ({
        link,
        section: document.getElementById(link.getAttribute("href").slice(1)),
        top: 0
    })).filter(item => item.section);
    let scrollFrame = 0;
    let measurementFrame = 0;
    let headerHeight = header?.offsetHeight || 80;
    let activeLink = null;
    let heroBottom = hero ? hero.offsetTop + hero.offsetHeight : 0;

    function measureLayout() {
        measurementFrame = 0;
        const nextHeight = header?.offsetHeight || 80;
        if (nextHeight !== headerHeight || !root.style.getPropertyValue("--header-height")) {
            headerHeight = nextHeight;
            root.style.setProperty("--header-height", `${headerHeight}px`);
        }
        navSections.forEach(item => {
            item.top = item.section.getBoundingClientRect().top + window.scrollY;
        });
        if (hero) heroBottom = hero.getBoundingClientRect().bottom + window.scrollY;
        scheduleScrollUpdate();
    }

    function scheduleMeasurement() {
        if (!measurementFrame) measurementFrame = requestAnimationFrame(measureLayout);
    }

    function updateScrollState() {
        scrollFrame = 0;
        const y = window.scrollY;
        header?.classList.toggle("is-scrolled", y > 80);
        if (topButton) {
            const showTop = y > 300;
            topButton.classList.toggle("is-visible", showTop);
            topButton.hidden = !showTop;
        }
        let current = navSections[0]?.link || null;
        for (const item of navSections) {
            if (item.top <= y + headerHeight + 24) current = item.link;
        }
        if (current !== activeLink) {
            navLinks.forEach(link => {
                const active = link === current;
                link.classList.toggle("active", active);
                if (active) link.setAttribute("aria-current", "location");
                else link.removeAttribute("aria-current");
            });
            activeLink = current;
        }
        if (hero && y < heroBottom && finePointer.matches && !reducedMotion.matches) {
            hero.style.backgroundPositionY = `${Math.round(y * 0.3)}px`;
        }
    }

    function scheduleScrollUpdate() {
        if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScrollState);
    }
    window.addEventListener("scroll", scheduleScrollUpdate, { passive: true });
    window.addEventListener("resize", scheduleMeasurement, { passive: true });
    window.addEventListener("load", scheduleMeasurement, { once: true });
    window.addEventListener("pageshow", () => { dismissLoader(); scheduleMeasurement(); });
    if ("ResizeObserver" in window) {
        const layoutObserver = new ResizeObserver(scheduleMeasurement);
        layoutObserver.observe(body);
        if (header) layoutObserver.observe(header);
    }
    document.fonts?.ready.then(scheduleMeasurement).catch(() => {});
    measureLayout();

    topButton?.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
    });

    /* Existing anchor links retain their destinations; empty placeholders are safe. */
    document.querySelectorAll("a[href^='#']").forEach(anchor => {
        anchor.addEventListener("click", event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return;
            const href = anchor.getAttribute("href");
            if (!href || href === "#") {
                event.preventDefault();
                return;
            }
            let target;
            try { target = document.getElementById(decodeURIComponent(href.slice(1))); }
            catch { return; }
            if (!target) return;
            event.preventDefault();
            target.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
            if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
            target.focus({ preventScroll: true });
        });
    });

    /* Reveal each card once, without repeatedly measuring every card on scroll. */
    const revealElements = Array.from(document.querySelectorAll(
        ".about-container, .skill, .service-card, .project-card, .timeline-item, .certificate-card, .experience-card, .info-box"
    ));
    let revealObserver;
    function revealAll() {
        revealElements.forEach(element => element.classList.add("is-revealed"));
        revealObserver?.disconnect();
    }
    if (supportsObserver && !reducedMotion.matches) {
        revealObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-revealed");
                revealObserver.unobserve(entry.target);
            });
        }, { rootMargin: "0px 0px -32px 0px", threshold: 0.01 });
        revealElements.forEach(element => {
            if (element.getBoundingClientRect().top < window.innerHeight - 32) {
                element.classList.add("is-revealed");
            } else {
                element.classList.add("reveal-pending");
                revealObserver.observe(element);
            }
        });
    } else revealAll();

    /* Counters preserve their original suffix, including the 100% Passion label. */
    const counterItems = Array.from(document.querySelectorAll(".counter-box h2")).map(element => {
        const original = element.textContent.trim();
        const match = original.match(/^(.*?)(\d+(?:\.\d+)?)(.*)$/);
        return match ? { element, original, prefix: match[1], target: Number(match[2]), suffix: match[3] } : null;
    }).filter(Boolean);
    let countersStarted = false;
    let counterFrame = 0;
    let counterObserver;
    function finishCounters() {
        cancelAnimationFrame(counterFrame);
        counterFrame = 0;
        counterItems.forEach(item => { item.element.textContent = item.original; });
    }
    function animateCounters() {
        if (countersStarted) return;
        countersStarted = true;
        counterObserver?.disconnect();
        if (reducedMotion.matches) { finishCounters(); return; }
        const started = performance.now();
        function frame(now) {
            const progress = Math.min((now - started) / 1200, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            counterItems.forEach(item => {
                item.element.textContent = `${item.prefix}${Math.round(item.target * eased)}${item.suffix}`;
            });
            if (progress < 1 && !reducedMotion.matches) counterFrame = requestAnimationFrame(frame);
            else finishCounters();
        }
        counterFrame = requestAnimationFrame(frame);
    }
    const counterSection = document.getElementById("counter");
    if (counterSection && supportsObserver && !reducedMotion.matches) {
        counterObserver = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) animateCounters();
        }, { threshold: 0.08 });
        counterObserver.observe(counterSection);
    } else finishCounters();

    /* Derive widths from each displayed percentage, not a reused CSS class. */
    const skillItems = Array.from(document.querySelectorAll(".skill")).map(skill => {
        const labels = skill.querySelectorAll(".skill-info span");
        const bar = skill.querySelector(".progress-bar");
        const track = skill.querySelector(".progress");
        const value = Number.parseFloat(labels[labels.length - 1]?.textContent || "");
        if (!bar || !Number.isFinite(value)) return null;
        const percentage = Math.max(0, Math.min(value, 100));
        bar.style.animation = "none";
        bar.style.transition = reducedMotion.matches ? "none" : "width 1000ms ease";
        bar.dataset.targetWidth = `${percentage}%`;
        if (track) {
            track.setAttribute("role", "progressbar");
            track.setAttribute("aria-label", labels[0]?.textContent.trim() || "Skill proficiency");
            track.setAttribute("aria-valuemin", "0");
            track.setAttribute("aria-valuemax", "100");
            track.setAttribute("aria-valuenow", String(percentage));
        }
        return { skill, bar, percentage };
    }).filter(Boolean);
    let skillObserver;
    function finishSkills() {
        skillItems.forEach(item => { item.bar.style.width = `${item.percentage}%`; });
        skillObserver?.disconnect();
    }
    if (supportsObserver && !reducedMotion.matches) {
        const byElement = new Map(skillItems.map(item => [item.skill, item]));
        skillObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                const item = byElement.get(entry.target);
                if (item) item.bar.style.width = `${item.percentage}%`;
                skillObserver.unobserve(entry.target);
            });
        }, { threshold: 0.1 });
        skillItems.forEach(item => {
            item.bar.style.width = "0%";
            skillObserver.observe(item.skill);
        });
    } else finishSkills();

    /* Native contact-form POST is preserved. Never reset fields before the
       browser sends them, and let the form service confirm actual delivery. */

    /* Original typing titles; pause timers when the hero or tab is not visible. */
    const words = [
        "Software Engineer (Student)",
        "Frontend Developer",
        "Web Designer",
        "Bootstrap Developer",
        "Office Management"
    ];
    let wordIndex = 0;
    let charIndex = 0;
    let deleting = false;
    let typingTimer = 0;
    let heroVisible = !hero || (hero.getBoundingClientRect().bottom > 0 && hero.getBoundingClientRect().top < window.innerHeight);
    typing?.setAttribute("aria-live", "off");

    function typeText() {
        typingTimer = 0;
        if (!typing || reducedMotion.matches || document.hidden || !heroVisible) return;
        const word = words[wordIndex];
        charIndex += deleting ? -1 : 1;
        charIndex = Math.max(0, Math.min(charIndex, word.length));
        typing.textContent = word.slice(0, charIndex);
        typing.setAttribute("aria-label", word);
        let delay = deleting ? 55 : 100;
        if (!deleting && charIndex === word.length) {
            deleting = true;
            delay = 1300;
        } else if (deleting && charIndex === 0) {
            deleting = false;
            wordIndex = (wordIndex + 1) % words.length;
            delay = 220;
        }
        typingTimer = window.setTimeout(typeText, delay);
    }

    /* The full-viewport glow cannot create horizontal scrolling. */
    const glow = document.createElement("div");
    glow.id = "mouseGlow";
    glow.setAttribute("aria-hidden", "true");
    body.appendChild(glow);
    let glowFrame = 0;
    let pointerX = 0;
    let pointerY = 0;
    document.addEventListener("pointermove", event => {
        if (!finePointer.matches || reducedMotion.matches || document.hidden || event.pointerType === "touch") return;
        pointerX = event.clientX;
        pointerY = event.clientY;
        if (glowFrame) return;
        glowFrame = requestAnimationFrame(() => {
            glowFrame = 0;
            glow.style.setProperty("--glow-x", `${pointerX}px`);
            glow.style.setProperty("--glow-y", `${pointerY}px`);
            glow.classList.add("is-visible");
        });
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => glow.classList.remove("is-visible"));
    portrait?.addEventListener("pointerenter", event => {
        if (finePointer.matches && !reducedMotion.matches && event.pointerType !== "touch") portrait.classList.add("is-tilted");
    });
    portrait?.addEventListener("pointerleave", () => portrait.classList.remove("is-tilted"));

    function updateAnimationActivity() {
        clearTimeout(typingTimer);
        typingTimer = 0;
        if (typing && reducedMotion.matches) {
            typing.textContent = words[0];
            typing.setAttribute("aria-label", words[0]);
            wordIndex = 0;
            charIndex = words[0].length;
            deleting = false;
        } else if (typing && !document.hidden && heroVisible) {
            typingTimer = window.setTimeout(typeText, 100);
        }
        if (portrait) {
            portrait.classList.toggle("has-float", !reducedMotion.matches);
            portrait.style.animationPlayState = heroVisible && !document.hidden && !reducedMotion.matches ? "running" : "paused";
            if (reducedMotion.matches || !finePointer.matches) portrait.classList.remove("is-tilted");
        }
        if (document.hidden || reducedMotion.matches || !finePointer.matches) {
            cancelAnimationFrame(glowFrame);
            glowFrame = 0;
            glow.classList.remove("is-visible");
        }
        if (hero && (reducedMotion.matches || !finePointer.matches)) hero.style.backgroundPositionY = "0px";
    }
    if (hero && supportsObserver) {
        const heroObserver = new IntersectionObserver(entries => {
            heroVisible = entries[0].isIntersecting;
            updateAnimationActivity();
        }, { threshold: 0 });
        heroObserver.observe(hero);
    }
    onMediaChange(finePointer, updateAnimationActivity);
    onMediaChange(reducedMotion, () => {
        if (reducedMotion.matches) {
            revealAll();
            finishCounters();
            finishSkills();
            skillItems.forEach(item => { item.bar.style.transition = "none"; });
        }
        updateAnimationActivity();
    });
    updateAnimationActivity();

    /* Ripple coordinates work for taps, mouse clicks and keyboard activation. */
    document.querySelectorAll(".btn, .btn2").forEach(button => {
        button.addEventListener("click", event => {
            if (reducedMotion.matches) return;
            const rect = button.getBoundingClientRect();
            const diameter = Math.max(rect.width, rect.height) * 2;
            const x = event.detail === 0 ? rect.width / 2 : event.clientX - rect.left;
            const y = event.detail === 0 ? rect.height / 2 : event.clientY - rect.top;
            const circle = document.createElement("span");
            circle.className = "button-ripple";
            circle.setAttribute("aria-hidden", "true");
            circle.style.width = circle.style.height = `${diameter}px`;
            circle.style.left = `${x - diameter / 2}px`;
            circle.style.top = `${y - diameter / 2}px`;
            button.appendChild(circle);
            window.setTimeout(() => circle.remove(), 650);
        });
    });

    document.addEventListener("visibilitychange", () => {
        document.title = document.hidden ? "Come Back 😊" : originalTitle;
        updateAnimationActivity();
        if (!document.hidden) scheduleMeasurement();
    });

    const copyright = document.querySelector(".copyright");
    if (copyright) copyright.textContent = `© ${new Date().getFullYear()} Abdullah Sagheer | All Rights Reserved.`;
    console.log("Portfolio Loaded Successfully 🚀");
})();
