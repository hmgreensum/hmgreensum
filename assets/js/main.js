(() => {
  const header = document.querySelector(".site-header");
  const notice = document.querySelector(".notice");
  const progress = document.querySelector(".scroll-progress");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width: 760px)");
  const nav = document.getElementById("main-nav");
  const toggle = document.querySelector(".menu-toggle");
  function updateBars() {
    document.documentElement.style.setProperty("--header-height", `${header.offsetHeight}px`);
    document.documentElement.style.setProperty("--notice-height", `${notice.offsetHeight}px`);
  }
  const barsObserver = new ResizeObserver(updateBars);
  barsObserver.observe(header);
  barsObserver.observe(notice);
  updateBars();

  const sectionLinks = [...nav.querySelectorAll('a[href^="#"]')];
  const sections = sectionLinks.map((link) => ({
    link,
    target: document.querySelector(link.hash),
  }));
  function updateActiveSection() {
    const marker = header.offsetHeight + Math.min(innerHeight * 0.2, 160);
    const current = sections
      .filter(({ target }) => target && target.getBoundingClientRect().top <= marker)
      .at(-1);
    sectionLinks.forEach((link) => {
      const active = link === current?.link;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  let queued = false;
  let progressValue = 0;
  let progressAnchor = { y: 0, value: 0 };
  let scrollRange = Math.max(0, document.documentElement.scrollHeight - innerHeight);
  function updateScroll() {
    const y = Math.max(0, scrollY);
    // Rebased segments keep layout-only changes from moving the header indicator.
    if (y >= progressAnchor.y) {
      const remaining = scrollRange - progressAnchor.y;
      progressValue =
        progressAnchor.value +
        (1 - progressAnchor.value) * (remaining > 0 ? (y - progressAnchor.y) / remaining : 0);
    } else {
      progressValue = progressAnchor.y > 0 ? (progressAnchor.value * y) / progressAnchor.y : 0;
    }
    if (y === 0) progressValue = 0;
    progressValue = Math.max(0, Math.min(1, progressValue));
    progress.style.transform = `scaleX(${progressValue})`;
    header.classList.toggle("is-scrolled", y > 50);
    updateActiveSection();
    queued = false;
  }
  function rebaseProgress() {
    scrollRange = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    progressAnchor = { y: Math.max(0, scrollY), value: progressValue };
    updateActiveSection();
  }
  addEventListener(
    "scroll",
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(updateScroll);
      }
    },
    { passive: true },
  );
  addEventListener("resize", rebaseProgress);
  new ResizeObserver(rebaseProgress).observe(document.body);
  updateScroll();
  function setMenu(open, focus = false) {
    header.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    nav.inert = mobile.matches && !open;
    if (focus) toggle.focus({ preventScroll: true });
  }
  toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
  nav.querySelectorAll("a").forEach((link) =>
    link.addEventListener("click", () => {
      if (mobile.matches) setMenu(false, true);
    }),
  );
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false, header.classList.contains("menu-open"));
  });
  document.addEventListener("pointerdown", (event) => {
    if (mobile.matches && !header.contains(event.target)) setMenu(false);
  });
  header.addEventListener("focusout", (event) => {
    if (mobile.matches && event.relatedTarget && !header.contains(event.relatedTarget))
      setMenu(false);
  });
  mobile.addEventListener("change", () => setMenu(false));
  setMenu(false);
  document.querySelectorAll('[role="tablist"]').forEach((tablist) => {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const indicator = document.createElement("span");
    indicator.className = "tab-indicator";
    indicator.setAttribute("aria-hidden", "true");
    tablist.append(indicator);
    function positionIndicator() {
      const selected = tabs.find((tab) => tab.getAttribute("aria-selected") === "true");
      if (!selected) return;
      indicator.style.width = `${selected.offsetWidth}px`;
      indicator.style.transform = `translateX(${selected.offsetLeft}px)`;
    }
    const tabSizeObserver = new ResizeObserver(positionIndicator);
    tabSizeObserver.observe(tablist);
    tabs.forEach((tab) => tabSizeObserver.observe(tab));
    positionIndicator();
    requestAnimationFrame(() => tablist.classList.add("indicator-ready"));
    document.fonts.ready.then(positionIndicator);
    function select(tab) {
      tabs.forEach((item) => {
        const active = item === tab;
        item.setAttribute("aria-selected", String(active));
        item.tabIndex = active ? 0 : -1;
        const panel = document.getElementById(item.getAttribute("aria-controls"));
        panel.hidden = !active;
        if (active) {
          panel.classList.remove("entering");
          void panel.offsetWidth;
          panel.classList.add("entering");
        }
      });
      positionIndicator();
    }
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => select(tab));
      tab.addEventListener("keydown", (event) => {
        let next;
        if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
        if (event.key === "ArrowLeft") next = (index + tabs.length - 1) % tabs.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = tabs.length - 1;
        if (next !== undefined) {
          event.preventDefault();
          select(tabs[next]);
          tabs[next].focus();
        }
      });
    });
  });
  document.querySelectorAll("details").forEach((details) => {
    const summary = details.querySelector("summary");
    let animation;
    let expanded = details.open;
    summary.addEventListener("click", (event) => {
      event.preventDefault();
      const start = details.getBoundingClientRect().height;
      animation?.cancel();
      expanded = !expanded;
      summary.setAttribute("aria-expanded", String(expanded));
      details.classList.toggle("is-expanded", expanded);
      if (reducedMotion.matches) {
        details.open = expanded;
        return;
      }
      details.open = true;
      const border = parseFloat(getComputedStyle(details).borderBottomWidth) || 0;
      const end = expanded
        ? details.getBoundingClientRect().height
        : summary.getBoundingClientRect().height + border;
      animation = details.animate([{ height: `${start}px` }, { height: `${end}px` }], {
        duration: 300,
        easing: "cubic-bezier(.25,.8,.25,1)",
      });
      animation.onfinish = () => {
        details.open = expanded;
        animation = null;
      };
    });
  });
  document.querySelectorAll("[data-carousel]").forEach((carousel) => {
    const viewport = carousel.querySelector(".carousel-viewport");
    const originals = [...viewport.querySelectorAll(".carousel-slide")];
    const total = originals.length;
    function duplicate(slide) {
      const clone = slide.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      clone.querySelectorAll("img").forEach((img) => (img.alt = ""));
      return clone;
    }
    viewport.prepend(...originals.map(duplicate));
    viewport.append(...originals.map(duplicate));
    const slides = [...viewport.children];
    let physical = total,
      index = 0,
      timer,
      frame;
    const modulo = (value) => ((value % total) + total) % total;
    const offset = (i) => slides[i].offsetLeft - slides[0].offsetLeft;
    function normalize() {
      if (!viewport.clientWidth) return;
      if (physical < total || physical >= total * 2) {
        physical = total + index;
        viewport.scrollTo({ left: offset(physical), behavior: "instant" });
      }
    }
    function goTo(target) {
      normalize();
      physical += target - index;
      physical = Math.max(0, Math.min(slides.length - 1, physical));
      index = modulo(target);
      viewport.scrollTo({
        left: offset(physical),
        behavior: reducedMotion.matches ? "instant" : "smooth",
      });
    }
    const previous = carousel.querySelector("[data-prev]");
    const next = carousel.querySelector("[data-next]");
    previous.disabled = next.disabled = false;
    previous.addEventListener("click", () => goTo(index - 1));
    next.addEventListener("click", () => goTo(index + 1));
    viewport.addEventListener("keydown", (event) => {
      const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: total - 1 }[
        event.key
      ];
      if (target !== undefined) {
        event.preventDefault();
        goTo(target);
      }
    });
    viewport.addEventListener(
      "scroll",
      () => {
        clearTimeout(timer);
        timer = setTimeout(normalize, 180);
        if (frame) return;
        frame = requestAnimationFrame(() => {
          physical = slides.reduce(
            (best, slide, i) =>
              Math.abs(offset(i) - viewport.scrollLeft) <
              Math.abs(offset(best) - viewport.scrollLeft)
                ? i
                : best,
            0,
          );
          index = modulo(physical);
          frame = 0;
        });
      },
      { passive: true },
    );
    new ResizeObserver(() => {
      if (!viewport.clientWidth) return;
      physical = total + index;
      viewport.scrollTo({ left: offset(physical), behavior: "instant" });
    }).observe(viewport);
  });
})();

/* Scroll distance controls progress; an easing follower avoids snapping on fast scroll. */
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced.matches) return;
  const selectors =
    ".speech, .intro-message, .intro-question img, .intro-question h2, .system-banner > *, .feature-number, .interview-points, .interview-grid > figure";
  const entries = [...document.querySelectorAll(selectors)].map((el) => {
    el.classList.add("scroll-motion");
    let x = 0;
    if (el.matches(".interview-points")) x = -85;
    else if (el.matches(".interview-grid > figure, .intro-question h2")) x = 85;
    return { el, value: 0, max: 0, x };
  });
  const lines = [];
  lines.forEach((line) => line.classList.add("flow-copy"));
  let raf = 0,
    previous = 0;
  function tick(time) {
    const dt = previous ? Math.min(50, time - previous) : 16;
    previous = time;
    const blend = 1 - Math.exp(-dt / 260);
    let unsettled = false;
    entries.forEach((item) => {
      const rect = item.el.getBoundingClientRect();
      // Layout position ignores our own transforms, preventing animation feedback.
      let top = 0,
        node = item.el;
      while (node) {
        top += node.offsetTop;
        node = node.offsetParent;
      }
      const y = top - scrollY;
      const distance = Math.min(innerHeight * 0.5, 420);
      let target = Math.max(0, Math.min(1, (innerHeight * 0.91 - y) / distance));
      if (item.el.matches(".speech"))
        target = Math.max(0, Math.min(1, (innerHeight * 0.86 - y) / (innerHeight * 0.3)));
      item.max = Math.max(item.max, target);
      target = item.max;
      item.value += (target - item.value) * blend;
      if (Math.abs(target - item.value) > 0.001) unsettled = true;
      else item.value = target;
      const p = item.value,
        ease = 1 - Math.pow(1 - p, 2);
      item.el.style.setProperty("--motion-opacity", String(ease));
      item.el.style.setProperty("--motion-x", `${item.x * (1 - ease)}px`);
      item.el.style.setProperty("--motion-y", `${(item.x ? 12 : 65) * (1 - ease)}px`);
      if (item.el.matches(".feature-number")) {
        item.el.style.setProperty(
          "--motion-sway",
          `${Math.sin(p * Math.PI * 4) * 13 * (1 - p)}deg`,
        );
        item.el.classList.toggle(
          "balloon-visible",
          p > 0.3 && rect.bottom > 0 && rect.top < innerHeight,
        );
      }
    });
    const card = document.querySelector(".interview-points");
    const cardProgress = entries.find((e) => e.el === card)?.value || 0;
    lines.forEach((line, i) => {
      const p = Math.max(0, Math.min(1, (cardProgress - 0.12 - i * 0.09) / 0.55));
      line.style.setProperty("--flow-position", `${(1 - p) * 100}%`);
    });
    raf = unsettled ? requestAnimationFrame(tick) : 0;
    if (!raf) previous = 0;
  }
  function wake() {
    if (!raf) raf = requestAnimationFrame(tick);
  }
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", wake);
  wake();
  document.fonts.ready.then(wake);
  addEventListener("load", wake);
  reduced.addEventListener("change", (event) => {
    if (event.matches) {
      cancelAnimationFrame(raf);
      entries.forEach((e) => e.el.classList.remove("scroll-motion"));
      lines.forEach((e) => e.classList.remove("flow-copy"));
    }
  });
})();

/* Education copy enters in reading order, independent of scroll velocity. */
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced.matches || !("IntersectionObserver" in window)) return;
  const groups = [...document.querySelectorAll(".feature-section, .all-in-one-block")]
    .map((section) => {
      const titles = [...section.querySelectorAll(":scope > h2, :scope > h3")];
      const body = section.querySelector(":scope > p:not(.goal-pill)");
      if (!titles.length || !body) return null;
      const visuals = [...section.children].filter((el) =>
        el.matches(".photo-pair, .venn, .goal-pill, .class-process, .program-stages"),
      );
      [...titles, body, ...visuals].forEach((el) => el.classList.add("education-copy-pending"));
      return { titles, body, visuals };
    })
    .filter(Boolean);
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        const group = groups.find((group) => group.titles[0] === entry.target);
        group.titles.forEach((title, i) =>
          title.animate(
            [
              { opacity: 0, transform: "translateY(38px)" },
              { opacity: 1, transform: "translateY(0)" },
            ],
            {
              duration: 650,
              delay: i * 80,
              easing: "cubic-bezier(.22,.61,.36,1)",
              fill: "forwards",
            },
          ),
        );
        const bodyDelay = 420 + (group.titles.length - 1) * 80;
        group.body.animate(
          [
            { opacity: 0, transform: "translateY(-24px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          {
            delay: bodyDelay,
            duration: 650,
            easing: "cubic-bezier(.22,.61,.36,1)",
            fill: "forwards",
          },
        );
        group.visuals.forEach((visual) =>
          visual.animate(
            [
              { opacity: 0, transform: "translateY(24px)" },
              { opacity: 1, transform: "translateY(0)" },
            ],
            {
              delay: bodyDelay + 220,
              duration: 650,
              easing: "cubic-bezier(.22,.61,.36,1)",
              fill: "forwards",
            },
          ),
        );
      });
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0.1 },
  );
  groups.forEach((group) => observer.observe(group.titles[0]));
  reduced.addEventListener("change", (event) => {
    if (!event.matches) return;
    observer.disconnect();
    groups.forEach(({ titles, body, visuals }) =>
      [...titles, body, ...visuals].forEach((el) => {
        el.getAnimations().forEach((animation) => animation.cancel());
        el.classList.remove("education-copy-pending");
      }),
    );
  });
})();

/* A single wheel event produces one bounded movement; no scroll animation loop. */
(() => {
  const desktop = matchMedia("(hover: hover) and (pointer: fine)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  addEventListener(
    "wheel",
    (event) => {
      if (
        !desktop.matches ||
        reduced.matches ||
        !event.cancelable ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        !event.deltaY ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY)
      )
        return;
      if (
        event.target.closest(".carousel-viewport, .table-scroll, .tabs, dialog, textarea, select")
      )
        return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
      event.preventDefault();
      scrollBy({ top: event.deltaY * unit * 0.9, behavior: "instant" });
    },
    { passive: false },
  );
})();

/* Discourage casual image saving without intercepting scrolling or gallery swipes. */
(() => {
  document.querySelectorAll("img").forEach(image => {
    image.draggable = false;
    image.classList.add("protected-image");
    image.closest("figure, .artwork-frame")?.classList.add("protected-image-wrap");
  });
  const isImageGesture = target => target instanceof Element &&
    !!target.closest("img, .artwork-frame, .protected-image-wrap");
  document.addEventListener("contextmenu", event => {
    if (isImageGesture(event.target)) event.preventDefault();
  });
  document.addEventListener("dragstart", event => {
    if (isImageGesture(event.target)) event.preventDefault();
  });
})();
