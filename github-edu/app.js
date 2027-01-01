(() => {
  const TOTAL_STEPS = 7;
  const CHECK_STORAGE_KEY = "hiakai_github_edu_checks_v1";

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
        document.title = `${title}｜GitHub 教師方案申請筆記`;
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
    if (target === TOTAL_STEPS) {
      nextBtn.textContent = "回到第 1 步";
    } else {
      nextBtn.textContent = "下一步 →";
    }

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
    if (currentStep > 1) {
      showStep(currentStep - 1);
    }
  });

  nextBtn.addEventListener("click", () => {
    if (currentStep < TOTAL_STEPS) {
      showStep(currentStep + 1);
    } else {
      showStep(1);
    }
  });

  window.addEventListener("hashchange", () => {
    showStep(parseStepFromHash(), { moveFocus: true, updateHash: false });
  });

  // Keyboard arrow navigation when not typing inside a form field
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

  // ===== Per-step checklists (saved locally only, never contains personal data) =====
  const checkboxes = Array.from(document.querySelectorAll('input[type="checkbox"][data-check]'));

  function loadChecks() {
    try {
      const saved = JSON.parse(localStorage.getItem(CHECK_STORAGE_KEY) || "{}");
      checkboxes.forEach((cb) => {
        if (saved[cb.dataset.check]) {
          cb.checked = true;
        }
      });
    } catch {
      // Ignore storage failures in restricted contexts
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
      // Ignore storage failures
    }
    updateDoneBadges();
  }

  function updateDoneBadges() {
    for (let s = 1; s <= TOTAL_STEPS; s += 1) {
      const stepCbs = checkboxes.filter((cb) => cb.dataset.check.startsWith(`${s}-`));
      const allDone = stepCbs.length > 0 && stepCbs.every((cb) => cb.checked);
      const tab = tabs.find((t) => Number(t.dataset.step) === s);
      if (tab) {
        tab.classList.toggle("is-done", allDone);
      }
    }
  }

  checkboxes.forEach((cb) => cb.addEventListener("change", saveChecks));

  // ===== Step 4: A4 English Reference Translation Generator (memory-only, zero persistence) =====
  const MONTHS = [
    "", "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const fields = {
    docType: document.getElementById("f-doc-type"),
    issuerZh: document.getElementById("f-issuer-zh"),
    issuerEn: document.getElementById("f-issuer-en"),
    docNo: document.getElementById("f-doc-no"),
    nameZh: document.getElementById("f-name-zh"),
    nameEn: document.getElementById("f-name-en"),
    schoolZh: document.getElementById("f-school-zh"),
    schoolEn: document.getElementById("f-school-en"),
    schoolAddr: document.getElementById("f-school-addr"),
    roleEn: document.getElementById("f-role-en"),
    dept: document.getElementById("f-dept"),
    issueY: document.getElementById("f-issue-y"),
    issueM: document.getElementById("f-issue-m"),
    issueD: document.getElementById("f-issue-d"),
    startY: document.getElementById("f-start-y"),
    startM: document.getElementById("f-start-m"),
    startD: document.getElementById("f-start-d"),
    endY: document.getElementById("f-end-y"),
    endM: document.getElementById("f-end-m"),
    endD: document.getElementById("f-end-d"),
    summaryEn: document.getElementById("f-summary-en")
  };

  const DOC_PRESETS = {
    appointment: {
      en: "Official Appointment Letter",
      zh: "聘函 / 聘書",
      dateLabel: "Issue Date",
      summary: "This document verifies that the named teacher is officially appointed and currently employed at the above-mentioned school for the specified academic year."
    },
    employment: {
      en: "Certificate of Employment",
      zh: "在職證明書",
      dateLabel: "Date of Issue",
      summary: "This certificate confirms that the named individual is currently employed as a faculty member / teacher at the above-mentioned school as of the issue date."
    },
    schedule: {
      en: "Official Teaching Schedule",
      zh: "教師課表",
      dateLabel: "Schedule / Term Date",
      summary: "This official school teaching schedule confirms that the named teacher is actively teaching classes at the above-mentioned school during the current academic term."
    },
    paystub: {
      en: "Institutional Pay Stub (Financial Figures Redacted)",
      zh: "教職員薪資單（敏感金額已遮蔽）",
      dateLabel: "Pay Period / Issue Date",
      summary: "This recent institutional pay stub (with personal financial figures redacted for privacy) confirms active employment as a teacher at the above-mentioned school."
    },
    other: {
      en: "Faculty Employment Document",
      zh: "教職員在職文件",
      dateLabel: "Document Date",
      summary: "This official school-issued document confirms the active academic affiliation and current teaching employment of the named faculty member."
    }
  };

  const DEMO_VALUES = {
    docType: "appointment",
    issuerZh: "宜蘭縣政府",
    issuerEn: "Yilan County Government, Taiwan (R.O.C.)",
    docNo: "府教輔字第1150000000號",
    nameZh: "阿凱",
    nameEn: "LIN A-KAI",
    schoolZh: "宜蘭縣立中華國民中學",
    schoolEn: "Yilan County Chunghua Junior High School",
    schoolAddr: "No. 100, Sec. 1, Nuzhong Rd., Yilan City, Yilan County 26058, Taiwan",
    roleEn: "Teacher / Faculty Member",
    dept: "Mathematics Domain (數學領域)",
    issueY: "115", issueM: "8", issueD: "27",
    startY: "115", startM: "8", startD: "1",
    endY: "116", endM: "7", endD: "31",
    summaryEn: DOC_PRESETS.appointment.summary
  };

  function convertRocDate(yStr, mStr, dStr) {
    const y = parseInt((yStr || "").trim(), 10);
    const m = parseInt((mStr || "").trim(), 10);
    const dRaw = (dStr || "").trim();
    const d = dRaw === "" ? null : parseInt(dRaw, 10);

    if (!Number.isFinite(y) || y <= 0 || !Number.isFinite(m) || m < 1 || m > 12) {
      return { valid: false, short: "", full: "" };
    }
    if (d !== null && (!Number.isFinite(d) || d < 1 || d > 31)) {
      return { valid: false, short: "", full: "" };
    }

    const gregY = y + 1911;
    const monthName = MONTHS[m];
    if (d === null) {
      return {
        valid: true,
        gregY,
        short: `${monthName} ${gregY}`,
        full: `${monthName} ${gregY} (ROC Year ${y}, Month ${m})`
      };
    }
    return {
      valid: true,
      gregY,
      short: `${monthName} ${d}, ${gregY}`,
      full: `${monthName} ${d}, ${gregY} (ROC Year ${y}, Month ${m}, Day ${d})`
    };
  }

  function renderSheet() {
    const preset = DOC_PRESETS[fields.docType.value] || DOC_PRESETS.appointment;
    const issuerZh = fields.issuerZh.value.trim();
    const issuerEn = fields.issuerEn.value.trim();
    const docNo = fields.docNo.value.trim();
    const nameZh = fields.nameZh.value.trim();
    const nameEn = fields.nameEn.value.trim();
    const schoolZh = fields.schoolZh.value.trim();
    const schoolEn = fields.schoolEn.value.trim();
    const schoolAddr = fields.schoolAddr.value.trim();
    const roleEn = fields.roleEn.value.trim();
    const dept = fields.dept.value.trim();
    const summaryEn = fields.summaryEn.value.trim();

    const issue = convertRocDate(fields.issueY.value, fields.issueM.value, fields.issueD.value);
    const start = convertRocDate(fields.startY.value, fields.startM.value, fields.startD.value);
    const end = convertRocDate(fields.endY.value, fields.endM.value, fields.endD.value);

    document.getElementById("preview-issue-date").textContent = issue.valid ? `→ 西元：${issue.short}` : "";
    document.getElementById("preview-start-date").textContent = start.valid ? `→ 西元：${start.short}` : "";
    document.getElementById("preview-end-date").textContent = end.valid ? `→ 西元：${end.short}` : "";

    document.getElementById("out-header-doc").textContent = [issuerZh, preset.zh].filter(Boolean).join(" ") || preset.en;
    document.getElementById("out-doc-type").textContent = `${preset.en} (${preset.zh})`;

    const hasIssuer = Boolean(issuerEn || issuerZh);
    document.getElementById("row-issuer").hidden = !hasIssuer;
    document.getElementById("out-issuer").textContent = issuerEn && issuerZh ? `${issuerEn} (${issuerZh})` : (issuerEn || issuerZh);

    document.getElementById("row-doc-no").hidden = !docNo;
    document.getElementById("out-doc-no").textContent = docNo;

    document.getElementById("label-issue-date").textContent = preset.dateLabel;
    document.getElementById("row-issue-date").hidden = !issue.valid;
    document.getElementById("out-issue-date").textContent = issue.full;

    document.getElementById("out-school").textContent = schoolEn && schoolZh ? `${schoolEn} (${schoolZh})` : (schoolEn || schoolZh || "—");

    document.getElementById("row-addr").hidden = !schoolAddr;
    document.getElementById("out-addr").textContent = schoolAddr;

    const facultyName = nameEn && nameZh ? `${nameEn} (${nameZh})` : (nameEn || nameZh || "—");
    document.getElementById("out-faculty").textContent = roleEn ? `${facultyName}, ${roleEn}` : facultyName;

    document.getElementById("row-dept").hidden = !dept;
    document.getElementById("out-dept").textContent = dept;

    let termText = "";
    if (start.valid && end.valid) {
      termText = `${start.short} – ${end.short} (Academic Year ${start.gregY}–${end.gregY} / ROC ${fields.startY.value.trim()}學年度)`;
    } else if (start.valid) {
      termText = `Effective from ${start.short} (Currently Employed)`;
    } else if (end.valid) {
      termText = `Valid through ${end.short}`;
    }
    document.getElementById("row-term").hidden = !termText;
    document.getElementById("out-term").textContent = termText;

    document.getElementById("box-summary").hidden = !summaryEn;
    document.getElementById("out-summary").textContent = summaryEn;
  }

  fields.docType?.addEventListener("change", () => {
    const preset = DOC_PRESETS[fields.docType.value];
    if (preset && fields.summaryEn) {
      const current = fields.summaryEn.value.trim();
      const isDefaultOrEmpty = current === "" || Object.values(DOC_PRESETS).some((p) => p.summary === current);
      if (isDefaultOrEmpty) {
        fields.summaryEn.value = preset.summary;
      }
    }
    renderSheet();
  });

  Object.values(fields).forEach((el) => {
    if (!el) return;
    el.addEventListener("input", renderSheet);
    el.addEventListener("change", renderSheet);
  });

  document.getElementById("btn-fill-demo")?.addEventListener("click", () => {
    Object.entries(DEMO_VALUES).forEach(([k, v]) => {
      if (fields[k]) fields[k].value = v;
    });
    renderSheet();
  });

  document.getElementById("btn-clear-form")?.addEventListener("click", () => {
    Object.entries(fields).forEach(([k, el]) => {
      if (!el) return;
      if (k === "docType") {
        el.selectedIndex = 0;
      } else {
        el.value = "";
      }
    });
    renderSheet();
  });

  document.getElementById("btn-print-sheet")?.addEventListener("click", () => {
    renderSheet();
    window.print();
  });

  // Init
  loadChecks();
  renderSheet();
  showStep(parseStepFromHash(), { moveFocus: false, updateHash: false });
})();
