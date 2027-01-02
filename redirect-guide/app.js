(() => {
  const TOTAL_STEPS = 7;
  const CHECK_STORAGE_KEY = "redirect_guide_checks_v1";

  const panels = Array.from(document.querySelectorAll(".step-panel"));
  const tabs = Array.from(document.querySelectorAll(".step-tab"));
  const prevBtn = document.getElementById("btn-prev");
  const nextBtn = document.getElementById("btn-next");
  const counterEl = document.getElementById("step-counter");
  const progressEl = document.getElementById("step-progress");
  const pagerStatusEl = document.getElementById("pager-status");

  let currentStep = 1;

  function parseStepFromHash() {
    const m = window.location.hash.match(/^#step-([1-7])$/);
    return m ? Number(m[1]) : 1;
  }

  function showStep(step, { moveFocus = true, updateHash = true } = {}) {
    const target = Math.max(1, Math.min(TOTAL_STEPS, step));
    currentStep = target;

    panels.forEach((panel) => {
      const isTarget = Number(panel.dataset.step) === target;
      panel.hidden = !isTarget;
      if (isTarget) {
        const title = panel.dataset.title || `步驟 ${target}`;
        document.title = `${title}｜自訂短網址轉址教學`;
      }
    });

    tabs.forEach((tab) => {
      const s = Number(tab.dataset.step);
      if (s === target) {
        tab.setAttribute("aria-current", "step");
        tab.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      } else {
        tab.removeAttribute("aria-current");
      }
    });

    counterEl.textContent = `步驟 ${target} / ${TOTAL_STEPS}`;
    progressEl.value = target;
    progressEl.textContent = `${target} / ${TOTAL_STEPS}`;
    pagerStatusEl.textContent = `第 ${target} 步，共 ${TOTAL_STEPS} 步`;

    prevBtn.disabled = target === 1;
    nextBtn.textContent = target === TOTAL_STEPS ? "回到第 1 步" : "下一步 →";

    if (updateHash) {
      history.replaceState(null, "", `#step-${target}`);
    }

    if (moveFocus) {
      const activePanel = panels.find((p) => Number(p.dataset.step) === target);
      const heading = activePanel?.querySelector("h2");
      if (heading) {
        heading.focus({ preventScroll: false });
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      showStep(Number(tab.dataset.step));
    });
  });

  prevBtn.addEventListener("click", () => {
    if (currentStep > 1) showStep(currentStep - 1);
  });

  nextBtn.addEventListener("click", () => {
    showStep(currentStep < TOTAL_STEPS ? currentStep + 1 : 1);
  });

  window.addEventListener("hashchange", () => {
    showStep(parseStepFromHash(), { moveFocus: true, updateHash: false });
  });

  document.addEventListener("keydown", (e) => {
    if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (e.key === "ArrowRight" && currentStep < TOTAL_STEPS) {
      showStep(currentStep + 1);
    } else if (e.key === "ArrowLeft" && currentStep > 1) {
      showStep(currentStep - 1);
    }
  });

  // Per-step checklists (saved locally only)
  const checkboxes = Array.from(document.querySelectorAll('input[type="checkbox"][data-check]'));

  function loadChecks() {
    try {
      const saved = JSON.parse(localStorage.getItem(CHECK_STORAGE_KEY) || "{}");
      checkboxes.forEach((cb) => {
        if (saved[cb.dataset.check]) cb.checked = true;
      });
    } catch {
      // Ignore storage errors
    }
    updateDoneBadges();
  }

  function saveChecks() {
    const state = {};
    checkboxes.forEach((cb) => {
      if (cb.checked) state[cb.dataset.check] = true;
    });
    try {
      localStorage.setItem(CHECK_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
    updateDoneBadges();
  }

  function updateDoneBadges() {
    for (let s = 1; s <= TOTAL_STEPS; s += 1) {
      const stepCbs = checkboxes.filter((cb) => cb.dataset.check.startsWith(`${s}-`));
      const allDone = stepCbs.length > 0 && stepCbs.every((cb) => cb.checked);
      const tab = tabs.find((t) => Number(t.dataset.step) === s);
      if (tab) tab.classList.toggle("is-done", allDone);
    }
  }

  checkboxes.forEach((cb) => cb.addEventListener("change", saveChecks));

  // Copy buttons for AI prompts
  const copyTimers = new WeakMap();
  document.querySelectorAll("button[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const targetId = btn.dataset.copyTarget;
      const sourceEl = document.getElementById(targetId);
      const statusEl = document.querySelector(`[data-copy-status="${targetId}"]`);
      if (!sourceEl || !statusEl) return;

      const text = sourceEl.textContent || "";
      try {
        await navigator.clipboard.writeText(text);
        statusEl.textContent = "已複製提示詞！可以直接貼給你的 AI。";
      } catch {
        statusEl.textContent = "瀏覽器不允許自動複製，請手動全選底下文字複製。";
      }

      clearTimeout(copyTimers.get(btn));
      copyTimers.set(
        btn,
        setTimeout(() => {
          statusEl.textContent = "";
        }, 3500),
      );
    });
  });

  loadChecks();
  showStep(parseStepFromHash(), { moveFocus: false, updateHash: false });
})();
