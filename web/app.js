(function () {
  const THEME_KEY = "morroway-theme";
  const AUTH_KEY = "morroway-auth-token";
  const DRAFT_KEY = "morroway-question-draft";
  const root = document.documentElement;

  const TOPIC_STITCH = {
    travel: {
      icon: "flight",
      desc: "항공·숙소·일정을 한 흐름으로 정리합니다.",
    },
    salary: {
      icon: "account_balance_wallet",
      desc: "수입·저축·월 예산 배분을 관리합니다.",
    },
    "future-goal": {
      icon: "flag",
      desc: "장기 목표를 실행 가능한 습관으로 나눕니다.",
    },
  };

  const SHELL_NAV = {
    main: [{ href: "/plans.html", label: "내 계획" }],
    question: [{ href: "/index.html", label: "주제 선택" }],
    result: [
      { href: "/question.html", label: "질문으로" },
      { href: "/plans.html", label: "내 계획" },
    ],
    plans: [{ href: "/index.html", label: "새 계획" }],
    share: [{ href: "/index.html", label: "홈" }],
  };

  async function setupShell() {
    const mount = document.getElementById("mw-shell-mount");
    if (!mount) return;
    try {
      const response = await fetch("/partials/shell.html");
      if (!response.ok) return;
      mount.innerHTML = await response.text();
      const nav = document.getElementById("shell-nav");
      const page = document.body.dataset.page;
      const links = SHELL_NAV[page] || [];
      if (nav) {
        nav.innerHTML = links
          .map(function (link) {
            return `<a class="mw-btn mw-btn-ghost" href="${link.href}">${link.label}</a>`;
          })
          .join("");
      }
    } catch (_error) {
      /* shell optional */
    }
  }

  function updateThemeIcon() {
    const icon = document.querySelector("#theme-toggle .mw-icon");
    if (!icon) return;
    icon.textContent = root.getAttribute("data-theme") === "dark" ? "light_mode" : "dark_mode";
  }

  function setupTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") {
      root.setAttribute("data-theme", saved);
    } else {
      const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      root.setAttribute("data-theme", prefersDark ? "dark" : "light");
    }
    updateThemeIcon();

    const toggle = document.getElementById("theme-toggle");
    if (!toggle) return;
    toggle.addEventListener("click", function () {
      const current = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
      const next = current === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem(THEME_KEY, next);
      updateThemeIcon();
    });
  }

  function setupAuth() {
    const loginBtn = document.getElementById("login-btn");
    const logoutBtn = document.getElementById("logout-btn");
    const authState = document.getElementById("auth-state");

    function setState() {
      const token = localStorage.getItem(AUTH_KEY);
      if (!authState) return;
      authState.textContent = token ? "로그인됨: demo-user(JWT)" : "비로그인";
      if (loginBtn) loginBtn.classList.toggle("hidden", Boolean(token));
      if (logoutBtn) logoutBtn.classList.toggle("hidden", !token);
    }

    if (loginBtn) {
      loginBtn.addEventListener("click", async function () {
        try {
          const login = await fetch("/api/v1/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: "demo-user", displayName: "Demo User" }),
          });
          const payload = await login.json();
          if (!login.ok) throw new Error(payload.error?.message || "로그인 실패");
          localStorage.setItem(AUTH_KEY, payload.accessToken);
          setState();
        } catch (error) {
          if (authState) authState.textContent = `로그인 오류: ${error.message}`;
        }
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        localStorage.removeItem(AUTH_KEY);
        setState();
      });
    }

    setState();
  }

  function getAuthHeader() {
    const token = localStorage.getItem(AUTH_KEY);
    if (!token) return {};
    return { Authorization: `Bearer ${token}` };
  }

  async function api(path, options) {
    const response = await fetch(`/api/v1${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
        ...(options && options.headers ? options.headers : {}),
      },
    });
    const contentType = response.headers.get("content-type") || "";
    const body = contentType.includes("application/json") ? await response.json() : null;
    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem(AUTH_KEY);
      }
      const message = body && body.error ? body.error.message : "요청에 실패했습니다.";
      throw new Error(message);
    }
    return body;
  }

  function normalizeAnswerMap(answers) {
    if (Array.isArray(answers)) {
      if (answers.length && answers[0] && typeof answers[0].questionId === "string") {
        return Object.fromEntries(answers.map((item) => [item.questionId, item.value]));
      }
      const map = {};
      Object.keys(answers).forEach(function (key) {
        if (key !== "length") map[key] = answers[key];
      });
      return map;
    }
    if (answers && typeof answers === "object") {
      return answers;
    }
    return {};
  }

  function readDraft() {
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || "{}");
      if (draft.answers !== undefined) {
        draft.answers = normalizeAnswerMap(draft.answers);
      }
      return draft;
    } catch (_error) {
      return {};
    }
  }

  function writeDraft(nextDraft) {
    const payload = { ...nextDraft };
    if (payload.answers !== undefined) {
      payload.answers = normalizeAnswerMap(payload.answers);
    }
    localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
  }

  function setupMainPage() {
    const page = document.body.dataset.page;
    if (page !== "main") return;

    const topicGrid = document.getElementById("topic-grid");
    const errorCard = document.getElementById("main-error");
    const retryBtn = document.getElementById("retry-topics");

    async function loadTopics() {
      topicGrid.innerHTML =
        '<div class="mw-skeleton"></div><div class="mw-skeleton"></div><div class="mw-skeleton"></div>';
      errorCard.classList.add("hidden");
      try {
        const data = await api("/meta/topics");
        const draft = readDraft();
        topicGrid.innerHTML = data.topics
          .map(function (topic) {
            const meta = TOPIC_STITCH[topic.id] || { icon: "topic", desc: "" };
            const selected = draft.topic === topic.id ? " is-selected" : "";
            return `<article class="mw-topic-card${selected}" data-topic="${topic.id}" tabindex="0" role="button">
              <div class="mw-topic-icon"><span class="mw-icon">${meta.icon}</span></div>
              <h3>${topic.name}</h3>
              <p>${meta.desc || `질문 ${topic.questionCount}개`}</p>
              <div class="mw-topic-footer">
                <span class="mw-badge ${selected ? "mw-badge-primary" : "mw-badge-muted"}">${selected ? "선택됨" : "시작하기"}</span>
                <span class="mw-icon">arrow_forward</span>
              </div>
            </article>`;
          })
          .join("");
      } catch (error) {
        topicGrid.innerHTML = "";
        errorCard.classList.remove("hidden");
        errorCard.querySelector("p").textContent = error.message;
      }
    }

    topicGrid.addEventListener("click", function (event) {
      const card = event.target.closest("[data-topic]");
      if (!card) return;
      const topic = card.getAttribute("data-topic");
      if (!topic) return;
      writeDraft({ topic, answers: {} });
      location.href = "/question.html";
    });

    retryBtn.addEventListener("click", loadTopics);
    loadTopics();
  }

  function setupQuestionPage() {
    const page = document.body.dataset.page;
    if (page !== "question") return;

    const progress = document.getElementById("progress");
    const progressFill = document.getElementById("progress-fill");
    const questionText = document.getElementById("question-text");
    const optionsBox = document.getElementById("question-options");
    const prevBtn = document.getElementById("prev-btn");
    const nextBtn = document.getElementById("next-btn");
    const saveBtn = document.getElementById("save-btn");
    const resultBtn = document.getElementById("go-result-btn");
    const emptyState = document.getElementById("question-empty");
    const toast = document.getElementById("question-toast");
    let plannerMeta = { mode: "rule", usesLlm: false, saveDurationHint: "" };
    let saving = false;

    function setQuestionToast(message, tone, options) {
      const opts = options || {};
      if (!toast) return;
      toast.classList.remove("hidden", "ok", "warn", "err", "muted", "is-loading");
      if (opts.loading) toast.classList.add("is-loading");
      if (tone === "ok") toast.classList.add("ok");
      else if (tone === "warn") toast.classList.add("warn");
      else if (tone === "err") toast.classList.add("err");
      else toast.classList.add("muted");
      toast.textContent = message;
    }

    function setQuestionBusy(busy) {
      saving = busy;
      [prevBtn, nextBtn, saveBtn, resultBtn].forEach(function (btn) {
        if (btn) btn.disabled = busy;
      });
      if (saveBtn) {
        saveBtn.textContent = busy ? "저장 중…" : "저장";
      }
    }

    api("/meta/planner")
      .then(function (meta) {
        plannerMeta = meta;
      })
      .catch(function () {
        /* optional meta */
      });

    const draft = readDraft();
    if (!draft.topic) {
      emptyState.classList.remove("hidden");
      return;
    }
    if (!["travel", "salary", "future-goal"].includes(draft.topic)) {
      emptyState.classList.remove("hidden");
      emptyState.querySelector("p").textContent = "지원하지 않는 주제입니다. 홈에서 다시 선택해 주세요.";
      return;
    }
    emptyState.classList.add("hidden");
    draft.answers = normalizeAnswerMap(draft.answers);
    writeDraft(draft);
    draft.sequence = Array.isArray(draft.sequence) ? draft.sequence : [];
    let cursor = 0;
    let questionSetLoaded = null;

    function getOptions(question, answers) {
      if (question.type === "single_dynamic") {
        const pivot = answers[question.dynamicBy] || "rest";
        const branch = question.dynamicOptions && question.dynamicOptions[pivot];
        if (branch && branch.length) return branch;
        return (question.dynamicOptions && question.dynamicOptions.other) || [];
      }
      return question.options || [];
    }

    function makeSequence(set) {
      if (draft.topic === "travel") {
        const ids = [
          "q1_goal",
          "q2_tripType",
          "q2b_destination_optional",
          "q3_duration",
          "q4_budget",
          "q5_departure",
          "q6_companion",
          "q7_goalBranch",
          "q8_constraints",
          "q9_blocker",
          "q10_commitment",
        ];
        return ids.map((id) => set.questions.find((item) => item.id === id)).filter(Boolean);
      }
      return set.questions.slice();
    }

    async function loadQuestionSet() {
      return api("/question-sets/" + encodeURIComponent(draft.topic));
    }

    function needsOtherText(question, answers) {
      if (!question.allowOther) return false;
      if (question.type === "multi") {
        const value = answers[question.id];
        return Array.isArray(value) && value.includes("other");
      }
      return answers[question.id] === "other";
    }

    function isAnswered(question, value) {
      if (question.type === "text_optional") return true;
      if (question.type === "multi") {
        if (!Array.isArray(value) || value.length === 0) return false;
        if (value.includes("other")) {
          const text = draft.answers[`${question.id}_text`];
          return typeof text === "string" && text.trim().length >= 1;
        }
        return true;
      }
      if (!value) return false;
      if (question.allowOther && value === "other") {
        const text = draft.answers[`${question.id}_text`];
        return typeof text === "string" && text.trim().length >= 1;
      }
      return true;
    }

    function invalidateGoalBranch() {
      delete draft.answers.q7_goalBranch;
      delete draft.answers.q7_goalBranch_text;
    }

    function renderOtherInput(question) {
      const wrap = document.getElementById("question-other-wrap");
      if (!wrap) return;
      wrap.innerHTML = "";
      if (!needsOtherText(question, draft.answers)) {
        wrap.classList.add("hidden");
        return;
      }
      wrap.classList.remove("hidden");
      const label = document.createElement("label");
      label.className = "mw-other-label";
      label.textContent = "기타 내용 (1~200자)";
      const textarea = document.createElement("textarea");
      textarea.className = "mw-other-input";
      textarea.rows = 3;
      textarea.maxLength = 200;
      textarea.placeholder = "직접 입력";
      const textKey = `${question.id}_text`;
      textarea.value = draft.answers[textKey] || "";
      textarea.addEventListener("input", function () {
        draft.answers[textKey] = textarea.value.slice(0, 200);
        writeDraft(draft);
        render();
      });
      wrap.appendChild(label);
      wrap.appendChild(textarea);
    }

    function renderQuestion(question) {
      const otherWrap = document.getElementById("question-other-wrap");
      if (otherWrap) {
        otherWrap.innerHTML = "";
        otherWrap.classList.add("hidden");
      }
      optionsBox.innerHTML = "";

      if (question.type === "text_optional") {
        const optionalLabel = document.createElement("p");
        optionalLabel.className = "mw-optional-label muted";
        optionalLabel.textContent = "선택 — 비워 두고 다음으로 넘어갈 수 있습니다.";
        optionsBox.appendChild(optionalLabel);
        const textarea = document.createElement("textarea");
        textarea.className = "mw-other-input";
        textarea.rows = 2;
        textarea.maxLength = 200;
        textarea.placeholder = question.placeholder || "";
        textarea.value = draft.answers[question.id] || "";
        textarea.addEventListener("input", function () {
          const trimmed = textarea.value.trim();
          if (trimmed) draft.answers[question.id] = trimmed;
          else delete draft.answers[question.id];
          writeDraft(draft);
          render();
        });
        optionsBox.appendChild(textarea);
        return;
      }

      const options = getOptions(question, draft.answers);
      const current = draft.answers[question.id];
      if (!options.length) {
        optionsBox.innerHTML = "<p class='warn'>질문 옵션이 없습니다. 이전 질문(여행 가치)을 먼저 선택해 주세요.</p>";
        return;
      }

      options.forEach(function (option) {
        const btn = document.createElement("button");
        btn.className = "mw-btn";
        btn.type = "button";
        btn.textContent = option.label;
        const selected =
          question.type === "multi"
            ? Array.isArray(current) && current.includes(option.id)
            : current === option.id;
        if (selected) btn.classList.add("mw-selected");
        btn.addEventListener("click", function () {
          if (question.type === "multi") {
            const nextValue = Array.isArray(draft.answers[question.id])
              ? [...draft.answers[question.id]]
              : [];
            const idx = nextValue.indexOf(option.id);
            if (idx >= 0) nextValue.splice(idx, 1);
            else nextValue.push(option.id);
            const maxSelect = question.maxSelect || 99;
            draft.answers[question.id] = nextValue.slice(0, maxSelect);
            if (!nextValue.includes("other")) delete draft.answers[`${question.id}_text`];
          } else {
            const prevGoal = question.id === "q1_goal" ? draft.answers.q1_goal : null;
            draft.answers[question.id] = option.id;
            if (option.id !== "other") delete draft.answers[`${question.id}_text`];
            if (
              draft.topic === "travel" &&
              question.id === "q1_goal" &&
              prevGoal !== option.id
            ) {
              invalidateGoalBranch();
              if (questionSetLoaded) draft.sequence = makeSequence(questionSetLoaded);
            }
          }
          writeDraft(draft);
          render();
        });
        optionsBox.appendChild(btn);
      });
      renderOtherInput(question);
    }

    function render() {
      const question = draft.sequence[cursor];
      const total = draft.sequence.length || 1;
      const requiredCount = draft.sequence.filter(function (q) {
        return q.type !== "text_optional";
      }).length;
      progress.textContent = `${cursor + 1}/${total} (필수 ${requiredCount} + 선택 1)`;
      if (progressFill) {
        progressFill.style.width = `${Math.round(((cursor + 1) / total) * 100)}%`;
      }
      questionText.textContent = question.title;
      renderQuestion(question);
      prevBtn.disabled = cursor === 0;
      nextBtn.disabled = cursor >= draft.sequence.length - 1;
      resultBtn.disabled = !draft.sequence.every(function (item) {
        return isAnswered(item, draft.answers[item.id]);
      });
    }

    prevBtn.addEventListener("click", function () {
      cursor -= 1;
      render();
    });
    nextBtn.addEventListener("click", function () {
      const question = draft.sequence[cursor];
      if (!isAnswered(question, draft.answers[question.id])) {
        setQuestionToast("현재 질문에 응답해 주세요.", "warn");
        return;
      }
      cursor += 1;
      render();
    });
    saveBtn.addEventListener("click", async function () {
      if (saving) return;
      const missing = draft.sequence.filter(function (item) {
        return !isAnswered(item, draft.answers[item.id]);
      });
      if (missing.length > 0) {
        setQuestionToast(
          `저장 전에 ${missing.length}개 질문 응답이 필요합니다.`,
          "warn",
        );
        return;
      }
      const hint = plannerMeta.saveDurationHint || "";
      setQuestionBusy(true);
      setQuestionToast(
        `저장 중… 계획을 생성하고 있습니다. ${hint}`.trim(),
        "muted",
        { loading: true },
      );
      const started = Date.now();
      try {
        await api("/plans", {
          method: "POST",
          body: JSON.stringify({
            topic: draft.topic,
            title:
              draft.topic === "salary"
                ? "월급 관리 계획"
                : draft.topic === "future-goal"
                  ? "미래 목표 계획"
                  : "여행 계획",
            guestDraftId: "gd_local",
            answers: normalizeAnswerMap(draft.answers),
          }),
        });
        const sec = Math.max(1, Math.round((Date.now() - started) / 1000));
        setQuestionToast(`저장 완료 (${sec}초)`, "ok");
      } catch (error) {
        setQuestionToast(error.message, "err");
      } finally {
        setQuestionBusy(false);
      }
    });
    resultBtn.addEventListener("click", function () {
      location.href = "/result.html";
    });
    loadQuestionSet()
      .then(function (set) {
        questionSetLoaded = set;
        draft.sequence = makeSequence(set);
        writeDraft(draft);
        render();
      })
      .catch(function (error) {
        setQuestionToast(`질문셋 로드 실패: ${error.message}`, "err");
      });
  }

  async function requestPreview(topic, answers) {
    const response = await fetch("/api/v1/plans/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: topic || "travel",
        answers: normalizeAnswerMap(answers),
      }),
    });
    const contentType = response.headers.get("content-type") || "";
    const body = contentType.includes("application/json") ? await response.json() : null;
    if (!response.ok) {
      const message = body && body.error ? body.error.message : "미리보기 요청에 실패했습니다.";
      throw new Error(message);
    }
    return body;
  }

  function setupResultPage() {
    const page = document.body.dataset.page;
    if (page !== "result") return;

    const statusText = document.getElementById("result-status");
    const title = document.getElementById("result-title");
    const summary = document.getElementById("result-summary");
    const why = document.getElementById("result-why");
    const goal = document.getElementById("result-goal");
    const day7 = document.getElementById("result-7d");
    const day30 = document.getElementById("result-30d");
    const budget = document.getElementById("result-budget");
    const checklist = document.getElementById("result-checklist");
    const firstAction = document.getElementById("result-first-action");
    const locationSection = document.getElementById("result-location-hints");
    const locationList = document.getElementById("result-location-hints-list");
    const budgetGuideSection = document.getElementById("result-budget-guide");
    const budgetRange = document.getElementById("result-budget-range");
    const budgetItems = document.getElementById("result-budget-items");
    const budgetDisclaimer = document.getElementById("result-budget-disclaimer");
    const prepSection = document.getElementById("result-prep-timeline");
    const prepList = document.getElementById("result-prep-list");
    const blockerSection = document.getElementById("result-blocker-focus");
    const blockerTitle = document.getElementById("result-blocker-title");
    const blockerPriorities = document.getElementById("result-blocker-priorities");
    const loadBtn = document.getElementById("load-latest-btn");
    const regenerateBtn = document.getElementById("regenerate-btn");
    const shareBtn = document.getElementById("make-share-btn");
    const shareState = document.getElementById("share-state");
    const generationBadge = document.getElementById("generation-badge");
    const decisionsCard = document.getElementById("result-decisions-card");
    const decisionsSalary = document.getElementById("result-decisions-salary");
    const decisionsFuture = document.getElementById("result-decisions-future");
    const salaryProgress = document.getElementById("salary-decisions-progress");
    const salaryPlanTitle = document.getElementById("salary-plan-title");
    const salaryIncomeTotal = document.getElementById("salary-income-total");
    const salaryExpenseBody = document.getElementById("salary-expense-body");
    const salaryExpenseAdd = document.getElementById("salary-expense-add");
    const salaryGoalsEditor = document.getElementById("salary-goals-editor");
    const buildSalaryBtn = document.getElementById("build-salary-document-btn");
    const futureProgress = document.getElementById("future-decisions-progress");
    const futurePlanTitle = document.getElementById("future-plan-title");
    const futureMatrixHead = document.getElementById("future-matrix-head");
    const futureMatrixBody = document.getElementById("future-matrix-body");
    const buildFutureBtn = document.getElementById("build-future-document-btn");
    const documentPreviewTitle = document.getElementById("document-preview-title");
    const FUTURE_AGE_BANDS = ["24-30", "30-40", "40-50", "50-60", "60-70", "70-80", "80-95", "95+"];
    const FUTURE_ROW_LABELS = [
      { id: "activities", label: "예상 활동" },
      { id: "motto", label: "모토" },
      { id: "capital", label: "예상 자본" },
      { id: "expenses", label: "예상 지출" },
      { id: "health", label: "건강관리" },
    ];
    const decisionsProgress = document.getElementById("decisions-progress");
    const decisionTripTitle = document.getElementById("decision-trip-title");
    const decisionCompanionSummary = document.getElementById("decision-companion-summary");
    const decisionMembersWrap = document.getElementById("decision-members-wrap");
    const decisionMembers = document.getElementById("decision-members");
    const decisionStartDate = document.getElementById("decision-start-date");
    const decisionEndDate = document.getElementById("decision-end-date");
    const decisionsHint = document.getElementById("decisions-hint");
    const resultNearTermTitle = document.getElementById("result-near-term-title");
    const resultLongTermCard = document.getElementById("result-long-term-card");
    const resultLongTermTitle = document.getElementById("result-long-term-title");
    const COMPANION_LABELS = {
      solo: "혼자",
      couple: "커플",
      friends: "친구",
      family_kids: "가족(아이 포함)",
      family_parents: "가족(부모님 포함)",
      other: "기타",
    };
    const decisionTotalCost = document.getElementById("decision-total-cost");
    const itineraryBody = document.getElementById("itinerary-editor-body");
    const itineraryAddRow = document.getElementById("itinerary-add-row");
    const buildDocumentBtn = document.getElementById("build-document-btn");
    const polishDocumentBtn = document.getElementById("polish-document-btn");
    const documentPreviewCard = document.getElementById("document-preview-card");
    const documentPreviewFrame = document.getElementById("document-preview-frame");
    const downloadHtmlBtn = document.getElementById("download-html-btn");
    const printDocumentBtn = document.getElementById("print-document-btn");
    const saveDecisionsBtn = document.getElementById("save-decisions-btn");
    let currentPlanId = "";
    let currentTopic = "travel";
    let currentAnswers = {};
    let currentResult = {};
    let userDecisions = null;
    let lastDocumentHtml = "";

    function readUserDecisionsFromDraft() {
      const draft = readDraft();
      if (draft.userDecisions) return draft.userDecisions;
      if (draft.result && draft.result.userDecisions) return draft.result.userDecisions;
      return null;
    }

    function writeUserDecisionsToDraft() {
      const draft = readDraft();
      draft.userDecisions = userDecisions;
      writeDraft(draft);
    }

    function sumRowCosts(rows) {
      return (rows || []).reduce(function (acc, row) {
        const n = Number(row.cost);
        return acc + (Number.isFinite(n) && n >= 0 ? n : 0);
      }, 0);
    }

    function validateDecisionsLocal(decisions, topic) {
      const t = topic || currentTopic;
      if (!decisions) return { ok: false, filled: 0, total: 1 };
      if (t === "salary") {
        const incomeOk = Number(decisions.incomeTotal) > 0;
        const exp = decisions.expenseRows || [];
        const expOk =
          exp.length > 0 && exp.every(function (r) {
            return r.category && String(r.category).trim() && Number(r.amount) >= 0;
          });
        const goals = decisions.financialGoals || [];
        const goalOk =
          goals.length > 0 &&
          goals.every(function (g) {
            return (
              g.goalTitle &&
              String(g.goalTitle).trim() &&
              Array.isArray(g.executionBullets) &&
              g.executionBullets.some(function (b) {
                return String(b).trim();
              })
            );
          });
        const filled = (incomeOk ? 1 : 0) + (expOk ? 1 : 0) + (goalOk ? 1 : 0);
        return { ok: filled >= 3, filled, total: 3 };
      }
      if (t === "future-goal") {
        let cells = 0;
        const matrix = decisions.ageMatrix || {};
        FUTURE_ROW_LABELS.forEach(function (row) {
          FUTURE_AGE_BANDS.forEach(function (band) {
            const v = matrix[row.id] && matrix[row.id][band];
            if (v && String(v).trim()) cells += 1;
          });
        });
        return { ok: cells >= 3, filled: cells, total: 3 };
      }
      const hints = [];
      let filled = 0;
      const total = 3;
      if (decisions.tripTitle && decisions.tripTitle.trim()) {
        filled += 1;
      } else {
        hints.push("계획표 제목");
      }
      if (decisions.startDate && decisions.endDate) {
        if (decisions.endDate < decisions.startDate) {
          hints.push("종료일이 시작일보다 빠릅니다");
        } else {
          filled += 1;
        }
      } else {
        hints.push("시작일·종료일");
      }
      const rows = decisions.itineraryRows || [];
      const badRows = [];
      rows.forEach(function (r, index) {
        if (!r || !r.dayLabel || !r.time || !r.destination || !r.content) {
          badRows.push(index + 1);
        }
      });
      if (rows.length > 0 && badRows.length === 0) {
        filled += 1;
      } else if (rows.length === 0) {
        hints.push("일정 행 1개 이상");
      } else {
        hints.push("일정 " + badRows.join(",") + "행: 시간·목적지·내용 확인");
      }
      return { ok: filled >= total, filled, total, hints };
    }

    function companionDisplayFromAnswers(answers) {
      if (!answers || !answers.q6_companion) return "";
      if (answers.q6_companion === "other") {
        const text = answers.q6_companion_text;
        return typeof text === "string" && text.trim() ? text.trim() : "기타";
      }
      return COMPANION_LABELS[answers.q6_companion] || answers.q6_companion;
    }

    function applyCompanionUi(answers) {
      const label = companionDisplayFromAnswers(answers);
      const isSolo = answers && answers.q6_companion === "solo";
      if (decisionCompanionSummary) {
        decisionCompanionSummary.textContent = label ? "동행: " + label + " (질문에서 선택)" : "";
        decisionCompanionSummary.classList.toggle("hidden", !label);
      }
      if (decisionMembersWrap) {
        decisionMembersWrap.classList.toggle("hidden", isSolo);
      }
      if (userDecisions && label) {
        userDecisions.members = label;
        if (isSolo && decisionMembers) decisionMembers.value = "";
      }
    }

    function syncDecisionsFromForm() {
      if (!userDecisions) userDecisions = { itineraryRows: [] };
      userDecisions.tripTitle = decisionTripTitle ? decisionTripTitle.value.trim() : "";
      const fromAnswers = companionDisplayFromAnswers(currentAnswers);
      if (currentAnswers && currentAnswers.q6_companion === "solo") {
        userDecisions.members = fromAnswers;
      } else {
        userDecisions.members =
          (decisionMembers && decisionMembers.value.trim()) || fromAnswers || userDecisions.members || "";
      }
      userDecisions.startDate = decisionStartDate ? decisionStartDate.value : "";
      userDecisions.endDate = decisionEndDate ? decisionEndDate.value : "";
      if (userDecisions.startDate && userDecisions.endDate && userDecisions.endDate >= userDecisions.startDate) {
        const dur =
          currentAnswers && currentAnswers.q3_duration
            ? { "2d1n": "1박 2일", "3d2n": "2박 3일", "4d3n": "3박 4일", "5d_plus": "5일 이상" }[
                currentAnswers.q3_duration
              ] || ""
            : "";
        userDecisions.durationLabel =
          userDecisions.startDate + " ~ " + userDecisions.endDate + (dur ? " (" + dur + ")" : "");
      }
      const rowSum = sumRowCosts(userDecisions.itineraryRows);
      const manualTotal = decisionTotalCost ? Number(decisionTotalCost.value) : rowSum;
      userDecisions.totalCost = Number.isFinite(manualTotal) ? manualTotal : rowSum;
      userDecisions.totalCostOverride =
        decisionTotalCost && Number(decisionTotalCost.value) !== rowSum;
      writeUserDecisionsToDraft();
      updateDecisionsProgress();
    }

    function updateDecisionsProgress() {
      const v = validateDecisionsLocal(userDecisions, currentTopic);
      if (currentTopic === "travel" && decisionsProgress) {
        decisionsProgress.textContent = `필수 ${v.filled}/${v.total} · 일정 ${(userDecisions && userDecisions.itineraryRows && userDecisions.itineraryRows.length) || 0}행`;
      }
      if (currentTopic === "travel" && decisionsHint) {
        if (!v.ok && v.hints && v.hints.length) {
          decisionsHint.textContent = "아직 필요: " + v.hints.join(", ");
          decisionsHint.classList.remove("hidden");
        } else {
          decisionsHint.textContent = "";
          decisionsHint.classList.add("hidden");
        }
      }
      if (currentTopic === "salary" && salaryProgress) {
        salaryProgress.textContent = `필수 ${v.filled}/${v.total} · 지출 ${(userDecisions && userDecisions.expenseRows && userDecisions.expenseRows.length) || 0}행`;
      }
      if (currentTopic === "future-goal" && futureProgress) {
        futureProgress.textContent = `필수 셀 ${v.filled}/${v.total} (최소 3칸)`;
      }
      if (buildDocumentBtn) buildDocumentBtn.disabled = currentTopic !== "travel" || !v.ok;
      if (buildSalaryBtn) buildSalaryBtn.disabled = currentTopic !== "salary" || !v.ok;
      if (buildFutureBtn) buildFutureBtn.disabled = currentTopic !== "future-goal" || !v.ok;
    }

    function renderItineraryEditor() {
      if (!itineraryBody || !userDecisions) return;
      itineraryBody.innerHTML = "";
      (userDecisions.itineraryRows || []).forEach(function (row, index) {
        const tr = document.createElement("tr");
        const fields = ["dayLabel", "time", "destination", "content", "address", "cost"];
        fields.forEach(function (field) {
          const td = document.createElement("td");
          const input = document.createElement("input");
          input.type = field === "cost" ? "number" : "text";
          input.className = "mw-input";
          input.value = row[field] != null ? row[field] : "";
          input.addEventListener("input", function () {
            userDecisions.itineraryRows[index][field] =
              field === "cost" ? Number(input.value) || 0 : input.value;
            if (field === "cost") {
              const sum = sumRowCosts(userDecisions.itineraryRows);
              if (decisionTotalCost && !userDecisions.totalCostOverride) {
                decisionTotalCost.value = String(sum);
                userDecisions.totalCost = sum;
              }
            }
            syncDecisionsFromForm();
          });
          td.appendChild(input);
          tr.appendChild(td);
        });
        const actionTd = document.createElement("td");
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "mw-btn";
        delBtn.textContent = "삭제";
        delBtn.addEventListener("click", function () {
          userDecisions.itineraryRows.splice(index, 1);
          renderItineraryEditor();
          syncDecisionsFromForm();
        });
        actionTd.appendChild(delBtn);
        tr.appendChild(actionTd);
        itineraryBody.appendChild(tr);
      });
    }

    function initUserDecisions(suggested, saved) {
      userDecisions = saved || suggested || { itineraryRows: [] };
      if (!Array.isArray(userDecisions.itineraryRows)) userDecisions.itineraryRows = [];
      if (decisionTripTitle) decisionTripTitle.value = userDecisions.tripTitle || "";
      if (decisionStartDate) decisionStartDate.value = userDecisions.startDate || "";
      if (decisionEndDate) decisionEndDate.value = userDecisions.endDate || "";
      if (decisionMembers) decisionMembers.value = userDecisions.members || "";
      applyCompanionUi(currentAnswers);
      if (decisionTotalCost) decisionTotalCost.value = String(userDecisions.totalCost || 0);
      renderItineraryEditor();
      updateDecisionsProgress();
      writeUserDecisionsToDraft();
    }

    function showTopicDocumentUi(topic) {
      if (decisionsCard) decisionsCard.classList.toggle("hidden", topic !== "travel");
      if (decisionsSalary) decisionsSalary.classList.toggle("hidden", topic !== "salary");
      if (decisionsFuture) decisionsFuture.classList.toggle("hidden", topic !== "future-goal");
      if (documentPreviewTitle) {
        const titles = {
          travel: "여행계획서 미리보기",
          salary: "월급 계획서 미리보기",
          "future-goal": "미래목표 계획서 미리보기",
        };
        documentPreviewTitle.textContent = titles[topic] || "계획서 미리보기";
      }
    }

    function syncSalaryFromForm() {
      if (!userDecisions) userDecisions = {};
      userDecisions.planTitle = salaryPlanTitle ? salaryPlanTitle.value.trim() : "";
      userDecisions.incomeTotal = salaryIncomeTotal ? Number(salaryIncomeTotal.value) : 0;
      writeUserDecisionsToDraft();
      updateDecisionsProgress();
    }

    function renderSalaryExpenseEditor() {
      if (!salaryExpenseBody || !userDecisions) return;
      salaryExpenseBody.innerHTML = "";
      (userDecisions.expenseRows || []).forEach(function (row, index) {
        const tr = document.createElement("tr");
        ["category", "amount", "detail"].forEach(function (field) {
          const td = document.createElement("td");
          const input = document.createElement("input");
          input.className = "mw-input";
          input.type = field === "amount" ? "number" : "text";
          input.value = row[field] != null ? row[field] : "";
          input.addEventListener("input", function () {
            userDecisions.expenseRows[index][field] =
              field === "amount" ? Number(input.value) || 0 : input.value;
            syncSalaryFromForm();
          });
          td.appendChild(input);
          tr.appendChild(td);
        });
        const actionTd = document.createElement("td");
        const del = document.createElement("button");
        del.type = "button";
        del.className = "mw-btn";
        del.textContent = "삭제";
        del.addEventListener("click", function () {
          userDecisions.expenseRows.splice(index, 1);
          renderSalaryExpenseEditor();
          syncSalaryFromForm();
        });
        actionTd.appendChild(del);
        tr.appendChild(actionTd);
        salaryExpenseBody.appendChild(tr);
      });
    }

    function renderSalaryGoalsEditor() {
      if (!salaryGoalsEditor || !userDecisions) return;
      salaryGoalsEditor.innerHTML = "";
      (userDecisions.financialGoals || []).forEach(function (goal, gIndex) {
        const block = document.createElement("div");
        block.className = "mw-goal-block";
        const titleIn = document.createElement("input");
        titleIn.className = "mw-input";
        titleIn.placeholder = "목표 제목";
        titleIn.value = goal.goalTitle || "";
        titleIn.addEventListener("input", function () {
          userDecisions.financialGoals[gIndex].goalTitle = titleIn.value;
          syncSalaryFromForm();
        });
        const summaryIn = document.createElement("input");
        summaryIn.className = "mw-input";
        summaryIn.placeholder = "목표 요약";
        summaryIn.value = goal.goalSummary || "";
        summaryIn.addEventListener("input", function () {
          userDecisions.financialGoals[gIndex].goalSummary = summaryIn.value;
          syncSalaryFromForm();
        });
        const bullets = document.createElement("textarea");
        bullets.className = "mw-other-input";
        bullets.rows = 2;
        bullets.placeholder = "실행 항목 (줄바꿈)";
        bullets.value = (goal.executionBullets || []).join("\n");
        bullets.addEventListener("input", function () {
          userDecisions.financialGoals[gIndex].executionBullets = bullets.value
            .split("\n")
            .map(function (s) {
              return s.trim();
            })
            .filter(Boolean);
          syncSalaryFromForm();
        });
        block.appendChild(titleIn);
        block.appendChild(summaryIn);
        block.appendChild(bullets);
        salaryGoalsEditor.appendChild(block);
      });
    }

    function initSalaryDecisions(suggested, saved) {
      userDecisions = saved || suggested || { expenseRows: [], financialGoals: [] };
      if (!Array.isArray(userDecisions.expenseRows)) userDecisions.expenseRows = [];
      if (!Array.isArray(userDecisions.financialGoals)) userDecisions.financialGoals = [];
      if (salaryPlanTitle) {
        salaryPlanTitle.value = userDecisions.planTitle || "월 소득 및 지출계획서";
      }
      if (salaryIncomeTotal) {
        salaryIncomeTotal.value = String(userDecisions.incomeTotal || 0);
      }
      renderSalaryExpenseEditor();
      renderSalaryGoalsEditor();
      updateDecisionsProgress();
      writeUserDecisionsToDraft();
    }

    function renderFutureMatrixEditor() {
      if (!futureMatrixHead || !futureMatrixBody || !userDecisions) return;
      futureMatrixHead.innerHTML =
        "<tr><th>구분</th>" +
        FUTURE_AGE_BANDS.map(function (b) {
          return "<th>" + b + "</th>";
        }).join("") +
        "</tr>";
      futureMatrixBody.innerHTML = "";
      const matrix = userDecisions.ageMatrix || {};
      FUTURE_ROW_LABELS.forEach(function (row) {
        const tr = document.createElement("tr");
        const th = document.createElement("th");
        th.textContent = row.label;
        tr.appendChild(th);
        FUTURE_AGE_BANDS.forEach(function (band) {
          const td = document.createElement("td");
          const ta = document.createElement("textarea");
          ta.className = "mw-matrix-cell";
          ta.rows = 2;
          ta.value = (matrix[row.id] && matrix[row.id][band]) || "";
          ta.addEventListener("input", function () {
            if (!userDecisions.ageMatrix[row.id]) userDecisions.ageMatrix[row.id] = {};
            userDecisions.ageMatrix[row.id][band] = ta.value;
            writeUserDecisionsToDraft();
            updateDecisionsProgress();
          });
          td.appendChild(ta);
          tr.appendChild(td);
        });
        futureMatrixBody.appendChild(tr);
      });
    }

    function initFutureDecisions(suggested, saved) {
      userDecisions = saved || suggested || { ageMatrix: {} };
      if (!userDecisions.ageMatrix) userDecisions.ageMatrix = {};
      FUTURE_ROW_LABELS.forEach(function (row) {
        if (!userDecisions.ageMatrix[row.id]) userDecisions.ageMatrix[row.id] = {};
        FUTURE_AGE_BANDS.forEach(function (band) {
          if (userDecisions.ageMatrix[row.id][band] == null) {
            userDecisions.ageMatrix[row.id][band] = "";
          }
        });
      });
      if (futurePlanTitle) {
        futurePlanTitle.value = userDecisions.planTitle || "연령대별 미래목표 계획표";
      }
      renderFutureMatrixEditor();
      updateDecisionsProgress();
      writeUserDecisionsToDraft();
    }

    async function requestDocumentPreview() {
      if (currentTopic === "travel") syncDecisionsFromForm();
      if (currentTopic === "salary") syncSalaryFromForm();
      const response = await fetch("/api/v1/plans/preview/document", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: currentTopic,
          answers: normalizeAnswerMap(currentAnswers),
          result: currentResult,
          userDecisions: userDecisions,
        }),
      });
      const contentType = response.headers.get("content-type") || "";
      const body = contentType.includes("application/json") ? await response.json() : null;
      if (!response.ok) {
        const message = body && body.error ? body.error.message : "계획서 생성에 실패했습니다.";
        throw new Error(message);
      }
      return body;
    }

    function showDocumentHtml(html) {
      lastDocumentHtml = html;
      if (documentPreviewCard) documentPreviewCard.classList.remove("hidden");
      if (documentPreviewFrame) {
        documentPreviewFrame.srcdoc = html;
      }
    }

    function downloadHtmlFile(html, filename) {
      const blob = new Blob([html], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    }

    function printDocumentHtml(html) {
      const win = window.open("", "_blank");
      if (!win) {
        statusText.textContent = "팝업이 차단되었습니다. HTML 다운로드 후 브라우저에서 인쇄해 주세요.";
        return;
      }
      win.document.write(html);
      win.document.close();
      win.focus();
      win.print();
    }

    async function fetchStubDocument(topic) {
      const response = await fetch("/api/v1/plans/preview/document-stub", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ? body.error.message : "양식 생성 실패");
      return body.html;
    }

    function updateGenerationBadge(result) {
      if (!generationBadge) return;
      if (result && result.generation && result.generation.fallbackUsed) {
        generationBadge.textContent = "규칙 기반 초안으로 표시 중";
        generationBadge.classList.remove("hidden");
      } else {
        generationBadge.classList.add("hidden");
      }
    }

    function renderListEl(el, items) {
      if (!el) return;
      const list = items || [];
      if (el.tagName === "UL" || el.tagName === "OL") {
        el.innerHTML = list
          .map(function (item) {
            return `<li>${item}</li>`;
          })
          .join("");
      } else {
        el.textContent = list.join(", ");
      }
    }

    function renderV3Sections(result) {
      const isV3 = Array.isArray(result.locationHints) && result.locationHints.length > 0;
      if (locationSection) locationSection.classList.toggle("hidden", !isV3);
      if (budgetGuideSection) budgetGuideSection.classList.toggle("hidden", !isV3);
      if (prepSection) prepSection.classList.toggle("hidden", !isV3);
      if (blockerSection) blockerSection.classList.toggle("hidden", !isV3);
      if (!isV3) return;

      if (locationList) {
        locationList.innerHTML = (result.locationHints || [])
          .map(function (hint) {
            return `<article class="mw-hint-card">
              <h4>${hint.regionLabel}</h4>
              <p class="muted">${hint.tripFit || ""}</p>
              <p class="warn">${hint.caution || ""}</p>
            </article>`;
          })
          .join("");
      }

      const guide = result.budgetGuide || {};
      if (budgetRange) budgetRange.textContent = guide.totalRangeLabel || "";
      if (budgetItems) {
        budgetItems.innerHTML = (guide.items || [])
          .map(function (item) {
            const note = item.note ? ` — ${item.note}` : "";
            return `<li><strong>${item.label}</strong> ${item.percent}% · ${item.amountHint || ""}${note}</li>`;
          })
          .join("");
      }
      if (budgetDisclaimer) budgetDisclaimer.textContent = guide.disclaimer || "";

      if (prepList) {
        prepList.innerHTML = (result.prepTimeline || [])
          .map(function (row) {
            return `<li><span class="mw-badge mw-badge-muted">${row.phase}</span> <strong>${row.title}</strong> — ${row.detail || ""}</li>`;
          })
          .join("");
      }

      const focus = result.blockerFocus || {};
      if (blockerTitle) blockerTitle.textContent = focus.title || "중점 실행 순서";
      if (blockerPriorities) {
        blockerPriorities.innerHTML = (focus.priorities || [])
          .map(function (p) {
            return `<li>${p}</li>`;
          })
          .join("");
      }
    }

    function renderResult(detail, options) {
      const opts = options || {};
      const result = detail.result || {};
      currentTopic = detail.topic || readDraft().topic || "travel";
      currentAnswers = detail.answers || readDraft().answers || {};
      currentResult = result;
      showTopicDocumentUi(currentTopic);

      const saved = (result && result.userDecisions) || readUserDecisionsFromDraft();
      const suggested = detail.suggestedUserDecisions || saved;
      if (currentTopic === "travel") {
        initUserDecisions(suggested, saved);
      } else if (currentTopic === "salary") {
        initSalaryDecisions(suggested, saved);
      } else if (currentTopic === "future-goal") {
        initFutureDecisions(suggested, saved);
      }

      const defaultTitles = {
        travel: "여행 계획",
        salary: "월급 관리 계획",
        "future-goal": "미래 목표 계획",
      };
      title.textContent =
        opts.titleText ||
        `${detail.title || defaultTitles[currentTopic] || "계획"} ${detail.isLegacyVersion ? "(v1 플랜)" : ""}`;
      summary.textContent = result.summary || result.goal || "-";
      why.innerHTML = (result.whyThisPlan || [])
        .map(function (item) {
          return `<li>${item}</li>`;
        })
        .join("");
      goal.textContent = result.goal || result.summary || "-";
      const labels = result.timelineLabels || {};
      if (resultNearTermTitle && labels.nearTerm) {
        resultNearTermTitle.textContent = labels.nearTerm;
      }
      if (resultLongTermTitle && labels.longTerm) {
        resultLongTermTitle.textContent = labels.longTerm;
      }
      if (resultLongTermCard) {
        const hideLong =
          labels.showLongTerm === false ||
          (Array.isArray(result.plan30d) && result.plan30d.length === 0);
        resultLongTermCard.classList.toggle("hidden", hideLong);
      }
      renderListEl(day7, result.plan7d);
      renderListEl(day30, result.plan30d);
      if (currentTopic === "salary") {
        const split = result.budgetSplit || {};
        budget.textContent = `저축 ${split.savings || 0}% / 고정 ${split.fixed || 0}% / 변동 ${split.variable || 0}% / 연간비정기 ${split.annual || 0}%`;
      } else if (result.budgetGuide && Array.isArray(result.budgetGuide.items)) {
        budget.textContent = result.budgetGuide.items
          .map(function (item) {
            return `${item.label} ${item.percent}%`;
          })
          .join(" · ");
      } else {
        const split = result.budgetSplit || {};
        budget.textContent = `교통 ${split.transport || 0}% / 숙소 ${split.lodging || 0}% / 식비 ${split.food || 0}% / 체험·입장 ${split.activity || 0}%`;
      }
      checklist.innerHTML = (result.checklist || [])
        .map(function (item) {
          return `<label class="mw-checklist-item"><input type="checkbox" ${item.done ? "checked" : ""} disabled /> <span>${item.label}</span></label>`;
        })
        .join("");
      firstAction.textContent = result.firstActionToday || "-";
      renderV3Sections(result);
      updateGenerationBadge(result);
      if (detail.planId) {
        currentPlanId = detail.planId;
        shareBtn.dataset.planId = detail.planId;
      }
    }

    async function loadPreviewFromDraft() {
      const draft = readDraft();
      if (!draft.answers || Object.keys(draft.answers).length === 0) {
        return false;
      }
      statusText.textContent = "로딩 중...";
      const topic = draft.topic || "travel";
      const preview = await requestPreview(topic, draft.answers);
      const titleMap = {
        travel: "질문 기반 여행 계획 (미리보기)",
        salary: "질문 기반 월급 계획 (미리보기)",
        "future-goal": "질문 기반 미래목표 (미리보기)",
      };
      renderResult(
        {
          title: titleMap[topic] || "미리보기",
          topic: topic,
          answers: draft.answers,
          result: preview.result,
          suggestedUserDecisions: preview.suggestedUserDecisions,
        },
        { titleText: titleMap[topic] },
      );
      statusText.textContent = "미리보기 완료 — 저장하려면 질문 화면에서 저장하세요.";
      return true;
    }

    async function loadLatest() {
      statusText.textContent = "로딩 중...";
      const list = await api("/plans?limit=1");
      if (!list.items.length) {
        statusText.textContent = "빈 데이터: 먼저 질문을 저장해 주세요.";
        return;
      }
      const detail = await api(`/plans/${list.items[0].planId}`);
      renderResult(detail);
      statusText.textContent = "완료";
    }

    async function loadInitial() {
      statusText.textContent = "로딩 중...";
      try {
        const previewLoaded = await loadPreviewFromDraft();
        if (!previewLoaded) {
          const token = localStorage.getItem(AUTH_KEY);
          if (token) {
            await loadLatest();
          } else {
            statusText.textContent = "질문을 완료하거나 로그인 후 저장된 결과를 불러오세요.";
          }
        }
      } catch (error) {
        statusText.textContent = `오류: ${error.message}`;
      }
    }

    async function regenerate() {
      statusText.textContent = "다시 생성 중...";
      try {
        const token = localStorage.getItem(AUTH_KEY);
        if (token && currentPlanId) {
          const detail = await api(`/plans/${currentPlanId}/regenerate`, {
            method: "POST",
            body: JSON.stringify({ preserveChecklistDone: true }),
          });
          renderResult(detail);
          statusText.textContent = "재생성 완료";
          return;
        }
        const draft = readDraft();
        if (!draft.answers || Object.keys(draft.answers).length === 0) {
          statusText.textContent = "재생성할 답변이 없습니다. 질문을 먼저 완료해 주세요.";
          return;
        }
        const topic = draft.topic || "travel";
        const preview = await requestPreview(topic, draft.answers);
        renderResult(
          {
            title: "미리보기",
            topic: topic,
            result: preview.result,
            suggestedUserDecisions: preview.suggestedUserDecisions,
          },
          { titleText: "미리보기 재생성" },
        );
        statusText.textContent = "미리보기 재생성 완료";
      } catch (error) {
        statusText.textContent = `오류: ${error.message}`;
      }
    }

    shareBtn.addEventListener("click", async function () {
      if (!shareBtn.dataset.planId) return;
      try {
        const payload = await api(`/plans/${shareBtn.dataset.planId}/share`, {
          method: "POST",
          body: JSON.stringify({ enabled: true }),
        });
        shareState.innerHTML = `공유 링크 생성 완료: <a href="${payload.shareUrl}">${payload.shareUrl}</a>`;
      } catch (error) {
        shareState.textContent = `공유 실패: ${error.message}`;
        shareState.className = "err";
      }
    });
    loadBtn.addEventListener("click", async function () {
      try {
        await loadLatest();
      } catch (error) {
        statusText.textContent = `오류: ${error.message}`;
      }
    });
    if (regenerateBtn) {
      regenerateBtn.addEventListener("click", regenerate);
    }

    if (decisionTripTitle) decisionTripTitle.addEventListener("input", syncDecisionsFromForm);
    if (decisionMembers) decisionMembers.addEventListener("input", syncDecisionsFromForm);
    if (decisionStartDate) decisionStartDate.addEventListener("change", syncDecisionsFromForm);
    if (decisionEndDate) decisionEndDate.addEventListener("change", syncDecisionsFromForm);
    if (decisionTotalCost) {
      decisionTotalCost.addEventListener("input", function () {
        if (userDecisions) userDecisions.totalCostOverride = true;
        syncDecisionsFromForm();
      });
    }
    if (itineraryAddRow) {
      itineraryAddRow.addEventListener("click", function () {
        if (!userDecisions) userDecisions = { itineraryRows: [] };
        userDecisions.itineraryRows.push({
          dayLabel: "1일차",
          time: "10:00",
          destination: "",
          content: "",
          address: "",
          cost: 0,
        });
        renderItineraryEditor();
        syncDecisionsFromForm();
      });
    }
    if (buildDocumentBtn) {
      buildDocumentBtn.addEventListener("click", async function () {
        syncDecisionsFromForm();
        const v = validateDecisionsLocal(userDecisions, "travel");
        if (!v.ok) {
          statusText.textContent =
            "계획서를 만들려면: " + (v.hints && v.hints.length ? v.hints.join(", ") : "필수 항목을 채워 주세요");
          updateDecisionsProgress();
          return;
        }
        statusText.textContent = "계획서 생성 중...";
        try {
          const doc = await requestDocumentPreview();
          showDocumentHtml(doc.html);
          statusText.textContent = "계획서 미리보기 준비 완료";
        } catch (error) {
          statusText.textContent = `오류: ${error.message}`;
        }
      });
    }
    if (downloadHtmlBtn) {
      downloadHtmlBtn.addEventListener("click", function () {
        if (!lastDocumentHtml) {
          statusText.textContent = "먼저 「여행계획서 만들기」를 실행하세요.";
          return;
        }
        const date = new Date().toISOString().slice(0, 10);
        downloadHtmlFile(lastDocumentHtml, `morroway-${currentTopic}-plan-${date}.html`);
      });
    }
    if (printDocumentBtn) {
      printDocumentBtn.addEventListener("click", function () {
        if (!lastDocumentHtml) {
          statusText.textContent = "먼저 「여행계획서 만들기」를 실행하세요.";
          return;
        }
        printDocumentHtml(lastDocumentHtml);
      });
    }
    if (saveDecisionsBtn) {
      saveDecisionsBtn.addEventListener("click", async function () {
        syncDecisionsFromForm();
        const token = localStorage.getItem(AUTH_KEY);
        if (!token || !currentPlanId) {
          statusText.textContent = "로그인·저장된 플랜이 있을 때만 서버에 저장됩니다. (로컬 초안은 자동 저장됨)";
          return;
        }
        try {
          await api(`/plans/${currentPlanId}/decisions`, {
            method: "PATCH",
            body: JSON.stringify({ userDecisions: userDecisions }),
          });
          statusText.textContent = "결정 내용 저장 완료";
        } catch (error) {
          statusText.textContent = `저장 실패: ${error.message}`;
        }
      });
    }
    if (polishDocumentBtn) {
      polishDocumentBtn.addEventListener("click", async function () {
        if (!currentPlanId) {
          statusText.textContent = "문장 다듬기는 저장된 플랜에서만 가능합니다.";
          return;
        }
        try {
          const payload = await api(`/plans/${currentPlanId}/document/polish`, { method: "POST" });
          userDecisions = payload.userDecisions;
          initUserDecisions(userDecisions, userDecisions);
          statusText.textContent = payload.polished ? "문장 다듬기 완료" : "변경 없음";
        } catch (error) {
          statusText.textContent = `오류: ${error.message}`;
        }
      });
    }
    if (salaryPlanTitle) salaryPlanTitle.addEventListener("input", syncSalaryFromForm);
    if (salaryIncomeTotal) salaryIncomeTotal.addEventListener("input", syncSalaryFromForm);
    if (salaryExpenseAdd) {
      salaryExpenseAdd.addEventListener("click", function () {
        if (!userDecisions.expenseRows) userDecisions.expenseRows = [];
        userDecisions.expenseRows.push({ category: "", amount: 0, detail: "" });
        renderSalaryExpenseEditor();
        syncSalaryFromForm();
      });
    }
    if (buildSalaryBtn) {
      buildSalaryBtn.addEventListener("click", async function () {
        syncSalaryFromForm();
        statusText.textContent = "계획서 생성 중...";
        try {
          const doc = await requestDocumentPreview();
          showDocumentHtml(doc.html);
          statusText.textContent = "월급 계획서 미리보기 준비 완료";
        } catch (error) {
          statusText.textContent = `오류: ${error.message}`;
        }
      });
    }
    if (futurePlanTitle) {
      futurePlanTitle.addEventListener("input", function () {
        if (userDecisions) userDecisions.planTitle = futurePlanTitle.value.trim();
        writeUserDecisionsToDraft();
      });
    }
    if (buildFutureBtn) {
      buildFutureBtn.addEventListener("click", async function () {
        statusText.textContent = "계획서 생성 중...";
        try {
          const doc = await requestDocumentPreview();
          showDocumentHtml(doc.html);
          statusText.textContent = "미래목표 계획서 미리보기 준비 완료";
        } catch (error) {
          statusText.textContent = `오류: ${error.message}`;
        }
      });
    }

    api("/meta/planner")
      .then(function (meta) {
        if (polishDocumentBtn && meta.usesLlm) polishDocumentBtn.classList.remove("hidden");
      })
      .catch(function () {});

    loadInitial();
  }

  function setupPlansPage() {
    const page = document.body.dataset.page;
    if (page !== "plans") return;

    const searchInput = document.getElementById("search-input");
    const topicSelect = document.getElementById("topic-select");
    const tableBody = document.getElementById("plans-tbody");
    const status = document.getElementById("plans-status");
    const prevBtn = document.getElementById("pager-prev");
    const nextBtn = document.getElementById("pager-next");
    const pagerCurrent = document.getElementById("pager-current");
    let cursor = 0;
    let nextCursor = null;

    async function load() {
      status.textContent = "로딩 중...";
      if (pagerCurrent) pagerCurrent.textContent = String(Math.floor(cursor / 15) + 1);
      const params = new URLSearchParams();
      params.set("limit", "15");
      params.set("cursor", String(cursor));
      if (searchInput.value.trim()) params.set("search", searchInput.value.trim());
      if (topicSelect.value) params.set("topic", topicSelect.value);

      try {
        const data = await api(`/plans?${params.toString()}`);
        tableBody.innerHTML = data.items
          .map(function (item) {
            return `<tr><td>${item.title}</td><td>${item.topic}</td><td>${item.updatedAt.slice(0, 10)}</td><td>${item.status}</td></tr>`;
          })
          .join("");
        if (!data.items.length) {
          tableBody.innerHTML = "<tr><td colspan='4'>빈 데이터: 저장된 계획 없음</td></tr>";
        }
        nextCursor = data.nextCursor;
        prevBtn.disabled = cursor === 0;
        nextBtn.disabled = nextCursor === null;
        status.textContent = "완료";
      } catch (error) {
        status.textContent = `오류: ${error.message}`;
        tableBody.innerHTML = "<tr><td colspan='4'>목록 조회 실패</td></tr>";
      }
    }

    document.getElementById("search-btn").addEventListener("click", function () {
      cursor = 0;
      load();
    });
    document.getElementById("reset-btn").addEventListener("click", function () {
      searchInput.value = "";
      topicSelect.value = "";
      cursor = 0;
      load();
    });
    prevBtn.addEventListener("click", function () {
      cursor = Math.max(0, cursor - 15);
      load();
    });
    nextBtn.addEventListener("click", function () {
      if (nextCursor === null) return;
      cursor = nextCursor;
      load();
    });

    load();
  }

  function setupSharePage() {
    const page = document.body.dataset.page;
    if (page !== "share") return;

    const status = document.getElementById("share-status");
    const goal = document.getElementById("share-goal");
    const summary = document.getElementById("share-summary");
    const checklist = document.getElementById("share-checklist");
    const version = document.getElementById("share-version");

    async function load() {
      const params = new URLSearchParams(location.search);
      const shareId = params.get("shareId");
      if (!shareId) {
        status.textContent = "빈 데이터: shareId가 없습니다.";
        status.className = "warn";
        return;
      }

      status.textContent = "로딩 중...";
      status.className = "muted";
      try {
        const data = await api(`/share/${shareId}`, { headers: {} });
        const result = data.result || {};
        goal.textContent = result.goal || result.summary || "-";
        if (summary) summary.textContent = result.summary || "-";
        if (checklist) {
          checklist.innerHTML = (result.checklist || [])
            .map(function (item) {
              return `<label class="mw-checklist-item"><input type="checkbox" disabled ${item.done ? "checked" : ""} /> <span>${item.label}</span></label>`;
            })
            .join("");
        }
        version.textContent = data.isLegacyVersion ? "v1 플랜" : "최신";
        status.textContent = "읽기 전용 공유 보기";
        status.className = "ok";
      } catch (error) {
        status.textContent = `오류: ${error.message}`;
        status.className = "err";
      }
    }

    load();
  }

  async function boot() {
    await setupShell();
    setupTheme();
    setupAuth();
    setupMainPage();
    setupQuestionPage();
    setupResultPage();
    setupPlansPage();
    setupSharePage();
  }

  boot();
})();
