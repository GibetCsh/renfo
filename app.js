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
    root.querySelectorAll(".btn, .back").forEach((el) => {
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
      return `<p id="wake" class="wake warn small">Écran pas maintenu allumé : mets « Verrouillage auto » sur Jamais pendant la séance.</p>`;
    return `<p id="wake" class="wake small muted" ${wakeOk ? "" : "hidden"}>☀︎ Écran maintenu allumé</p>`;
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

  // ---------- Vues ----------

  function viewHome() {
    const cards = SESSIONS.map((s) => {
      const last = store.get("last:" + s.id, null);
      return `
        <button class="card session-card" data-action="open" data-id="${esc(s.id)}">
          <span class="tag">${esc(s.day)}</span>
          <h2>${esc(s.title)} · ${esc(s.subtitle)}</h2>
          <p class="muted small meta">${esc(s.duration)} · ${s.exercises.filter((ex) => !ex.optional).length} exercices · ${esc(s.equipment)}</p>
          ${last ? `<p class="small muted">Dernière séance : ${esc(fmtDate(last))}</p>` : ""}
        </button>`;
    }).join("");
    return `
      <header class="header">
        <div class="brand"><img src="icons/logo.svg" alt="" width="44" height="44"><span>Backplate</span></div>
        <h1>Mes séances de renfo</h1>
        <p class="muted">Renforcement pour la plongée technique. Choisis ta séance du jour.</p>
      </header>
      ${cards}
      <section class="options small muted">
        <label><input type="checkbox" data-action="opt" data-key="sound" ${store.get("sound", true) ? "checked" : ""}> Bips sonores pendant les chronos</label>
        ${
          "audioSession" in navigator
            ? `<label><input type="checkbox" data-action="opt" data-key="soundSilent" ${store.get("soundSilent", false) ? "checked" : ""}> Bips même en mode silencieux</label>`
            : ""
        }
        ${isIOS ? `<label><input type="checkbox" data-action="opt" data-key="haptics" ${store.get("haptics", true) ? "checked" : ""}> Retour haptique sur les boutons</label>` : ""}
      </section>
      <footer class="small muted version">Backplate · version ${esc(window.APP_VERSION || "?")}</footer>`;
  }

  // Exemple de l'exercice : deux positions qui alternent (effet GIF), un GIF ou un lecteur YouTube.
  function mediaHtml(ex) {
    const m = ex.media;
    if (!m) return "";
    const alt = `Démonstration : ${esc(ex.name)}`;
    if (m.frames)
      return `<figure class="media frames" role="img" aria-label="${alt}">${m.frames
        .map((src, i) => `<img src="${esc(src)}" alt="" class="f${i}" loading="lazy">`)
        .join("")}</figure>`;
    if (m.gif) return `<figure class="media"><img src="${esc(m.gif)}" alt="${alt}" loading="lazy"></figure>`;
    if (m.youtube) {
      const id = encodeURIComponent(m.youtube);
      return `<figure class="media video">
          <iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&modestbranding=1"
            title="${alt}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>
        </figure>
        <p class="small"><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Ouvrir la vidéo dans YouTube</a></p>`;
    }
    return "";
  }

  function videoLink(ex) {
    return ex.video
      ? `<a href="${esc(ex.video)}" target="_blank" rel="noopener">▶ Tutoriel détaillé</a>`
      : `<span class="small muted">Pas de vidéo</span>`;
  }

  function viewSession() {
    const s = state.session;
    const steps = buildSteps(s, state.sets, state.enabled);
    const estSec = estimateSeconds(steps);
    const list = s.exercises.map((ex, i) => {
      const on = state.enabled[i];
      let vol = ex.volume.replace(/^\d+\s*×\s*/, `${state.sets} × `);
      if (ex.alternateSides && state.sets > 1) vol += ", un côté par tour";
      const newBlock = i === 0 || s.exercises[i - 1].block !== ex.block;
      return `
        ${newBlock ? `<h2 class="block-title">Bloc ${ex.block} <span class="small muted">· ${state.sets} tour${state.sets > 1 ? "s" : ""}, ${s.rest} s de repos après chaque tour</span></h2>` : ""}
        <article class="card ex ${on ? "" : "off"}">
          <div class="num">${i + 1}</div>
          <div class="top">
            <h2>${esc(ex.name)}</h2>
          </div>
          <div>
            <p class="vol">${esc(vol)}</p>
            <p>${esc(ex.description)}</p>
            ${ex.adapt ? `<p class="adapt">Adaptation : ${esc(ex.adapt)}</p>` : ""}
            ${mediaHtml(ex)}
            <div class="actions">
              ${videoLink(ex)}
              <label><input type="checkbox" data-action="toggle" data-i="${i}" ${on ? "checked" : ""}> Inclure</label>
            </div>
          </div>
        </article>`;
    }).join("");

    return `
      <button class="back" data-action="home">← Séances</button>
      <header class="header">
        <h1>${esc(s.title)} · ${esc(s.subtitle)}</h1>
        <p class="muted">${esc(s.goal)}</p>
      </header>
      <section>
        <p class="small muted">Nombre de tours par bloc</p>
        <div class="sets-picker" role="group" aria-label="Nombre de tours par bloc">
          ${[1, 2]
            .map((n) => `<button data-action="sets" data-n="${n}" aria-pressed="${state.sets === n}">${n} tour${n > 1 ? "s" : ""}</button>`)
            .join("")}
        </div>
        <ul class="progression small muted">${window.PROGRESSION.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
      </section>
      ${list}
      <div class="sticky-start">
        <button class="btn block big" data-action="start" ${steps.length ? "" : "disabled"}>
          Lancer la séance · ≈ ${Math.round(estSec / 60)} min
        </button>
      </div>`;
  }

  function estimateSeconds(steps) {
    return steps.reduce((t, st, i) => {
      if (st.kind === "rest") return t + st.duration;
      const chained = i > 0 && steps[i - 1].kind === "work";
      return t + (st.ex.type === "time" ? st.ex.target : st.ex.est) + (chained ? CHANGE_ESTIMATE : 0);
    }, 0);
  }

  function ringHtml(remaining, total) {
    const r = 54;
    const c = 2 * Math.PI * r;
    const frac = total > 0 ? remaining / total : 0;
    return `
      <div class="ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle class="track" cx="60" cy="60" r="${r}" fill="none" stroke-width="8"/>
          <circle class="bar" cx="60" cy="60" r="${r}" fill="none" stroke-width="8" stroke-linecap="round"
            stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - frac)}"/>
        </svg>
        <div class="timer" id="timer">${fmtTime(remaining)}</div>
      </div>`;
  }

  function describeWork(st) {
    const parts = [];
    if (st.totalRounds > 1) parts.push(`Tour ${st.round}/${st.totalRounds}`);
    if (st.side) parts.push(sideName(st.ex, st.side));
    return parts.join(" · ");
  }

  function viewRun() {
    const st = state.steps[state.i];
    const workSteps = state.steps.filter((x) => x.kind === "work");
    const doneWork = state.steps.slice(0, state.i).filter((x) => x.kind === "work").length;
    const pct = Math.round((doneWork / workSteps.length) * 100);
    const t = state.timer;

    let body, controls;
    if (st.kind === "rest") {
      const n = st.next;
      body = `
        <p class="phase">${esc(st.label)}</p>
        ${ringHtml(t ? t.remaining : st.duration, t ? t.total : st.duration)}
        <p class="next-up">Ensuite</p>
        <h1 style="font-size:1.5rem">${esc(n.ex.name)}</h1>
        <p class="muted">${esc(describeWork(n))}${n.ex.type === "time" ? ` · ${fmtTime(n.ex.target)} s` : ` · ${esc(n.ex.target)}`}</p>
        ${n.ex !== (state.steps[state.i - 1] || {}).ex ? mediaHtml(n.ex) : ""}`;
      controls = `
        <div class="row">
          <button class="btn secondary" data-action="add15">+15 s</button>
          <button class="btn" data-action="next">Passer</button>
        </div>`;
    } else {
      const ex = st.ex;
      const sub = describeWork(st);
      let center;
      if (ex.type === "time") {
        const ready = t && t.phase === "ready";
        center = ready
          ? `<p class="phase">Prêt…</p>${ringHtml(t.remaining, t.total)}`
          : ringHtml(t ? t.remaining : ex.target, t ? t.total : ex.target);
      } else {
        center = `<p class="target">${esc(ex.target)}</p>`;
      }
      body = `
        <p class="phase">Bloc ${st.block}${sub ? " · " + esc(sub) : ""}</p>
        <h1>${esc(ex.name)}</h1>
        ${center}
        ${mediaHtml(ex)}
        <p class="desc">${esc(ex.description)}</p>
        <p>${videoLink(ex)}</p>`;

      if (ex.type === "time") {
        let main;
        if (!t) main = `<button class="btn big" data-action="timer-start">▶ Démarrer le chrono</button>`;
        else if (t.running) main = `<button class="btn big secondary" data-action="timer-pause">❚❚ Pause</button>`;
        else main = `<button class="btn big" data-action="timer-resume">▶ Reprendre</button>`;
        controls = `
          ${main}
          <div class="row">
            <button class="btn ghost" data-action="prev" ${state.i === 0 ? "disabled" : ""}>← Précédent</button>
            <button class="btn ghost" data-action="next">Passer →</button>
          </div>`;
      } else {
        controls = `
          <button class="btn big" data-action="next">✓ Fait, suivant</button>
          <div class="row">
            <button class="btn ghost" data-action="prev" ${state.i === 0 ? "disabled" : ""}>← Précédent</button>
          </div>`;
      }
    }

    return `
      <section class="run ${st.kind === "rest" ? "resting" : ""}">
        <div class="run-top">
          <button class="back" data-action="quit">✕ Quitter</button>
          <span class="small muted">${doneWork}/${workSteps.length}</span>
        </div>
        <div class="progress"><div style="width:${pct}%"></div></div>
        ${wakeHtml()}
        <div class="run-body">${body}</div>
        <div class="run-controls">${controls}</div>
      </section>`;
  }

  function viewDone() {
    const s = state.session;
    return `
      <section class="done-screen">
        <div class="big-emoji">💪</div>
        <h1>Séance terminée !</h1>
        <p class="muted">${esc(s.title)} · ${esc(s.subtitle)}</p>
        <button class="btn block" data-action="home">Retour aux séances</button>
      </section>`;
  }

  function render() {
    const views = { home: viewHome, session: viewSession, run: viewRun, done: viewDone };
    app.innerHTML = (views[state.view] || viewHome)();
    addHaptics(app);
  }

  // Mise à jour légère du chrono, sans tout redessiner.
  function renderTimer() {
    const t = state.timer;
    const el = document.getElementById("timer");
    if (!t || !el) return render();
    el.textContent = fmtTime(t.remaining);
    const bar = app.querySelector(".ring .bar");
    if (bar) {
      const c = parseFloat(bar.getAttribute("stroke-dasharray"));
      bar.setAttribute("stroke-dashoffset", String(c * (1 - t.remaining / t.total)));
    }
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

  app.addEventListener("click", (e) => {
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
          el.textContent = "Appuie encore pour quitter";
          setTimeout(() => {
            if (el.isConnected) {
              delete el.dataset.armed;
              el.textContent = "✕ Quitter";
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
    }
  });

  app.addEventListener("change", (e) => {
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
  });

  fromHash();
})();
