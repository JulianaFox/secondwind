"use strict";

const form = document.querySelector("#session-form");
const controls = document.querySelector("#session-controls");
const guide = document.querySelector(".guide");
const breathsInput = document.querySelector("#breaths");
const roundsInput = document.querySelector("#rounds");
const holdInput = document.querySelector("#include-hold");
const startButton = form.querySelector('[type="submit"]');
const pauseButton = document.querySelector("#pause");
const endButton = document.querySelector("#end");
const skipButton = document.querySelector("#skip");
const roundCount = document.querySelector("#round-count");
const breathCount = document.querySelector("#breath-count");
const guideState = document.querySelector("#guide-state");
const phaseTitle = document.querySelector("#phase-title");
const phaseDetail = document.querySelector("#phase-detail");
const phaseValue = document.querySelector("#phase-value");
const windMark = document.querySelector("#wind-mark");
const roundProgress = document.querySelector("#round-progress");

const READY_SCALE = 0.38;
const EXHALED_SCALE = 0.13;
const INHALED_SCALE = 0.87;
const EXHALE_EASING_BIAS = 0.2;
const ROUND_REST = 8000;
const STEP_HOLD_DELAY = 350;
const STEP_REPEAT_DELAY = 90;
const numericFields = [breathsInput, roundsInput];

let session = null;
let frameId;

function* sessionPhases(breaths, rounds, includeHold) {
  yield {
    type: "timer", title: "Get ready", detail: "Breathe normally while the session gets ready.",
    duration: 3000, target: READY_SCALE, round: 1, breath: 0, completed: 0,
  };

  for (let round = 1; round <= rounds; round++) {
    yield {
      type: "timer", title: "Round " + round, detail: "Get ready for the first inhale.",
      duration: 1000, target: EXHALED_SCALE, round, breath: 0, completed: 0,
    };

    for (let breath = 1; breath <= breaths; breath++) {
      yield {
        type: "breath", title: "Breathe in", detail: "Take a full breath as the shape expands.",
        duration: 2600, target: INHALED_SCALE, round, breath, completed: breath - 1,
      };
      yield {
        type: "breath", title: "Breathe out", detail: "Let the air out gently as the shape settles.",
        duration: 1700, target: EXHALED_SCALE, easingBias: EXHALE_EASING_BIAS,
        round, breath, completed: breath - 1,
      };
    }

    yield {
      type: "breath", title: "Take a deep breath", detail: "One final breath before the round ends.",
      duration: 4400, target: 1, round, breath: breaths, completed: breaths,
    };
    yield {
      type: "breath", title: "Let it out", detail: "Exhale gently and let the shape settle.",
      duration: 2700, target: EXHALED_SCALE, easingBias: EXHALE_EASING_BIAS,
      round, breath: breaths, completed: breaths,
    };

    if (includeHold) {
      yield {
        type: "hold", title: "Hold your breath", detail: "Skip the hold whenever you need to breathe.",
        duration: 30000 * round, target: EXHALED_SCALE, round, breath: breaths, completed: breaths,
      };
    }

    yield {
      type: "timer", title: "Rest", detail: "Breathe normally and let your rhythm settle.",
      duration: ROUND_REST, target: READY_SCALE, round, breath: breaths, completed: breaths,
    };
  }
}

function setPhaseValue(value) {
  if (phaseValue.textContent === value) return;

  const visible = value !== "";
  windMark.toggleAttribute("hidden", visible);
  phaseValue.hidden = !visible;
  phaseValue.textContent = value;
}

function displayPhase() {
  const phase = session.phase;
  phaseTitle.textContent = phase.title;
  phaseDetail.textContent = phase.detail;
  guideState.textContent = "In progress";
  roundCount.textContent = phase.round + " / " + session.rounds;
  breathCount.textContent = phase.breath + " / " + session.breaths;
  roundProgress.value = phase.completed;
  skipButton.hidden = phase.type !== "hold";
  drawPhase();
}

function drawPhase() {
  const { phase, elapsed, from } = session;
  const progress = Math.min(elapsed / phase.duration, 1);
  // Release more air early in the exhale while keeping both ends of the curve at zero speed.
  const breathProgress = progress + (phase.easingBias ?? 0) * progress * (1 - progress);
  const eased = (1 - Math.cos(breathProgress * Math.PI)) / 2;
  guide.style.setProperty("--breath", from + (phase.target - from) * eased);

  if (phase.type === "breath") {
    setPhaseValue(String(phase.breath));
    return;
  }

  const seconds = Math.max(1, Math.ceil((phase.duration - elapsed) / 1000));
  const time = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  setPhaseValue(phase.type === "hold" ? time : String(seconds));
}

function advance() {
  const next = session.phases.next();
  if (next.done) {
    finishSession(true);
    return;
  }

  session.from = session.phase?.target ?? READY_SCALE;
  session.phase = next.value;
  session.elapsed = 0;
  displayPhase();
}

function tick(now) {
  session.elapsed += Math.max(0, now - session.lastTick);
  session.lastTick = now;

  while (session && session.elapsed >= session.phase.duration) {
    const overrun = session.elapsed - session.phase.duration;
    advance();
    if (session) session.elapsed = overrun;
  }

  if (session) {
    drawPhase();
    frameId = requestAnimationFrame(tick);
  }
}

function startSession(event) {
  event.preventDefault();
  if (session) return;

  for (const input of numericFields) {
    input.setCustomValidity("");
    if (!input.validity.valid) {
      input.setCustomValidity("Enter a whole number from " + input.min + " to " + input.max + ".");
      input.reportValidity();
      return;
    }
  }

  const breaths = breathsInput.valueAsNumber;
  const rounds = roundsInput.valueAsNumber;
  session = {
    breaths,
    rounds,
    phases: sessionPhases(breaths, rounds, holdInput.checked),
    lastTick: performance.now(),
    paused: false,
  };

  form.hidden = true;
  controls.hidden = false;
  document.body.classList.add("is-running");
  pauseButton.textContent = "Pause";
  guideState.hidden = false;
  roundProgress.max = breaths;
  roundProgress.hidden = false;

  advance();
  frameId = requestAnimationFrame(tick);
  pauseButton.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function finishSession(completed) {
  cancelAnimationFrame(frameId);
  session = null;
  guide.style.removeProperty("--breath");
  setPhaseValue("");
  guideState.textContent = completed ? "Complete" : "Ready";
  guideState.hidden = true;
  phaseTitle.textContent = completed ? "Session complete" : "Ready when you are";
  phaseDetail.textContent = completed
    ? "Take a moment and return to your natural rhythm."
    : "Follow the shape as it grows and settles.";
  roundProgress.hidden = true;
  skipButton.hidden = true;
  form.hidden = false;
  controls.hidden = true;
  document.body.classList.remove("is-running");
  startButton.focus();
}

function pauseSession(pageHidden = false) {
  cancelAnimationFrame(frameId);
  session.paused = true;
  pauseButton.textContent = "Resume";
  guideState.textContent = "Paused";
  phaseTitle.textContent = "Session paused";
  phaseDetail.textContent = pageHidden
    ? "The session paused when you left the page. Resume when you’re ready."
    : "Breathe normally. Resume the session when you’re ready.";
}

form.addEventListener("submit", startSession);
form.querySelectorAll("[data-step]").forEach((button) => {
  const input = button.parentElement.querySelector("input");
  const direction = Number(button.dataset.step);
  const min = Number(input.min);
  const max = Number(input.max);
  let repeatTimer;
  let repeated = false;

  function adjustValue() {
    const value = Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : Number(input.defaultValue);
    const next = Math.min(max, Math.max(min, Math.round(value) + direction));
    input.value = next;
    input.setCustomValidity("");
    return next !== (direction > 0 ? max : min);
  }

  function repeatStep() {
    if (form.hidden || document.hidden) return;
    repeated = true;
    if (adjustValue()) repeatTimer = setTimeout(repeatStep, STEP_REPEAT_DELAY);
  }

  function stopRepeating() {
    clearTimeout(repeatTimer);
  }

  button.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    stopRepeating();
    repeated = false;
    repeatTimer = setTimeout(repeatStep, STEP_HOLD_DELAY);
  });

  for (const eventType of ["pointerup", "pointerleave", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(eventType, (event) => {
      if (event.isPrimary) stopRepeating();
    });
  }

  window.addEventListener("blur", stopRepeating);
  button.addEventListener("click", (event) => {
    if (!repeated || event.detail === 0) adjustValue();
  });
  button.addEventListener("contextmenu", (event) => {
    if (event.pointerType === "touch" || event.pointerType === "pen") event.preventDefault();
  });
});

numericFields.forEach((input) => {
  input.addEventListener("input", () => input.setCustomValidity(""));
});

pauseButton.addEventListener("click", () => {
  if (!session) return;
  if (!session.paused) {
    pauseSession();
    return;
  }

  session.paused = false;
  session.lastTick = performance.now();
  pauseButton.textContent = "Pause";
  displayPhase();
  frameId = requestAnimationFrame(tick);
});

endButton.addEventListener("click", () => {
  if (session) finishSession(false);
});

skipButton.addEventListener("click", () => {
  if (session?.phase.type !== "hold") return;
  const wasPaused = session.paused;
  advance();
  session.lastTick = performance.now();
  (wasPaused ? pauseButton : endButton).focus({ preventScroll: true });
  if (wasPaused) pauseSession();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && session && !session.paused) pauseSession(true);
});
