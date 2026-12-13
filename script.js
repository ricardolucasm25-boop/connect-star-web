const WHATSAPP_NUMBER = "51967967540";

// Edita el texto en un solo lugar. Una cadena vacía oculta la oferta.
const PROMO_ESTACIONAL = "Navidad Connect Star: instalación gratis hasta el 31 de diciembre";

const TEMPORADA = { nombre: "navidad", hasta: "2026-12-31" };
const finTemporada = Date.parse(TEMPORADA.hasta + "T23:59:59.999-05:00");
const vista = new URLSearchParams(window.location.search).get("temporada");
const root = document.documentElement;
const qs = (selector, scope = document) => scope.querySelector(selector);
const qsa = (selector, scope = document) => [...scope.querySelectorAll(selector)];
/* Se consulta en vivo (no una sola vez): el sistema puede cambiar la preferencia con la página abierta. */
const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const onMotionChange = (handler) => motionQuery.addEventListener?.("change", handler);

const openWhatsApp = (text) => {
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
};

// Se ejecuta tras la franja, antes de analizar el resto de la página.
const promoStrip = qs("#promoEstacional");
const promoText = PROMO_ESTACIONAL.trim();
let refreshCanvas, stopChristmas;
let lowBattery = false;
const dayMs = 86400000;
const refreshSeason = () => {
  const previous = root.getAttribute("data-temporada");
  const active = vista === "navidad" || (vista !== "off" &&
    TEMPORADA.nombre === "navidad" && Date.now() <= finTemporada);
  if (active) root.setAttribute("data-temporada", "navidad");
  else root.removeAttribute("data-temporada");
  if (previous && !active) {
    stopChristmas?.();
    refreshCanvas?.();
  }
  promoStrip.hidden = !active || !promoText;
  const badge = qs(".promo-insignia");
  if (badge) {
    badge.hidden = promoStrip.hidden;
    qs("strong", badge).textContent = active ? "Promo Navidad" : "";
    qs("span", badge).textContent = active ? promoText.replace(/^Navidad Connect Star:\s*/, "") : "";
    const days = Math.floor((finTemporada - Date.now()) / dayMs);
    const countdown = qs(".countdown", badge);
    countdown.textContent = !active || days < 0 ? "" : days === 0 ? "último día" :
      days === 1 ? "queda 1 día" : `quedan ${days} días`;
  }
  qsa(".guirnalda, .saludo").forEach(el => { el.hidden = !active; });
};
qs(".promo-text", promoStrip).textContent = promoText;
qs("#promoEstacionalBtn").addEventListener("click", () => {
  refreshSeason();
  if (!promoStrip.hidden) {
    openWhatsApp(`Hola Connect Star, vi la promoción "${promoText}" y quiero aprovecharla. ¿Validamos cobertura?`);
  }
});
// También caduca si la pestaña queda abierta al cambiar de año.
function watchExpiry() {
  refreshSeason();
  const remaining = finTemporada + 1 - Date.now();
  if (remaining > 0) setTimeout(watchExpiry, (remaining - 1) % dayMs + 1);
}
if (vista !== "off" && Date.now() <= finTemporada) {
  watchExpiry();
  document.addEventListener("visibilitychange", refreshSeason);
  window.addEventListener("pageshow", refreshSeason);
} else {
  refreshSeason();
}

function initLanding() {
refreshSeason();

const passive = { passive: true };
const inside = x => x >= 16 && x <= innerWidth - 16;
const primary = e => e.isPrimary !== false && e.button === 0 && inside(e.clientX);
const vibrate = () => {
  if (!motionQuery.matches) window.navigator?.vibrate?.(8);
};
const pausedEffects = () => motionQuery.matches || root.classList.contains("motion-paused");

/* Navidad. Solo se agregan partículas en la campaña activa. */
if (root.getAttribute("data-temporada") === "navidad") {
  const charms = qsa(".guirnalda i");
  const sparks = new Set();
  const layers = [];
  const dustObserver = "IntersectionObserver" in window && new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle("falling", entry.isIntersecting);
  });
  const quiet = () => {
    for (const spark of sparks) spark.remove();
    sparks.clear();
    charms.forEach(charm => charm.classList.remove("swing"));
  };
  stopChristmas = () => {
    quiet();
    dustObserver?.disconnect?.();
    layers.forEach(el => el.remove());
  };
  const syncDust = () => {
    if (root.getAttribute("data-temporada") !== "navidad") return;
    root.classList.toggle("save-power", lowBattery);
    if (pausedEffects() || document.hidden) quiet();
    if (lowBattery || pausedEffects() || layers.length) return;
    qsa(".section-pad, .client-strip, .site-footer").forEach(section => {
      const layer = document.createElement("div");
      layer.className = "light-dust";
      layer.setAttribute("aria-hidden", "true");
      for (let i = 0; i < 9; i++) {
        const mote = document.createElement("i");
        mote.style.left = (3 + (i * 37 + layers.length * 13) % 93) + "%";
        mote.style.animationDelay = -(i * 6.7 + layers.length) + "s";
        layer.append(mote);
      }
      section.append(layer);
      layers.push(layer);
      if (dustObserver) dustObserver.observe(layer);
      else layer.classList.add("falling");
    });
  };
  syncDust();
  onMotionChange(syncDust);
  document.addEventListener("visibilitychange", syncDust);
  qs("#heroPause").addEventListener("click", quiet);
  if (window.navigator?.getBattery) window.navigator.getBattery().then(battery => {
    const check = () => {
      lowBattery = !battery.charging && battery.level <= .2;
      syncDust();
    };
    battery.addEventListener("levelchange", check);
    battery.addEventListener("chargingchange", check);
    check();
  }).catch(() => { /* API restringida. Se conserva la densidad baja. */ });
  charms.forEach(charm => {
    const swing = () => {
      if (!pausedEffects()) charm.classList.add("swing");
    };
    charm.addEventListener("pointerenter", swing, passive);
    charm.addEventListener("pointerdown", swing, passive);
    charm.addEventListener("animationend", () => charm.classList.remove("swing"));
  });
  const empty = "body,main,section,.section-heading,.hero-grid,.benefits-layout,.site-footer,.faq-list,.contact-points";
  let tap;
  document.addEventListener("pointerdown", e => {
    tap = primary(e) && !pausedEffects() && e.target.matches(empty) ?
      { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
  }, passive);
  document.addEventListener("pointercancel", () => { tap = null; }, passive);
  document.addEventListener("pointerup", e => {
    if (tap?.id !== e.pointerId || pausedEffects() || root.getAttribute("data-temporada") !== "navidad") return;
    const {x,y} = tap;
    tap = null;
    if (Math.hypot(x - e.clientX, y - e.clientY) > 8 || sparks.size > 16) return;
    for (let i = 0; i < 4; i++) {
      const angle = (i + Math.random() * .6) * Math.PI / 2;
      const spark = document.createElement("i");
      spark.className = "gold-spark";
      spark.setAttribute("aria-hidden", "true");
      spark.style.left = x + "px";
      spark.style.top = y + "px";
      spark.style.setProperty("--dx", 35 * Math.cos(angle) + "px");
      spark.style.setProperty("--dy", 35 * Math.sin(angle) + "px");
      document.body.append(spark);
      sparks.add(spark);
      setTimeout(() => { spark.remove(); sparks.delete(spark); }, 600);
    }
  }, passive);
}

/* ---------- Menú móvil ---------- */

const header = qs(".site-header");
const navToggle = qs(".nav-toggle");

const menu = qs("#mainNav");
const desktop = window.matchMedia("(min-width: 961px)");
let folding, swipe;
const setMenu = (isOpen) => {
  const wasOpen = header.classList.contains("is-open");
  swipe = null;
  folding?.cancel();
  menu.style.transform = "";
  const animate = !desktop.matches && !motionQuery.matches && menu.animate;
  const closing = wasOpen && !isOpen && animate;
  header.classList.toggle("is-folding", !!closing);
  header.classList.toggle("is-open", isOpen);
  menu.inert = !!closing;
  if (animate && (isOpen || closing)) {
    const folded = { transform: "scaleY(.04)", opacity: 0 };
    const full = { transform: "scaleY(1)", opacity: 1 };
    folding = menu.animate(isOpen ? [folded, full] : [full, folded],
      { duration: isOpen ? 245 : 160, easing: "ease-out" });
    folding.onfinish = () => {
      header.classList.remove("is-folding");
      menu.inert = false;
    };
  }
  navToggle?.setAttribute("aria-expanded", String(isOpen));
  navToggle?.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
};

navToggle?.addEventListener("click", () => setMenu(!header.classList.contains("is-open")));

header?.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && header.classList.contains("is-open")) {
    setMenu(false);
    navToggle?.focus();
  }
});

qsa(".main-nav a, .header-phone").forEach((link) => {
  link.addEventListener("click", () => setMenu(false));
});

// Cierra el desplegable al salir de la cabecera y al pasar a escritorio.
document.addEventListener("pointerdown", (event) => {
  if (header?.classList.contains("is-open") && !header.contains(event.target)) setMenu(false);
}, passive);
document.addEventListener("focusin", (event) => {
  if (header?.classList.contains("is-open") && !header.contains(event.target)) setMenu(false);
});
desktop.addEventListener("change", () => setMenu(false));
onMotionChange(() => { if (motionQuery.matches) folding?.finish(); });
menu.addEventListener("pointerdown", e => {
  if (!desktop.matches && primary(e)) swipe = { x: e.clientX, y: e.clientY, id: e.pointerId };
}, passive);
menu.addEventListener("pointermove", e => {
  if (swipe?.id !== e.pointerId) return;
  const dx = Math.abs(e.clientX - swipe.x);
  if (dx < 10 || dx < Math.abs(e.clientY - swipe.y)) return;
  menu.setPointerCapture(e.pointerId);
  if (!motionQuery.matches) menu.style.transform = `scaleY(${Math.max(.76, 1 - dx / innerWidth)})`;
}, passive);
const endSwipe = e => {
  if (swipe?.id !== e.pointerId) return;
  const dx = Math.abs(e.clientX - swipe.x);
  const close = e.type === "pointerup" && dx > 48 && dx > Math.abs(e.clientY - swipe.y);
  swipe = null;
  menu.style.transform = "";
  if (close) { setMenu(false); navToggle.focus({ preventScroll: true }); }
};
menu.addEventListener("pointerup", endSwipe, passive);
menu.addEventListener("pointercancel", endSwipe, passive);
// El desplazamiento de un menú largo sigue siendo nativo.
let touchStart;
menu.addEventListener("touchstart", e => {
  const point = e.touches[0];
  touchStart = e.touches.length === 1 && inside(point.clientX) ? point.clientY : null;
}, passive);
menu.addEventListener("touchend", e => {
  if (touchStart != null && menu.scrollHeight <= menu.clientHeight &&
      touchStart - e.changedTouches[0].clientY > 52) setMenu(false);
  touchStart = null;
}, passive);

/* El carrusel mantiene la barra nativa y el teclado. El gesto horizontal se decide tras 7 px. */
const rail = qs(".plans-grid");
const dots = qs(".plan-dots");
const planCards = qsa(".plan-card");
const filterButtons = qsa(".filter-btn");
const planStatus = qs("#planStatus");
const mobile = window.matchMedia("(max-width: 740px)");
const mobileBar = qs(".mobile-bar");
let hintShown = false;
function hintOnce(track) {
  if (!("IntersectionObserver" in window)) return;
  const inspector = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || !mobile.matches || pausedEffects() || hintShown ||
        track.scrollWidth <= track.clientWidth || !track.animate) return;
    inspector.unobserve(track);
    hintShown = true;
    try {
      if (sessionStorage.getItem("cs-desliza")) return;
      sessionStorage.setItem("cs-desliza", "1");
    } catch { /* El almacenamiento privado puede estar bloqueado. */ }
    track.classList.add("hint");
    track.addEventListener("pointerdown", () => track.classList.remove("hint"), { once: true, passive: true });
  }, { threshold: .35 });
  inspector.observe(track);
}

// El centro se calcula respecto del carrusel, incluso si la ventana tiene barra de desplazamiento.
function carousel(track, controls, cards, label) {
  const center = () => {
    const box = track.getBoundingClientRect();
    return box.left + box.width / 2;
  };
  const offset = (card, axis) => {
    const box = card.getBoundingClientRect();
    return box.left + box.width / 2 - axis;
  };
  let current = 0, drag, settling, suppressClick = false;
  const stopGlide = () => {
    cancelAnimationFrame(settling);
    track.classList.remove("dragging");
    track.style.transform = "";
    drag = null;
  };
  const move = (index, instant = false) => {
    stopGlide();
    if (!mobile.matches || !cards[index] || cards[index].hidden) return;
    const left = track.scrollLeft + offset(cards[index], center());
    if (instant || motionQuery.matches) track.scrollLeft = left;
    else track.scrollTo({ left, behavior: "smooth" });
  };
  const buttons = cards.map((card, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", label(card, i));
    button.addEventListener("click", () => move(i));
    controls.append(button);
    return button;
  });
  const sync = () => {
    if (!mobile.matches) return;
    const axis = center();
    let nearest = Infinity;
    cards.forEach((card, i) => {
      if (card.hidden) return;
      const distance = Math.abs(offset(card, axis));
      if (distance < nearest) {
        nearest = distance;
        current = i;
      }
    });
    buttons.forEach((button, i) => {
      cards[i].classList.toggle("centered", i === current);
      if (i === current) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
  };
  const reset = () => {
    const recommended = cards.findIndex(card => !card.hidden && card.classList.contains("featured"));
    move(recommended >= 0 ? recommended : cards.findIndex(card => !card.hidden), true);
    sync();
  };
  hintOnce(track);
  track.classList.add("enhanced");
  track.addEventListener("pointerdown", e => {
    suppressClick = false;
    if (!mobile.matches || !primary(e) || track.scrollWidth <= track.clientWidth) return;
    const left = track.scrollLeft;
    cancelAnimationFrame(settling);
    track.classList.remove("returning");
    track.classList.add("dragging");
    track.style.transform = "";
    track.scrollLeft = left;
    const capture = e.target.closest(".plan-card,.review-card") || track;
    drag = { id: e.pointerId, capture, x: e.clientX, y: e.clientY, left,
      lastX: e.clientX, lastTime: e.timeStamp, speed: 0, max: track.scrollWidth - track.clientWidth };
  }, passive);
  track.addEventListener("pointermove", e => {
    if (drag?.id !== e.pointerId) return;
    const delta = drag.x - e.clientX;
    if (!drag.active) {
      const dy = Math.abs(e.clientY - drag.y);
      if (Math.max(Math.abs(delta), dy) < 7) return;
      if (dy >= Math.abs(delta)) return stopGlide();
      drag.active = suppressClick = true;
      drag.capture.setPointerCapture(e.pointerId);
    }
    const next = drag.left + delta;
    const bounded = Math.max(0, Math.min(drag.max, next));
    track.scrollLeft = bounded;
    if (!motionQuery.matches) {
      const pull = 28 * Math.tanh((bounded - next) / 88);
      track.style.transform = `translateX(${pull}px)`;
    }
    const dt = Math.max(8, e.timeStamp - drag.lastTime);
    drag.speed = .3 * drag.speed + .7 * (drag.lastX - e.clientX) / dt;
    drag.lastTime = e.timeStamp;
    drag.lastX = e.clientX;
    sync();
  }, passive);
  const release = e => {
    if (drag?.id !== e.pointerId) return;
    if (e.type === "lostpointercapture" && e.target !== drag.capture) return;
    if (!drag.active) return stopGlide();
    const glide = e.type === "pointerup" && e.timeStamp - drag.lastTime < 90 && !motionQuery.matches;
    const axis = center() + (glide ? Math.max(-1.6, Math.min(1.6, drag.speed)) * 160 : 0);
    const visible = cards.filter(card => !card.hidden);
    const closest = visible.reduce((a,b) => Math.abs(offset(a,axis)) <= Math.abs(offset(b,axis)) ? a : b);
    const start = track.scrollLeft;
    const distance = offset(closest, center());
    const startTime = performance.now();
    drag = null;
    track.classList.add("returning");
    track.style.transform = "";
    const settle = now => {
      const t = motionQuery.matches ? 1 : Math.min(1, (now - startTime) / 295);
      track.scrollLeft = start + distance * (1 - (1 - t) ** 3);
      sync();
      if (t < 1) settling = requestAnimationFrame(settle);
      else stopGlide();
    };
    settle(startTime);
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    track.addEventListener(type, release, passive);
  }
  // Un arrastre iniciado sobre WhatsApp nunca debe enviar al soltar.
  track.addEventListener("click", e => {
    if (suppressClick && e.detail) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  track.addEventListener("scroll", sync, passive);
  track.addEventListener("keydown", event => {
    if (!mobile.matches || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const step = event.key === "ArrowLeft" ? -1 : 1;
    let next = current + step;
    while (cards[next]?.hidden) next += step;
    if (!cards[next]) return;
    if (event.target !== track) qs(".btn-plan", cards[next])?.focus({ preventScroll: true });
    move(next);
  });
  cards.forEach((card, i) => {
    qs(".btn-plan", card)?.addEventListener("focus", () => {
      if (!drag) move(i, true);
    });
  });
  mobile.addEventListener("change", reset);
  window.addEventListener("resize", () => move(current, true), passive);
  reset();
  return { buttons, reset };
}

const plans = carousel(rail, dots, planCards, card => "Ver " + card.dataset.plan);
carousel(qs(".reviews-grid"), qs(".review-dots"), qsa(".review-card"), (_, i) => "Ver opinión " + (i + 1));


// Incluso en navegadores sin :has(), el teclado deja libre el formulario.
const trackFormFocus = () => {
  mobileBar.classList.toggle("editing", !!document.activeElement?.closest("form input, form select, form textarea"));
};
document.addEventListener("focusin", trackFormFocus);
document.addEventListener("focusout", () => requestAnimationFrame(trackFormFocus));

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (!button.classList.contains("is-active")) vibrate();
    const filter = button.dataset.filter;
    filterButtons.forEach((item) => {
      item.classList.toggle("is-active", item === button);
      item.setAttribute("aria-pressed", String(item === button));
    });
    let shown = 0;
    planCards.forEach((card, i) => {
      const visible = filter === "all" || card.dataset.type === filter;
      card.hidden = plans.buttons[i].hidden = !visible;
      if (!visible) return;
      if (!motionQuery.matches && card.animate) {
        card.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }],
          { duration: 330, delay: 45 * shown, fill: "backwards", easing: "ease-out" });
      }
      shown++;
    });
    dots.hidden = shown <= 1;
    planStatus.textContent = `Mostrando ${shown} ${shown === 1 ? "plan" : "planes"}`;
    plans.reset();

  });
});

/* ---------- WhatsApp por plan ---------- */

qsa("[data-whatsapp-plan]").forEach((button) => {
  button.setAttribute("aria-label", `Consultar ${button.closest(".plan-card").dataset.plan} por WhatsApp`);
  button.addEventListener("click", () => {
    vibrate();
    const plan = button.dataset.whatsappPlan;
    openWhatsApp(`Hola Connect Star, quiero información sobre ${plan}. Quisiera validar cobertura e instalación.`);
  });
});

/* ---------- CTAs con mensaje de WhatsApp contextual ---------- */

qsa("[data-wa-context]").forEach((button) => {
  button.addEventListener("click", () => openWhatsApp(button.dataset.waContext));
});

/* ---------- Comparador de velocidad ---------- */

const speedRange = qs("#speedRange");

if (speedRange) {
  const PLAN_MBPS = 500;
  const GAME_MB = 480000; // juego de 60 GB en megabits

  const fmtTime = (seconds) => {
    const min = Math.round(seconds / 60);
    if (min < 60) return `${min} min`;
    return `${Math.floor(min / 60)} h ${min % 60} min`;
  };

  const pop = (el) => {
    if (motionQuery.matches) return;
    const target = el.closest("strong") || el;
    target.animate?.([{ transform: "none" }, { transform: "scale(1.06)" }, { transform: "none" }], { duration: 280 });
  };

  const bubble = qs(".speed-bubble");
  const positionBubble = () => {
    const ratio = (speedRange.value - speedRange.min) / (speedRange.max - speedRange.min);
    const x = 22 + ratio * (speedRange.clientWidth - 44);
    bubble.style.transform = `translateX(calc(${x}px - 50%))`;
    bubble.textContent = speedRange.value + " Mbps";
  };
  // El input nativo admite saltos en la pista, arrastre y flechas.
  const slider = speedRange.closest(".speed-slider");
  speedRange.addEventListener("pointerdown", e => {
    if (!primary(e)) return;
    positionBubble();
    slider.classList.add("grabbing");
  }, passive);
  const drop = () => slider.classList.remove("grabbing");
  for (const type of ["pointerup", "pointercancel", "blur"]) window.addEventListener(type, drop, passive);
  window.addEventListener("resize", positionBubble, passive);
  const updateCompare = () => {
    positionBubble();
    const current = Number(speedRange.value);
    speedRange.setAttribute("aria-valuetext", `${current} megabits por segundo`);

    qs("#curSpeed").textContent = current;
    // hasta un decimal: redondear a entero llegaba a exagerar 2,5x como 3x
    const times = Math.max(1, Math.round((PLAN_MBPS / current) * 10) / 10);
    qs("#cmpX").textContent = String(times).replace(".", ",");
    qs("#cmpGame").textContent = fmtTime(GAME_MB / PLAN_MBPS);
    qs("#cmpGameNow").textContent = fmtTime(GAME_MB / current);
    qs("#cmpStreams").textContent = Math.floor(PLAN_MBPS / 25);
    qs("#cmpStreamsNow").textContent = Math.floor(current / 25);
    qs("#barNow").style.setProperty("--ratio", current / PLAN_MBPS);

    [qs("#cmpX"), qs("#cmpGame"), qs("#cmpStreams")].forEach(pop);
  };

  speedRange.addEventListener("input", updateCompare);
  updateCompare();

  qs("#compareCta")?.addEventListener("click", () => {
    openWhatsApp(
      `Hola Connect Star, hoy tengo ${speedRange.value} Mbps y quiero mejorar mi internet con el plan de 500 Mbps (promo 1000 Mbps x 3 meses). ¿Validamos cobertura?`
    );
  });
}

/* ---------- Simulador de lag ---------- */

const lagArena = qs("#lagArena");

if (lagArena) {
  const dotGood = qs("#dotGood");
  const dotBad = qs("#dotBad");
  const lagRange = qs("#lagRange");
  const lagVal = qs("#lagVal");
  const fields = qsa(".pane-field", lagArena);

  let lagMs = Number(lagRange?.value || 180);
  const history = []; // posiciones relativas {t, x, y} con x/y en 0..1
  let lastPos = { x: 0.5, y: 0.5 };

  const lagStatic = qs("#lagStatic");
  const lagStaticMs = qs("#lagStaticMs");
  const lagHint = qs(".lag-hint");

  // La cifra responde siempre; con movimiento reducido se sustituye la animación por una explicación estática.
  lagRange?.addEventListener("input", () => {
    lagMs = Number(lagRange.value);
    if (lagVal) lagVal.textContent = lagMs;
    if (lagStaticMs) lagStaticMs.textContent = lagMs;
    lagRange.setAttribute("aria-valuetext", `${lagMs} milisegundos de congestión simulada`);
  });

  const record = (event) => {
    if (!history.length) history.push({ t: 0, ...lastPos });
    const field = event.currentTarget;
    const rect = field.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    lastPos = { x, y };
    history.push({ t: performance.now(), x, y });
    if (history.length > 240) history.splice(0, history.length - 240);
    start();
  };

  fields.forEach((field) => {
    let contact;
    field.addEventListener("pointerdown", e => {
      if (!primary(e) || motionQuery.matches) return;
      contact = e.pointerId;
      field.setPointerCapture(contact);
      record(e);
    }, passive);
    field.addEventListener("pointermove", e => {
      if (!motionQuery.matches && (e.pointerType === "mouse" || e.pointerId === contact)) record(e);
    }, passive);
    field.addEventListener("lostpointercapture", () => { contact = null; }, passive);
  });

  const positionAt = (time) => {
    for (let i = history.length - 1; i >= 0; i -= 1) {
      if (history[i].t <= time) return history[i];
    }
    return history[0] || lastPos;
  };

  // Medidas del campo cacheadas: leerlas en cada frame fuerza reflow.
  let fieldW = 0;
  let fieldH = 0;
  const measure = () => {
    const field = fields[0];
    if (!field) return;
    fieldW = field.clientWidth;
    fieldH = field.clientHeight;
  };
  measure();
  window.addEventListener("resize", measure, { passive: true });
  qs(".lag-demo").addEventListener("toggle", measure);

  const place = (dot, pos) => {
    dot.style.transform = `translate(${pos.x * fieldW}px, ${pos.y * fieldH}px)`;
  };

  let running = false;
  let inView = false;
  let rafId = 0;
  const tick = () => {
    if (!running) return;
    const now = performance.now();
    // bufferbloat: el retraso ondula, no es constante
    const wobble = 1 + 0.35 * Math.sin(now / 300);
    place(dotGood, lastPos);
    place(dotBad, positionAt(now - lagMs * wobble));
    if (history.length && now - history[history.length - 1].t < lagMs * 1.35) {
      rafId = requestAnimationFrame(tick);
    } else running = false;
  };
  const start = () => {
    if (running || motionQuery.matches || document.hidden || !inView) return;
    running = true;
    measure();
    rafId = requestAnimationFrame(tick);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(rafId);
  };

  const applyLagMotion = () => {
    const reduced = motionQuery.matches;
    lagArena.hidden = reduced;
    if (lagHint) lagHint.hidden = reduced;
    if (lagStatic) lagStatic.hidden = !reduced;
    if (reduced) stop();
    else if (inView && !document.hidden) start();
  };

  // Solo anima cuando el simulador está en pantalla.
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          inView = e.isIntersecting;
          if (inView) start();
          else stop();
        }),
      { threshold: 0.1 }
    ).observe(lagArena);
  } else {
    inView = true;
    start();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else if (inView) start();
  });
  onMotionChange(applyLagMotion);
  applyLagMotion();
}

/* La ilustración JPG queda completa aunque el navegador no ofrezca canvas. */
const hero = qs(".hero-section");
const canvas = qs(".hero-fx");
const pause = qs("#heroPause");
const ctx = canvas.getContext("2d");

if (ctx) {
  const colors = ["#ae8cff", "#fa77df", "#57eaff", "#cdfdff"];
  const scene = qs(".hero-photo");
  const facts = qs(".hero-facts");
  const stars = Array.from({ length: 84 }, (_, i) => ({
    x: Math.random(), y: Math.random() * .78, phase: i * 2.4, size: Math.random() + .4,
  }));
  const strands = Array.from({ length: 24 }, (_, i) => ({
    phase: i * 1.61, speed: .07 + (i % 5) * .012, depth: (i % 7) / 7,
  }));
  let low = navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
  let width, height, horizon, ink, beam, frame, last = 0, time = 0, slow = 0;
  let inView = false, paused = false;
  let px = 0, py = 0, aimX = 0, aimY = 0;

  // La curva y las estrellas se pintan en el ciclo que ya tiene la portada.
  let finger, bend = 0, targetX = 0, targetY = 0;
  const trail = [];
  const glow = (x, y, count) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = count > 1 ? 24 + Math.random() * 35 : 12;
      trail.push({ x, y, birth: time, dx: r * Math.cos(angle), dy: r * Math.sin(angle) });
    }
    if (trail.length > 16) trail.splice(0, trail.length - 16);
  };
  const follow = e => {
    const rect = hero.getBoundingClientRect();
    targetX = e.clientX - rect.left;
    targetY = e.clientY - rect.top;
    if (Math.hypot(targetX - finger.x, targetY - finger.y) > 8) {
      glow(targetX, targetY, 1);
      finger.x = targetX;
      finger.y = targetY;
      finger.moved = true;
    }
  };
  hero.addEventListener("pointerdown", e => {
    if (!primary(e) || pausedEffects() || e.target.closest("button,a")) return;
    const rect = hero.getBoundingClientRect();
    targetX = e.clientX - rect.left;
    targetY = e.clientY - rect.top;
    finger = { id: e.pointerId, x: targetX, y: targetY };
    hero.setPointerCapture(e.pointerId);
    glow(targetX, targetY, 2);
  }, passive);
  const lift = e => {
    if (finger?.id !== e.pointerId) return;
    if (!finger.moved && e.type === "pointerup" && !pausedEffects()) glow(targetX, targetY, 7);
    finger = null;
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) hero.addEventListener(type, lift, passive);

  const size = () => {
    width = hero.clientWidth;
    height = hero.clientHeight;
    horizon = height - facts.offsetHeight - (mobile.matches ? 52 : 92);
    const ratio = Math.min(devicePixelRatio, low || mobile.matches ? 1 : 1.5, (low ? 1152 : 2048) / width);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ink = ctx.createLinearGradient(0, 0, width, 0);
    ink.addColorStop(0, colors[0]);
    ink.addColorStop(.42, colors[1]);
    ink.addColorStop(.78, colors[2]);
    ink.addColorStop(1, colors[3]);
    beam = ctx.createRadialGradient(0, 0, 0, 0, 0, 12);
    beam.addColorStop(0, "#ffffff");
    beam.addColorStop(.18, "#76ebffb0");
    beam.addColorStop(1, "#6d8fff00");
    draw();
  };

  // Las partículas comparten reloj, lienzo y pausa con la fibra.
  const sparkle = (x, y, r) => {
    ctx.fillRect(x - r, y - .65, 2 * r, 1.3);
    ctx.fillRect(x - .65, y - r * 1.4, 1.3, 2.8 * r);
  };
  const drawChristmas = () => {
    const narrow = mobile.matches;
    const sky = Math.max(1, horizon);
    const n = lowBattery ? 0 : low ? 14 : narrow ? 24 : 48;
    ctx.fillStyle = "#ffda86";
    for (let i = 0; i < n; i++) {
      const {x, y, size, phase} = stars[i];
      const drift = (y + time * (.02 + size * .016)) % 1;
      const left = x * width + 9 * Math.sin(time * .6 + phase) + px * 2;
      const top = drift * sky + py;
      const glint = .5 + .5 * Math.sin(time * 1.7 + phase);
      ctx.globalAlpha = (.24 + .64 * glint) * Math.sin(drift * Math.PI);
      if (i % 5 === 0) sparkle(left, top, (1 + glint * 2.4) * size);
      else ctx.fillRect(left, top, size * 1.6, size * 1.6);
    }
    const t = (time + .3) % 7;
    if (t >= 1.25) return;
    const x = width * (.96 - t * (narrow ? .54 : .3));
    const y = sky * ((narrow ? .42 : .06) + t * .21);
    const fade = Math.sin(t * Math.PI / 1.25);
    ctx.strokeStyle = "#ffe9ad";
    ctx.lineWidth = 1.25;
    for (let i = 0; i < 12; i++) {
      const dx = width * (narrow ? .016 : .008), dy = sky * .006;
      ctx.globalAlpha = fade * (1 - i / 12);
      ctx.beginPath();
      ctx.moveTo(x + i * dx, y - i * dy);
      ctx.lineTo(x + (i + 1) * dx, y - (i + 1) * dy);
      ctx.stroke();
    }
    ctx.globalAlpha = fade;
    sparkle(x, y, 4);
  };

  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    if (motionQuery.matches) return;
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < (low ? 38 : stars.length); i++) {
      const s = stars[i];
      ctx.globalAlpha = .32 + .25 * Math.sin(time * 1.5 + s.phase);
      ctx.fillStyle = colors[i % 4];
      ctx.fillRect(s.x * width + px * s.size, s.y * height + py * s.size, s.size, s.size);
    }
    if (root.getAttribute("data-temporada") === "navidad") drawChristmas();
    const base = horizon;
    const amplitude = Math.min(width * .052, 72);
    for (let i = 0; i < (low ? 8 : mobile.matches ? 13 : strands.length); i++) {
      const { phase, speed, depth } = strands[i];
      const strand = (t) => base + py * depth +
        amplitude * (.47 * Math.sin(7 * t + .55 * Math.cos(phase + time * .48) + time * .32) +
          (depth - .5) * (1.1 + .75 * Math.sin(10 * t + time * .42)) - t ** 5);
      const wave = t => {
        const y = strand(t);
        if (!bend) return y;
        const u = (t * width - targetX) / Math.max(80, width * .15);
        return y + (targetY - y) * bend * (.6 + .36 * depth) / (1 + u * u);
      };
      ctx.beginPath();
      for (let j = 0; j <= 50; j++) {
        ctx.lineTo(width * j / 50, wave(j / 50));
      }
      ctx.strokeStyle = ink;
      ctx.lineWidth = .65 + depth;
      ctx.globalAlpha = .12 + .21 * depth;
      ctx.stroke();
      const t = (time * speed + phase) % 1;
      ctx.save();
      ctx.translate(t * width, wave(t));
      ctx.scale(1.5 + depth, .45 + depth * .45);
      ctx.fillStyle = beam;
      ctx.globalAlpha = .78;
      ctx.fillRect(-12, -12, 24, 24);
      ctx.restore();
    }
    for (let i = trail.length - 1; i >= 0; i--) {
      const star = trail[i];
      const age = (time - star.birth) / .45;
      if (age >= 1) { trail.splice(i, 1); continue; }
      const reach = age * (2 - age);
      ctx.globalAlpha = 1 - age;
      ctx.fillStyle = colors[i % colors.length];
      sparkle(star.x + star.dx * reach, star.y + star.dy * reach, 3.8 - 2.8 * age);
    }
    ctx.globalAlpha = 1;
  };

  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    const dt = now - last;
    if (dt < 15) return;
    if (!low) {
      slow = dt > 30 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 12) { low = true; size(); }
    }
    last = now;
    time += Math.min(dt, 80) / 1000;
    bend += ((finger ? 1 : 0) - bend) * .21;
    if (!finger && bend < .004) bend = 0;
    const moved = Math.abs(aimX - px) + Math.abs(aimY - py) > .1;
    px += (aimX - px) * .07;
    py += (aimY - py) * .07;
    if (moved) scene.style.translate = `${-px * .55}px ${-py * .5}px`;
    draw();
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    finger = null;
    bend = trail.length = 0;
    if (paused) draw();
    root.classList.toggle("motion-paused", paused);
    hero.classList.toggle("animating", inView && !document.hidden && !paused && !motionQuery.matches);
    if (motionQuery.matches) {
      scene.style.translate = "";
      aimX = aimY = px = py = 0;
      return ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    if (inView && !document.hidden && !paused) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };
  pause.addEventListener("click", () => {
    paused = !paused;
    pause.setAttribute("aria-pressed", String(paused));
    qs("span", pause).textContent = paused ? "Reanudar animación" : "Pausar animación";
    sync();
  });
  hero.addEventListener("pointermove", (event) => {
    if (pausedEffects()) return;
    if (finger?.id === event.pointerId) follow(event);
    if (event.pointerType !== "mouse") return;
    aimX = (event.clientX / width - .5) * 24;
    aimY = ((event.clientY - hero.getBoundingClientRect().top) / height - .5) * 16;
  }, passive);
  hero.addEventListener("pointerleave", () => { aimX = aimY = 0; }, passive);
  document.addEventListener("visibilitychange", sync);
  onMotionChange(sync);
  refreshCanvas = draw;
  size();
  new ResizeObserver(size).observe(hero);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync(); }).observe(hero);
  } else {
    const check = () => { inView = hero.getBoundingClientRect().bottom > 0; sync(); };
    window.addEventListener("scroll", check, { passive: true });
    check();
  }
} else {
  pause.hidden = true;
}

/* Los valores reales y el contenido están presentes desde el HTML. */
const count = (element) => {
  const target = Number(element.textContent);
  if (!element.animate || !Number.isFinite(target)) return;
  // El valor accesible no cambia. Solo se desplaza una tira visual de cifras.
  const roll = document.createElement("span");
  roll.className = "count-roll";
  roll.setAttribute("aria-hidden", "true");
  roll.textContent = Array.from({ length: 13 }, (_, i) => Math.round(target * i / 12)).join("\n");
  element.append(roll);
  element.classList.add("counting");
  const animation = roll.animate([{ transform: "translateY(0)" }, { transform: "translateY(-12em)" }],
    { duration: 630, easing: "cubic-bezier(.2,.6,.3,1)", fill: "forwards" });
  const reset = () => {
    roll.remove();
    element.classList.remove("counting");
    motionQuery.removeEventListener?.("change", cancel);
  };
  const cancel = () => animation.cancel();
  animation.onfinish = animation.oncancel = reset;
  onMotionChange(cancel);
};

if ("IntersectionObserver" in window) {
  const orbit = new IntersectionObserver(([entry]) => {
    entry.target.classList.toggle("in-view", entry.isIntersecting);
  });
  orbit.observe(qs(".plan-card.featured"));
  const enter = new IntersectionObserver((entries) => {
    let delay = 0;
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const node = entry.target;
      enter.unobserve(node);
      if (motionQuery.matches) return;
      if (node.matches(".plan-speed strong")) return count(node);
      node.style.setProperty("--delay", Math.min(240, delay) + "ms");
      node.classList.add("arrived");
      /* Seguro: si el navegador no avanza la animación, el contenido igual queda visible. */
      setTimeout(() => node.classList.add("asentado"), 1600);
      delay += 55;
    });
  }, { rootMargin: "0px 0px -3%" });
  qsa(".section-heading, .plan-speed strong, .benefit-list article, .mesh-photo, .compare-vs, .lag-facts article, .review-card, .lead-form")
    .forEach((el) => enter.observe(el));
}

/* Respuesta al puntero y a la pulsación. */
const magnet = qs(".hero-actions .btn-wa");
[magnet, ...planCards, ...qsa(".review-card")].forEach((item) => {
  if (item !== magnet) {
    const light = document.createElement("span");
    light.className = "plan-light";
    light.setAttribute("aria-hidden", "true");
    item.append(light);
  }
  const reset = () => {
    for (const prop of ["--x", "--y", "--rx", "--ry", "transform"]) item.style.removeProperty(prop);
  };
  item.addEventListener("pointerleave", reset, passive);
  item.addEventListener("pointerup", reset, passive);
  item.addEventListener("pointercancel", reset, passive);
  item.addEventListener("lostpointercapture", e => { if (e.target === item) reset(); }, passive);
  onMotionChange(reset);
  const highlight = event => {
    const mouse = event.pointerType === "mouse";
    if (motionQuery.matches || (!mouse && (item === magnet || !inside(event.clientX)))) return;
    const rect = item.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    const dx = x / rect.width - .5, dy = y / rect.height - .5;
    if (item === magnet) {
      item.style.transform = `translate(${dx * 9}px, ${dy * 7}px)`;
    } else {
      item.style.setProperty("--rx", -dy * (mouse ? 4 : 7) + "deg");
      item.style.setProperty("--ry", dx * (mouse ? 4 : 7) + "deg");
      item.style.setProperty("--x", x + "px");
      item.style.setProperty("--y", y + "px");
    }
  };
  item.addEventListener("pointermove", highlight, passive);
  item.addEventListener("pointerdown", highlight, passive);
});

// Una capa recortada por control evita alterar etiquetas, campos nativos o el texto de envío.
const targets = "button,a,summary,input,select,.check-row,.plan-card,.review-card";
document.addEventListener("pointerdown", e => {
  if (motionQuery.matches || e.button !== 0 || e.isPrimary === false) return;
  const target = e.target.closest(targets);
  if (!target || target.disabled) return;
  const rect = target.getBoundingClientRect();
  const clip = document.createElement("i");
  clip.className = "tap-clip";
  clip.setAttribute("aria-hidden", "true");
  const wave = document.createElement("i");
  wave.className = "wave";
  wave.style.left = e.clientX - rect.left + "px";
  wave.style.top = e.clientY - rect.top + "px";
  wave.style.width = 2 * Math.max(rect.width, rect.height) + "px";
  clip.append(wave);
  if (target.matches("input,select")) {
    Object.assign(clip.style, { position: "absolute", left: rect.left + window.scrollX + "px",
      top: rect.top + window.scrollY + "px", width: rect.width + "px", height: rect.height + "px" });
    document.body.append(clip);
  } else target.prepend(clip);
  setTimeout(() => clip.remove(), 560);
}, passive);

const onlineState = qs("#onlineState");

if (onlineState) {
  const limaHour = (new Date().getUTCHours() + 24 - 5) % 24;
  const isOpen = limaHour >= 8 && limaHour < 22;

  if (!isOpen) {
    onlineState.classList.add("offline");
    onlineState.lastChild.textContent = "Te respondemos desde las 8:00 a. m.";
  }
}

/* ---------- Validación compartida de formularios ---------- */

const collapse = (value) => String(value || "").replace(/\s+/g, " ").trim();

const checkers = {
  // 9 dígitos que empiezan en 9, con prefijo +51 opcional; admite espacios y guiones al escribir
  phone: (value) => {
    const digits = value.replace(/[\s-]/g, "");
    return /^(?:\+?51)?9\d{8}$/.test(digits) ? digits.replace(/^\+?51/, "") : null;
  },
  // DNI (8) o RUC (11) solo dígitos; opcional
  document: (value) => (value === "" || /^(?:\d{8}|\d{11})$/.test(value) ? value : null),
  // La zona necesita al menos dos letras: rechaza vacíos, espacios y solo números o símbolos
  zone: (value) => (/\p{L}.*\p{L}/u.test(value) ? value : null),
};

const messages = {
  phone: "Escribe un celular de 9 dígitos que empiece en 9 (el +51 es opcional).",
  document: "El DNI tiene 8 dígitos y el RUC 11, solo números.",
  zone: "Escribe tu distrito o una referencia con letras.",
};

/* Normaliza, valida y marca cada campo con setCustomValidity; devuelve los valores limpios o null.
   Al fallar, reportValidity enfoca el primer campo inválido y no se abre WhatsApp. */
const validateFields = (form, rules) => {
  const values = {};
  let firstInvalid = null;

  Object.entries(rules).forEach(([name, kind]) => {
    const input = form.elements[name];
    const raw = collapse(input.value);
    const clean = checkers[kind](raw);
    input.setCustomValidity(clean === null ? messages[kind] : "");
    if (clean === null && !firstInvalid) firstInvalid = input;
    values[name] = clean;
    input.addEventListener("input", () => input.setCustomValidity(""), { once: true });
  });

  if (firstInvalid) {
    firstInvalid.reportValidity();
    return null;
  }
  return values;
};

const send = (form, message) => {
  const button = qs('[type="submit"]', form);
  if (button.disabled) return;
  const label = button.lastChild;
  const original = label.textContent;
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  label.textContent = "Abriendo WhatsApp…";
  openWhatsApp(message);
  setTimeout(() => {
    label.textContent = original;
    button.disabled = false;
    button.removeAttribute("aria-busy");
  }, 1250);
};

/* ---------- Consulta de cobertura ---------- */

const coverageForm = qs("#coverageForm");

coverageForm?.addEventListener("submit", (event) => {
  event.preventDefault();

  const values = validateFields(coverageForm, { zona: "zone" });
  if (!values) return;

  send(coverageForm,
    `Hola Connect Star, quiero validar si hay cobertura de fibra óptica en mi zona: ${values.zona}.`
  );
});

/* ---------- Formulario de contacto ---------- */

const leadForm = qs("#leadForm");

leadForm?.addEventListener("submit", (event) => {
  event.preventDefault();

  // Los campos vacíos y la casilla sin marcar los resuelve la validación nativa (required).
  if (!leadForm.checkValidity()) {
    leadForm.reportValidity();
    return;
  }

  const values = validateFields(leadForm, { documento: "document", telefono: "phone", zona: "zone" });
  if (!values) return;

  const plan = collapse(new FormData(leadForm).get("plan"));
  const text = [
    "Hola Connect Star, quiero validar cobertura.",
    `Plan de interés: ${plan}`,
    `Zona: ${values.zona}`,
    `Celular: ${values.telefono}`,
    values.documento ? `DNI/RUC: ${values.documento}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  send(leadForm, text);
});

qsa('form [type="submit"]').forEach((button) => { button.disabled = false; });

/* Altura visual por transformación. Cada cambio de estado mide el flujo solo dos veces. */
const questions = qsa(".faq-list details");
const displaced = [...questions, qs(".client-strip"), qs(".site-footer")];
let closingAnswer;
const changeQuestion = (detail, opening) => {
  const before = displaced.map(item => item.getBoundingClientRect().top);
  questions.forEach(item => { item.open = item === detail && opening; });
  if (motionQuery.matches || !detail.animate) return;
  const after = displaced.map(item => item.getBoundingClientRect().top);
  displaced.forEach((item, i) => {
    const dy = before[i] - after[i];
    if (dy) item.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }],
      { duration: 260, easing: "ease-out" });
  });
  if (opening) qs("p", detail).animate([{ transform: "scaleY(.05)", opacity: 0 },
    { transform: "none", opacity: 1 }], { duration: 260, easing: "ease-out" });
};
questions.forEach(detail => {
  qs("summary", detail).addEventListener("click", event => {
    event.preventDefault();
    if (closingAnswer) { closingAnswer.cancel(); closingAnswer = null; }
    const answer = qs("p", detail);
    if (!detail.open || motionQuery.matches || !answer.animate) return changeQuestion(detail, !detail.open);
    const animation = answer.animate([{ transform: "none" }, { transform: "scaleY(.05)", opacity: 0 }],
      { duration: 135, easing: "ease-in", fill: "forwards" });
    closingAnswer = animation;
    animation.onfinish = () => {
      if (closingAnswer !== animation) return;
      animation.cancel();
      closingAnswer = null;
      changeQuestion(detail, false);
    };
  });
});
onMotionChange(() => { if (motionQuery.matches) closingAnswer?.finish(); });

/* ---------- Nav activa según scroll ---------- */

const navSections = qsa("main section[id]");
const navLinks = qsa(".main-nav a");

const setActiveNav = () => {
  let activeId = "";
  const anchorLine = (header?.offsetHeight || 0) + 32;

  navSections.forEach((section) => {
    const rect = section.getBoundingClientRect();
    if (rect.top <= anchorLine && rect.bottom >= anchorLine) activeId = section.id;
  });

  navLinks.forEach((link) => {
    const current = link.getAttribute("href") === `#${activeId}`;
    link.classList.toggle("is-current", current);
    if (current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
};

/* ---------- Header con sombra al hacer scroll + volver arriba ---------- */

const backTop = qs("#backTop");
const progress = qs(".progress");

let lastScroll = window.scrollY;
const onScroll = () => {
  const extent = document.documentElement.scrollHeight - innerHeight;
  const y = Math.max(0, Math.min(extent, window.scrollY));
  if (y < 64 || y - lastScroll > 18 || lastScroll - y > 8) {
    mobileBar.classList.toggle("retreat", y >= 64 && y > lastScroll);
    lastScroll = y;
  }

  progress.style.transform = `scaleX(${Math.max(0, Math.min(1, y / (extent || 1)))})`;

  header?.classList.toggle("is-scrolled", y > 48);
  backTop?.classList.toggle("show", y > 700);
  mobileBar.classList.toggle("with-top", y > 700);
  setActiveNav();
};

let scrollQueued = false;
window.addEventListener("scroll", () => {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(() => { onScroll(); scrollQueued = false; });
}, { passive: true });
onScroll();

backTop?.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: motionQuery.matches ? "auto" : "smooth" });
});
}

/* Seguro de la portada: el texto nunca depende de que la animación de entrada corra. */
setTimeout(() => document.documentElement.classList.add("portada-lista"), 1800);

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initLanding, { once: true });
} else {
  initLanding();
}
