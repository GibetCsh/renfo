(() => {
  "use strict";

  const SESSIONS = window.SESSIONS;
  const app = document.getElementById("app");

  const SIDE_SWITCH_REST = 10; // s, entre côté gauche et côté droit
  const GET_READY = 3; // s, décompte avant un chrono lancé à la main ou après une récup passée
  const CHAIN_READY = 5; // s, décompte pour se placer quand un chrono suit un autre exercice du bloc
  const CHANGE_ESTIMATE = 10; // s, temps compté pour changer d'exercice (durée estimée seulement)
  const MAX_ROUNDS = 2;

  // ---------- Stockage local ----------

  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem("renfo:" + key);
        return v === null ? fallback : JSON.parse(v);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem("renfo:" + key, JSON.stringify(value));
      } catch {
        /* stockage indisponible : on continue sans */
      }
    },
  };

  // ---------- Utilitaires ----------

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const fmtTime = (sec) => {
    sec = Math.max(0, Math.ceil(sec));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m}:${String(s).padStart(2, "0")}` : String(s);
  };

  const fmtDate = (iso) =>
    new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  const sideName = (ex, side) => {
    const label = ex.sideLabel || "côté";
    const word = label === "côté" && side === "droite" ? "droit" : side;
    return `${label.charAt(0).toUpperCase() + label.slice(1)} ${word}`;
  };

  // ---------- Son, vibration, écran allumé ----------

  let audioCtx = null;
  function unlockAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }
  // iOS 17+ : type "playback" pour entendre les bips même en mode silencieux (option).
  function applyAudioSession() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = store.get("soundSilent", false) ? "playback" : "auto";
    } catch {
      /* non pris en charge */
    }
  }
  applyAudioSession();

  function beep(freq = 880, duration = 0.12) {
    if (!audioCtx || !store.get("sound", true)) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }
  // Android : vraie vibration. iPhone : Safari ne permet pas de vibrer sans toucher l'écran,
  // on fait donc clignoter l'écran en plus du bip.
  const vibrate = (pattern) => {
    if (navigator.vibrate) navigator.vibrate(pattern);
    document.body.classList.remove("flash");
    void document.body.offsetWidth;
    document.body.classList.add("flash");
  };

  // iPhone : retour haptique quand on appuie sur un bouton, via un interrupteur
  // <input type="checkbox" switch> caché (Safari 17.4+) sous un label transparent.
  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  function addHaptics(root) {
    if (!isIOS || !store.get("haptics", true)) return;
    root.querySelectorAll(".btn, .icon-btn, .seg button").forEach((el) => {
      if (el.disabled || el.querySelector(":scope > .haptic")) return;
      const label = document.createElement("label");
      label.className = "haptic";
      label.setAttribute("aria-hidden", "true");
      const sw = document.createElement("input");
      sw.type = "checkbox";
      sw.setAttribute("switch", "");
      sw.tabIndex = -1;
      sw.addEventListener("click", (e) => e.stopPropagation());
      label.append(sw);
      el.append(label);
    });
  }

  // Garde l'écran allumé pendant la séance (Screen Wake Lock : Safari iOS 16.4+,
  // et iOS 18.4+ pour une appli ajoutée à l'écran d'accueil).
  let wakeLock = null;
  let wakeWanted = false;
  let wakeOk = null; // null = pas encore demandé, true / false ensuite
  async function keepAwake(on) {
    wakeWanted = on;
    try {
      if (on && !wakeLock) {
        if (!("wakeLock" in navigator)) throw new Error("non pris en charge");
        const lock = await navigator.wakeLock.request("screen");
        if (!wakeWanted) return lock.release();
        wakeLock = lock;
        wakeLock.addEventListener("release", () => {
          wakeLock = null;
        });
        setWakeStatus(true);
      } else if (!on && wakeLock) {
        const lock = wakeLock;
        wakeLock = null;
        await lock.release();
      }
    } catch {
      if (on) setWakeStatus(false);
    }
  }
  function setWakeStatus(ok) {
    wakeOk = ok;
    const el = document.getElementById("wake");
    if (el) el.outerHTML = wakeHtml();
  }
  function wakeHtml() {
    if (wakeOk === false)
      return `<p id="wake" class="wake">L'écran peut s'éteindre : mets «\u00a0Verrouillage auto\u00a0» sur Jamais pendant la séance.</p>`;
    return `<p id="wake" class="wake" hidden></p>`;
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && state.view === "run" && !wakeLock) keepAwake(true);
  });

  // ---------- État ----------

  const state = {
    view: "home", // home | session | run | done
    session: null,
    sets: Math.min(MAX_ROUNDS, store.get("sets", MAX_ROUNDS)), // tours par bloc
    enabled: {}, // index d'exercice -> bool
    steps: [],
    i: 0,
    startedAt: 0, // heure de début, pour la durée affichée à la fin
    timer: null, // { total, remaining, running, endAt, phase: "ready" | "go" }
  };

  function enabledFor(session) {
    // Enregistré par nom, pour survivre à un changement d'ordre des exercices.
    const saved = store.get("included:" + session.id, {});
    return session.exercises.map((ex) => saved[ex.name] ?? !ex.optional);
  }

  // ---------- Construction des étapes ----------

  function buildSteps(session, sets, enabled) {
    const blocks = new Map(); // numéro de bloc -> exercices inclus
    session.exercises.forEach((ex, i) => {
      if (!enabled[i]) return;
      if (!blocks.has(ex.block)) blocks.set(ex.block, []);
      blocks.get(ex.block).push(ex);
    });

    const work = [];
    blocks.forEach((exercises, block) => {
      for (let round = 1; round <= sets; round++) {
        exercises.forEach((ex) => {
          let sides = ex.perSide ? ["gauche", "droite"] : [null];
          // Un côté par tour ; avec un seul tour, on garde les deux côtés.
          if (ex.alternateSides && sets > 1) sides = [sides[(round - 1) % 2]];
          sides.forEach((side) => work.push({ kind: "work", ex, block, round, totalRounds: sets, side }));
        });
      }
    });

    const steps = [];
    work.forEach((w, k) => {
      steps.push(w);
      const next = work[k + 1];
      if (!next) return;
      if (next.block !== w.block) {
        steps.push({ kind: "rest", duration: session.rest, label: "Récupération avant le bloc suivant", next });
      } else if (next.round !== w.round) {
        steps.push({ kind: "rest", duration: session.rest, label: "Récupération entre les tours", next });
      } else if (next.ex === w.ex) {
        steps.push({ kind: "rest", duration: SIDE_SWITCH_REST, label: "Change de côté", next });
      }
      // Sinon : exercice suivant du même bloc, enchaîné sans pause.
    });
    return steps;
  }

  // ---------- Navigation ----------

  function go(view, sessionId) {
    stopTimer();
    closeSheet();
    if (view !== "run") keepAwake(false);
    state.view = view;
    if (sessionId) state.session = SESSIONS.find((s) => s.id === sessionId) || null;
    if (view === "session" && state.session) state.enabled = enabledFor(state.session);
    // Seules la liste et la fiche de séance ont une adresse (#seance-a…).
    const hash = view === "home" ? "" : `#seance-${state.session.id.toLowerCase()}`;
    if (location.hash !== hash) {
      if (hash) {
        ignoreHash = true;
        location.hash = hash;
      } else history.pushState(null, "", location.pathname + location.search);
    }
    render();
    window.scrollTo(0, 0);
  }

  let ignoreHash = false;
  function fromHash() {
    if (ignoreHash) {
      ignoreHash = false;
      return;
    }
    const m = /^#seance-(\w+)$/.exec(location.hash);
    const session = m && SESSIONS.find((s) => s.id.toLowerCase() === m[1].toLowerCase());
    stopTimer();
    closeSheet();
    keepAwake(false);
    if (session) {
      // On ne reprend pas une séance en cours après un rechargement : retour à la fiche.
      state.session = session;
      state.enabled = enabledFor(session);
      state.view = "session";
    } else {
      state.view = "home";
    }
    render();
  }
  window.addEventListener("hashchange", fromHash);
  window.addEventListener("popstate", fromHash);

  // ---------- Éléments communs ----------

  const ICONS = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    settings: '<path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.6"/><circle cx="8" cy="16" r="2.6"/>',
    sound: '<path d="M4 10v4h3.5L12 18V6L7.5 10zM15.5 9.2a4 4 0 010 5.6M18 6.8a7.5 7.5 0 010 10.4"/>',
    mute: '<path d="M4 10v4h3.5L12 18V6L7.5 10zM16 9.5l5 5M21 9.5l-5 5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  };
  const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  const iconBtn = (action, name, label) => `<button class="icon-btn" data-action="${action}" aria-label="${label}">${icon(name)}</button>`;

  const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;
  const DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

  // « 2 × 8 par jambe » → « 8 par jambe » : le nombre de tours est déjà affiché par bloc.
  const volumeOf = (ex) => ex.volume.replace(/^\d+\s*×\s*/, "").replace(/^[\d–]+$/, "$& répétitions") + (ex.alternateSides && state.sets > 1 ? ", un côté par tour" : "");

  const IMG = "img/exercices/";
  const posterOf = (m) => {
    if (m.still) return `${IMG}${m.still}.webp`;
    if (m.anim) return `${IMG}${m.anim}-poster.${m.ext || "webp"}`;
    return m.photo || "";
  };
  const animOf = (m) => (m.anim ? `${IMG}${m.anim}.${m.ext || "webp"}` : "");
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // L'exemple de l'exercice, sur sa plaque claire. L'image est retournée pour montrer le côté demandé.
  function stageHtml(ex, side, { video = false } = {}) {
    const m = ex.media;
    if (!m) return "";
    const flip = Boolean(side && m.side && m.side !== side);
    const key = `${ex.name}|${flip}|${video}`;
    const alt = `Démonstration : ${esc(ex.name)}${side && m.side ? `, ${esc(sideName(ex, side).toLowerCase())}` : ""}`;
    if (video || (!m.anim && !m.still))
      return `<div class="stage stage-video" data-key="${esc(key)}">
          ${m.photo ? `<img src="${esc(m.photo)}" alt="">` : ""}
          <button class="play" data-action="video" data-id="${esc(m.youtube)}" data-title="${alt}">${icon("play")}<span>Lire la vidéo</span></button>
        </div>`;
    const cls = flip ? ' class="flip"' : "";
    if (m.still) return `<div class="stage" data-key="${esc(key)}"><img${cls} src="${posterOf(m)}" alt="${alt}"><span class="tag">Position à tenir</span></div>`;
    const playing = !reducedMotion();
    return `<button class="stage" data-key="${esc(key)}" data-action="anim" data-anim="${animOf(m)}" data-poster="${posterOf(m)}"
        aria-pressed="${playing}" aria-label="${alt}. Appuie pour ${playing ? "figer" : "lancer"} l'animation.">
        <img${cls} src="${playing ? animOf(m) : posterOf(m)}" alt=""><span class="tag tag-play">${icon("play")} Animer</span></button>`;
  }

  function playVideo(btn) {
    const id = encodeURIComponent(btn.dataset.id);
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
    f.title = btn.dataset.title;
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    btn.closest(".stage").replaceChildren(f);
  }

  // Profil de la séance, dessiné comme un profil de plongée : le temps va de gauche à droite,
  // chaque bloc est un palier, chaque récup une petite remontée.
  const stepSeconds = (st) => (st.kind === "rest" ? st.duration : st.ex.type === "time" ? st.ex.target : st.ex.est);
  function profileHtml(steps, at = -1, H = 56) {
    if (!steps.length) return "";
    const W = 360;
    const blocks = [...new Set(steps.filter((s) => s.kind === "work").map((s) => s.block))];
    const bottom = H - 8;
    const depth = (b) => bottom - (blocks.indexOf(b) * bottom * 0.54) / Math.max(1, blocks.length - 1);
    const total = steps.reduce((t, s) => t + stepSeconds(s), 0);
    const X = (t) => 8 + (t / total) * (W - 16);
    const pts = [[2, 4]];
    const starts = [];
    let t = 0;
    steps.forEach((s, i) => {
      const a = X(t);
      const b = X(t + stepSeconds(s));
      let y;
      if (s.kind === "work") y = depth(s.block);
      // Changement de côté : on reste au palier. Vraie récup : on remonte un peu.
      else y = s.duration > SIDE_SWITCH_REST ? depth(s.next.block) - bottom * 0.25 : depth(s.next.block);
      starts[i] = [a, y, pts.length];
      const r = Math.min(3, (b - a) / 3);
      pts.push([a + r, y], [b - r, y]);
      t += stepSeconds(s);
    });
    pts.push([W - 2, 4]);
    const d = (p) => "M" + p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
    const cur = at >= steps.length ? pts : at >= 0 ? pts.slice(0, starts[at][2] + 1) : null;
    const [cx, cy] = cur ? cur[cur.length - 1] : [0, 0];
    const label = at < 0 ? `Profil de la séance : ${plural(blocks.length, "bloc")}` : `Étape ${Math.min(at + 1, steps.length)} sur ${steps.length}`;
    return `<svg class="profile" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">
        <path class="water" d="${d(pts)}Z"/><path class="line" d="${d(pts)}"/>
        ${cur ? `<path class="done" d="${d(cur)}"/><circle class="diver" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5"/>` : ""}
      </svg>`;
  }

  // ---------- Vues ----------

  // La séance prévue aujourd'hui, sinon la prochaine dans la semaine.
  function plannedSessions() {
    const today = new Date();
    return SESSIONS.map((s) => {
      const doneToday = new Date(store.get("last:" + s.id, 0)).toDateString() === today.toDateString();
      const wait = (DAYS.indexOf(s.day.toLowerCase()) - today.getDay() + 7) % 7;
      return { s, wait: wait === 0 && doneToday ? 7 : wait };
    }).sort((a, b) => a.wait - b.wait);
  }
  const whenLabel = (s, wait) => (wait === 0 ? "Aujourd'hui" : wait === 1 ? `Demain, ${s.day.toLowerCase()}` : s.day);
  const lastLabel = (s) => {
    const last = store.get("last:" + s.id, null);
    return last ? `Dernière fois : ${fmtDate(last)}` : "Pas encore faite";
  };
  const defaultSteps = (s) => buildSteps(s, state.sets, enabledFor(s));
  const minutes = (steps) => Math.round(estimateSeconds(steps) / 60);
  const coverOf = (s) => s.exercises.find((ex) => ex.media && ex.media.anim) || s.exercises[0];

  function viewHome() {
    const [first, ...others] = plannedSessions();
    const steps = defaultSteps(first.s);
    const s = first.s;
    return `
      <header class="bar">
        <div class="brand"><img src="icons/logo.svg" alt="" width="36" height="36">Backplate</div>
        ${iconBtn("settings", "settings", "Réglages")}
      </header>
      <section class="next" aria-labelledby="next-title">
        ${stageHtml(coverOf(s))}
        <p class="when">${esc(whenLabel(s, first.wait))}</p>
        <h1 id="next-title">${esc(s.title)}</h1>
        <p class="lead">${esc(s.subtitle)}</p>
        ${profileHtml(steps)}
        <p class="facts">${minutes(steps)} min, ${plural(new Set(steps.filter((x) => x.ex).map((x) => x.ex)).size, "exercice")}. ${esc(s.equipment)}.</p>
        <div class="pair">
          <button class="btn" data-action="start-now" data-id="${esc(s.id)}">Commencer</button>
          <button class="btn secondary" data-action="open" data-id="${esc(s.id)}">Voir la séance</button>
        </div>
      </section>
      ${others
        .map(
          (o) => `
        <button class="other" data-action="open" data-id="${esc(o.s.id)}">
          <img src="${posterOf(coverOf(o.s).media)}" alt="" width="96" height="72">
          <span><strong>${esc(o.s.title)}</strong><span>${esc(o.s.subtitle)}</span>
          <small>${esc(whenLabel(o.s, o.wait))}. ${esc(lastLabel(o.s))}</small></span>
        </button>`,
        )
        .join("")}`;
  }

  function viewSession() {
    const s = state.session;
    const steps = buildSteps(s, state.sets, state.enabled);
    const row = (ex, i) => {
      const on = state.enabled[i];
      return `
        <li class="ex ${on ? "" : "off"}">
          <button class="ex-open" data-action="detail" data-i="${i}" aria-label="${esc(ex.name)}, ${esc(volumeOf(ex))}. Voir l'exemple">
            <img src="${posterOf(ex.media)}" alt="" width="96" height="72" loading="lazy">
            <span><strong>${esc(ex.name)}</strong><span>${esc(volumeOf(ex))}</span></span>
          </button>
          <label class="tick"><input type="checkbox" data-action="toggle" data-i="${i}" ${on ? "checked" : ""} aria-label="Inclure ${esc(ex.name)}"><span>${icon("check")}</span></label>
        </li>`;
    };
    const blocks = [...new Set(s.exercises.map((ex) => ex.block))];
    return `
      <header class="bar">${iconBtn("home", "back", "Retour aux séances")}</header>
      <h1>${esc(s.title)}</h1>
      <p class="lead">${esc(s.subtitle)}</p>
      <p class="goal">${esc(s.goal)}</p>
      ${profileHtml(steps)}
      <div class="rounds">
        <span id="rounds-label">Tours par bloc</span>
        <div class="seg" role="group" aria-labelledby="rounds-label">
          ${[1, 2].map((n) => `<button data-action="sets" data-n="${n}" aria-pressed="${state.sets === n}">${n}</button>`).join("")}
        </div>
      </div>
      <details class="plan"><summary>Progression sur le plan</summary><ul>${window.PROGRESSION.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></details>
      ${blocks
        .map(
          (b) => `
        <section class="block">
          <h2>Bloc ${b}</h2><p>${plural(state.sets, "tour")}, ${s.rest} s de repos après chaque tour</p>
          <ul>${s.exercises.map((ex, i) => (ex.block === b ? row(ex, i) : "")).join("")}</ul>
        </section>`,
        )
        .join("")}
      <div class="dock">
        <button class="btn" data-action="start" ${steps.length ? "" : "disabled"}>${steps.length ? `Commencer, ${minutes(steps)} min` : "Coche au moins un exercice"}</button>
      </div>`;
  }

  function estimateSeconds(steps) {
    return steps.reduce((t, st, i) => {
      if (st.kind === "rest") return t + st.duration;
      const chained = i > 0 && steps[i - 1].kind === "work";
      return t + stepSeconds(st) + (chained ? CHANGE_ESTIMATE : 0);
    }, 0);
  }

  const gaugeHtml = (remaining, total) => `
    <div class="count" id="timer" role="timer">${fmtTime(remaining)}</div>
    <div class="gauge"><i id="gauge" style="transform:scaleX(${total > 0 ? remaining / total : 0})"></i></div>`;

  const targetText = (ex) => (ex.type === "time" ? `${fmtTime(ex.target)}${ex.target < 60 ? " s" : " min"}` : ex.target);

  function viewRun() {
    const st = state.steps[state.i];
    const t = state.timer;
    const rest = st.kind === "rest";
    const w = rest ? st.next : st; // l'exercice montré : le suivant pendant la récup
    const ex = w.ex;
    const timed = ex.type === "time";
    const ready = !rest && t && t.phase === "ready";

    let info, main;
    if (rest) {
      info = `
        <p class="now">${esc(st.label)}</p>
        ${gaugeHtml(t ? t.remaining : st.duration, t ? t.total : st.duration)}
        <div class="upcoming"><h1>${esc(ex.name)}</h1>
        <p class="target">${w.side ? `<b class="side">${esc(sideName(ex, w.side))}</b>, ` : ""}${esc(targetText(ex))}</p></div>`;
      main = `<div class="pair"><button class="btn secondary" data-action="add15">+15 s</button><button class="btn" data-action="next">Passer</button></div>`;
    } else {
      info = `
        <h1>${esc(ex.name)}</h1>
        ${w.side ? `<p class="target"><b class="side">${esc(sideName(ex, w.side))}</b></p>` : ""}
        ${
          timed
            ? `${ready ? `<p class="now">Place-toi, ça part dans</p>` : ""}${gaugeHtml(t ? t.remaining : ex.target, t ? t.total : ex.target)}`
            : `<p class="goal-reps">${esc(ex.target)}</p>`
        }
        <p class="desc">${esc(ex.description)}</p>`;
      const prev = `<button class="btn secondary" data-action="prev" ${state.i === 0 ? "disabled" : ""}>Précédent</button>`;
      if (!timed) main = `<div class="acts two">${prev}<button class="btn" data-action="next">C'est fait</button></div>`;
      else {
        const [action, label] = !t ? ["timer-start", "Démarrer"] : t.running ? ["timer-pause", "Pause"] : ["timer-resume", "Reprendre"];
        main = `<div class="acts three">${prev}<button class="btn" data-action="${action}">${label}</button><button class="btn secondary" data-action="next">Passer</button></div>`;
      }
    }

    return `
      <section class="run ${rest ? "resting" : ""}">
        <header class="bar">
          <button class="icon-btn quit" data-action="quit" aria-label="Quitter la séance">${icon("close")}</button>
          <p>Bloc ${w.block}${w.totalRounds > 1 ? `, tour ${w.round} sur ${w.totalRounds}` : ""}</p>
          ${iconBtn("mute", store.get("sound", true) ? "sound" : "mute", store.get("sound", true) ? "Couper les bips" : "Activer les bips")}
        </header>
        ${profileHtml(state.steps, state.i, 36)}
        ${state.i === 0 ? wakeHtml() : ""}
        <div class="show">${stageHtml(ex, w.side)}
          <button class="more" data-action="detail" data-i="${state.session.exercises.indexOf(ex)}" data-side="${esc(w.side || "")}">Détails</button></div>
        <div class="info">${info}</div>
        <div class="dock">${main}</div>
      </section>`;
  }

  function viewDone() {
    const s = state.session;
    const min = Math.max(1, Math.round((Date.now() - state.startedAt) / 60000));
    const next = plannedSessions()[0];
    return `
      <section class="done-screen">
        ${profileHtml(state.steps, state.steps.length)}
        <h1>Séance terminée</h1>
        <p class="lead">${esc(s.title)}, ${min} min.</p>
        <p class="goal">Prochaine séance : ${esc(next.s.title)}, ${esc(next.s.day.toLowerCase())}.</p>
        <button class="btn" data-action="home">Retour aux séances</button>
      </section>`;
  }

  // ---------- Panneaux (fiche d'un exercice, réglages) ----------

  const sheet = document.getElementById("sheet");
  function openSheet(html) {
    sheet.innerHTML = `<div class="sheet-in"><header class="bar">${iconBtn("sheet-close", "close", "Fermer")}</header>${html}</div>`;
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
    addHaptics(sheet);
  }
  const closeSheet = () => sheet.open && sheet.close();
  // Vidé à la fermeture, pour arrêter une vidéo en cours.
  sheet.addEventListener("close", () => (sheet.innerHTML = ""));

  function exerciseSheet(ex, side) {
    const m = ex.media || {};
    const both = m.youtube && (m.anim || m.still);
    openSheet(`
      <div id="sheet-stage">${stageHtml(ex, side)}</div>
      ${
        both
          ? `<div class="seg wide" role="group" aria-label="Type d'exemple">
              <button data-action="example" data-kind="anim" aria-pressed="true">${m.still ? "Position" : "Animation"}</button>
              <button data-action="example" data-kind="video" aria-pressed="false">Vidéo</button></div>`
          : ""
      }
      <h2>${esc(ex.name)}</h2>
      <p class="goal-reps">${esc(volumeOf(ex))}</p>
      <p>${esc(ex.description)}</p>
      ${ex.adapt ? `<p class="note"><strong>Adapter</strong>${esc(ex.adapt)}</p>` : ""}
      ${ex.muscles ? `<p class="note muscles"><strong>Muscles</strong>${esc(ex.muscles)}</p>` : ""}
      ${ex.video ? `<p><a href="${esc(ex.video)}" target="_blank" rel="noopener">Tutoriel détaillé (site externe)</a></p>` : ""}`);
    sheet.dataset.i = SESSIONS.flatMap((s) => s.exercises).indexOf(ex);
    sheet.dataset.side = side || "";
  }

  function settingsSheet() {
    const opt = (key, fallback, label) =>
      `<label class="opt"><span>${label}</span><input type="checkbox" data-action="opt" data-key="${key}" ${store.get(key, fallback) ? "checked" : ""}></label>`;
    openSheet(`
      <h2>Réglages</h2>
      ${opt("sound", true, "Bips pendant les chronos")}
      ${"audioSession" in navigator ? opt("soundSilent", false, "Bips même en mode silencieux") : ""}
      ${isIOS ? opt("haptics", true, "Retour haptique sur les boutons") : ""}
      <h3>Crédits des animations</h3>
      <p class="credits">Corps 3D : gym-week, <a href="https://github.com/yupipi93/open-exercises-3d" target="_blank" rel="noopener">open-exercises-3d</a>, d'après Z-Anatomy (Gauthier Kervyn) et BodyParts3D, © The Database Center for Life Science. Images interpolées, recadrées et animées pour Backplate, sous licence <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" target="_blank" rel="noopener">CC BY-SA 4.0</a>.</p>
      <p class="credits">Dead bug : © 2026 Robin Jüngerich, <a href="https://github.com/RobinJue/free-exercise-animations" target="_blank" rel="noopener">Exercise Animations</a>, couleurs modifiées, <a href="https://creativecommons.org/licenses/by/4.0/deed.fr" target="_blank" rel="noopener">CC BY 4.0</a>.</p>
      <p class="credits">Version ${esc(window.APP_VERSION || "?")}</p>`);
  }

  // ---------- Affichage ----------

  function render() {
    const views = { home: viewHome, session: viewSession, run: viewRun, done: viewDone };
    const old = app.querySelector(".run .stage");
    app.innerHTML = (views[state.view] || viewHome)();
    document.body.dataset.view = state.view;
    document.body.classList.toggle("is-rest", state.view === "run" && state.steps[state.i].kind === "rest");
    // Même exemple qu'avant (pause, passage de la récup à l'exercice) : on garde l'élément,
    // pour que l'animation continue au lieu de repartir du début.
    const fresh = app.querySelector(".run .stage");
    if (old && fresh && old.dataset.key === fresh.dataset.key) fresh.replaceWith(old);
    addHaptics(app);
    if (state.view === "run") preloadNext();
  }

  // Charge d'avance l'animation de l'exercice suivant.
  function preloadNext() {
    const cur = state.steps[state.i];
    const nextWork = state.steps.slice(state.i + 1).find((s) => s.kind === "work" && s.ex !== (cur.ex || cur.next.ex));
    if (nextWork && nextWork.ex.media) new Image().src = animOf(nextWork.ex.media) || posterOf(nextWork.ex.media);
  }

  // Mise à jour légère du chrono, sans tout redessiner.
  function renderTimer() {
    const t = state.timer;
    const el = document.getElementById("timer");
    if (!t || !el) return render();
    const text = fmtTime(t.remaining);
    if (el.textContent !== text) el.textContent = text;
    const bar = document.getElementById("gauge");
    if (bar) bar.style.transform = `scaleX(${Math.max(0, t.remaining / t.total)})`;
  }

  // ---------- Chrono ----------

  let tick = null;
  let lastWhole = null;

  function startTimer(total, phase = "go") {
    stopTimer();
    state.timer = { total, remaining: total, running: true, endAt: Date.now() + total * 1000, phase };
    lastWhole = Math.ceil(total);
    tick = setInterval(onTick, 100);
    render();
  }

  function stopTimer() {
    if (tick) clearInterval(tick);
    tick = null;
    state.timer = null;
  }

  function onTick() {
    const t = state.timer;
    if (!t || !t.running) return;
    t.remaining = (t.endAt - Date.now()) / 1000;
    const whole = Math.ceil(t.remaining);
    if (whole !== lastWhole) {
      lastWhole = whole;
      if (whole > 0 && whole <= 3) beep(660, 0.1);
    }
    if (t.remaining <= 0) {
      t.remaining = 0;
      onTimerEnd();
    } else {
      renderTimer();
    }
  }

  function onTimerEnd() {
    const st = state.steps[state.i];
    const phase = state.timer && state.timer.phase;
    stopTimer();
    if (st.kind === "work" && phase === "ready") {
      beep(990, 0.25);
      vibrate(200);
      startTimer(st.ex.target, "go");
      return;
    }
    beep(990, 0.4);
    vibrate([200, 100, 200]);
    next();
    // La récup a déjà servi de décompte : le chrono suivant part tout de suite.
    // Entre deux exercices du bloc, il n'y a pas de récup : court décompte pour se placer.
    autoStart(st.kind === "rest" ? 0 : CHAIN_READY);
  }

  // ---------- Déroulé ----------

  function startRun() {
    unlockAudio();
    store.set("sets", state.sets);
    state.steps = buildSteps(state.session, state.sets, state.enabled);
    state.i = 0;
    state.startedAt = Date.now();
    go("run");
    keepAwake(true);
    enterStep();
  }

  function enterStep() {
    stopTimer();
    const st = state.steps[state.i];
    if (st.kind === "rest") startTimer(st.duration);
    else render();
  }

  // Après une récup ou un autre exercice du bloc, lance le chrono de l'exercice (s'il en a un) sans attendre d'appui.
  function autoStart(ready) {
    const st = state.steps[state.i];
    if (state.view !== "run" || st.kind !== "work" || st.ex.type !== "time") return;
    if (ready > 0) startTimer(ready, "ready");
    else startTimer(st.ex.target, "go");
  }

  function next() {
    if (state.i >= state.steps.length - 1) {
      stopTimer();
      store.set("last:" + state.session.id, new Date().toISOString());
      keepAwake(false);
      go("done");
      return;
    }
    state.i++;
    enterStep();
  }

  function prev() {
    // Revient à l'exercice précédent en sautant les récupérations.
    let j = state.i - 1;
    while (j > 0 && state.steps[j].kind === "rest") j--;
    state.i = Math.max(0, j);
    enterStep();
  }

  // ---------- Événements ----------

  const onClick = (e) => {
    const el = e.target.closest("[data-action]");
    if (!el || el.tagName === "INPUT") return;
    const a = el.dataset.action;
    const t = state.timer;
    switch (a) {
      case "open":
        go("session", el.dataset.id);
        break;
      case "home":
        go("home");
        break;
      case "sets":
        state.sets = Number(el.dataset.n);
        store.set("sets", state.sets);
        render();
        break;
      case "start":
        startRun();
        break;
      case "quit":
        // Deux appuis pour quitter, pour éviter une sortie par erreur.
        if (el.dataset.armed) go("session", state.session.id);
        else {
          el.dataset.armed = "1";
          el.textContent = "Quitter ?";
          setTimeout(() => {
            if (el.isConnected) {
              delete el.dataset.armed;
              el.innerHTML = icon("close");
              addHaptics(app);
            }
          }, 3000);
        }
        break;
      case "next": {
        // Récup passée : court décompte pour se placer, jamais plus long que la récup restante.
        const ready = state.steps[state.i].kind === "rest" && t ? Math.min(GET_READY, t.remaining) : CHAIN_READY;
        next();
        autoStart(ready);
        break;
      }
      case "prev":
        prev();
        break;
      case "timer-start":
        unlockAudio();
        startTimer(GET_READY, "ready");
        break;
      case "timer-pause":
        if (t) {
          t.running = false;
          t.remaining = Math.max(0, (t.endAt - Date.now()) / 1000);
          render();
        }
        break;
      case "timer-resume":
        if (t) {
          t.running = true;
          t.endAt = Date.now() + t.remaining * 1000;
          render();
        }
        break;
      case "add15":
        if (t) {
          t.endAt += 15000;
          t.total += 15;
          t.remaining += 15;
          renderTimer();
        }
        break;
      case "start-now":
        // Depuis l'accueil : la séance passe par sa fiche, pour que « Quitter » y revienne.
        go("session", el.dataset.id);
        startRun();
        break;
      case "detail":
        exerciseSheet(state.session.exercises[Number(el.dataset.i)], el.dataset.side || null);
        break;
      case "example": {
        const ex = SESSIONS.flatMap((s) => s.exercises)[Number(sheet.dataset.i)];
        document.getElementById("sheet-stage").innerHTML = stageHtml(ex, sheet.dataset.side || null, { video: el.dataset.kind === "video" });
        el.parentElement.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === el)));
        break;
      }
      case "video":
        playVideo(el);
        break;
      case "anim": {
        const on = el.getAttribute("aria-pressed") !== "true";
        el.setAttribute("aria-pressed", String(on));
        el.querySelector("img").src = on ? el.dataset.anim : el.dataset.poster;
        break;
      }
      case "mute": {
        const on = !store.get("sound", true);
        store.set("sound", on);
        if (on) unlockAudio();
        el.outerHTML = iconBtn("mute", on ? "sound" : "mute", on ? "Couper les bips" : "Activer les bips");
        addHaptics(app);
        break;
      }
      case "settings":
        settingsSheet();
        break;
      case "sheet-close":
        closeSheet();
        break;
    }
  };
  app.addEventListener("click", onClick);
  sheet.addEventListener("click", (e) => (e.target === sheet ? closeSheet() : onClick(e)));

  const onChange = (e) => {
    const el = e.target;
    if (el.dataset.action === "toggle") {
      const exercises = state.session.exercises;
      const i = Number(el.dataset.i);
      state.enabled[i] = el.checked;
      const choice = exercises[i].choice;
      if (el.checked && choice)
        exercises.forEach((ex, k) => {
          if (k !== i && ex.choice === choice) state.enabled[k] = false;
        });
      store.set("included:" + state.session.id, Object.fromEntries(exercises.map((ex, k) => [ex.name, state.enabled[k]])));
      render();
    } else if (el.dataset.action === "opt") {
      store.set(el.dataset.key, el.checked);
      if (el.dataset.key === "soundSilent") applyAudioSession();
    }
  };
  app.addEventListener("change", onChange);
  sheet.addEventListener("change", onChange);

  fromHash();
})();
