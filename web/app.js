(function () {
  const THEME_KEY = "morroway-theme";
  const AUTH_KEY = "morroway-auth-token";
  const DRAFT_KEY = "morroway-question-draft";
  const root = document.documentElement;

  function setupTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") {
      root.setAttribute("data-theme", saved);
    } else {
      const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      root.setAttribute("data-theme", prefersDark ? "dark" : "light");
    }

    const toggle = document.getElementById("theme-toggle");
    if (!toggle) return;
    toggle.addEventListener("click", function () {
      const current = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
      const next = current === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem(THEME_KEY, next);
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

  function readDraft() {
    try {
      return JSON.parse(localStorage.getItem(DRAFT_KEY) || "{}");
    } catch (_error) {
      return {};
    }
  }

  function writeDraft(nextDraft) {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(nextDraft));
  }

  function setupMainPage() {
    const page = document.body.dataset.page;
    if (page !== "main") return;

    const topicGrid = document.getElementById("topic-grid");
    const errorCard = document.getElementById("main-error");
    const retryBtn = document.getElementById("retry-topics");

    async function loadTopics() {
      topicGrid.innerHTML = "<p class='muted'>로딩 중...</p>";
      errorCard.classList.add("hidden");
      try {
        const data = await api("/meta/topics");
        topicGrid.innerHTML = data.topics
          .map(function (topic) {
            return `<div class="card"><h3>${topic.name}</h3><p class="muted">질문 ${topic.questionCount}개</p><button class="btn primary" data-topic="${topic.id}">시작</button></div>`;
          })
          .join("");
      } catch (error) {
        topicGrid.innerHTML = "";
        errorCard.classList.remove("hidden");
        errorCard.querySelector("p").textContent = error.message;
      }
    }

    topicGrid.addEventListener("click", function (event) {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const topic = target.dataset.topic;
      if (!topic) return;
      writeDraft({ topic, answers: [] });
      location.href = "/question.html";
    });

    retryBtn.addEventListener("click", loadTopics);
    loadTopics();
  }

  function setupQuestionPage() {
    const page = document.body.dataset.page;
    if (page !== "question") return;

    const progress = document.getElementById("progress");
    const questionText = document.getElementById("question-text");
    const optionsBox = document.getElementById("question-options");
    const prevBtn = document.getElementById("prev-btn");
    const nextBtn = document.getElementById("next-btn");
    const saveBtn = document.getElementById("save-btn");
    const resultBtn = document.getElementById("go-result-btn");
    const emptyState = document.getElementById("question-empty");
    const toast = document.getElementById("question-toast");

    const draft = readDraft();
    if (!draft.topic) {
      emptyState.classList.remove("hidden");
      return;
    }
    if (draft.topic !== "travel") {
      emptyState.classList.remove("hidden");
      emptyState.querySelector("p").textContent = "현재는 여행 주제 분기형 질문만 지원합니다.";
      return;
    }
    emptyState.classList.add("hidden");
    draft.answers = draft.answers && typeof draft.answers === "object" ? draft.answers : {};
    draft.sequence = Array.isArray(draft.sequence) ? draft.sequence : [];
    let cursor = 0;

    function getOptions(question, answers) {
      if (question.type === "single_dynamic") {
        const pivot = answers[question.dynamicBy];
        return (question.dynamicOptions && question.dynamicOptions[pivot]) || [];
      }
      return question.options || [];
    }

    function makeSequence(set, answers) {
      const ids = ["q1_goal", "q2_tripType", "q3_duration", "q4_budget", "q5_departure", "q6_companion", "q7_goalBranch", "q8_constraints", "q9_blocker", "q10_commitment"];
      return ids.map((id) => set.questions.find((item) => item.id === id)).filter(Boolean);
    }

    async function loadQuestionSet() {
      return api("/question-sets/travel");
    }

    function isAnswered(question, value) {
      if (question.type === "multi") return Array.isArray(value) && value.length > 0;
      return Boolean(value);
    }

    function renderQuestion(question) {
      const options = getOptions(question, draft.answers);
      const current = draft.answers[question.id];
      optionsBox.innerHTML = "";
      if (!options.length) {
        optionsBox.innerHTML = "<p class='warn'>질문 옵션이 없습니다.</p>";
        return;
      }

      options.forEach(function (option) {
        const btn = document.createElement("button");
        btn.className = "btn";
        btn.type = "button";
        btn.textContent = option.label;
        const selected =
          question.type === "multi"
            ? Array.isArray(current) && current.includes(option.id)
            : current === option.id;
        if (selected) btn.classList.add("primary");
        btn.addEventListener("click", function () {
          if (question.type === "multi") {
            const nextValue = Array.isArray(draft.answers[question.id]) ? [...draft.answers[question.id]] : [];
            const idx = nextValue.indexOf(option.id);
            if (idx >= 0) nextValue.splice(idx, 1);
            else nextValue.push(option.id);
            const maxSelect = question.maxSelect || 99;
            draft.answers[question.id] = nextValue.slice(0, maxSelect);
          } else {
            draft.answers[question.id] = option.id;
          }
          writeDraft(draft);
          render();
        });
        optionsBox.appendChild(btn);
      });
    }

    function render() {
      const question = draft.sequence[cursor];
      progress.textContent = `${cursor + 1}/${draft.sequence.length}`;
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
        toast.classList.remove("hidden");
        toast.className = "warn";
        toast.textContent = "현재 질문에 응답해 주세요.";
        return;
      }
      cursor += 1;
      render();
    });
    saveBtn.addEventListener("click", async function () {
      toast.classList.remove("hidden");
      try {
        await api("/plans", {
          method: "POST",
          body: JSON.stringify({
            topic: draft.topic,
            title: `travel 분기형 계획`,
            guestDraftId: "gd_local",
            answers: draft.answers,
          }),
        });
        toast.textContent = "저장 완료";
        toast.className = "ok";
      } catch (error) {
        toast.textContent = error.message;
        toast.className = "err";
      }
    });
    resultBtn.addEventListener("click", function () {
      location.href = "/result.html";
    });
    loadQuestionSet()
      .then(function (set) {
        draft.sequence = makeSequence(set, draft.answers);
        writeDraft(draft);
        render();
      })
      .catch(function (error) {
        toast.classList.remove("hidden");
        toast.className = "err";
        toast.textContent = `질문셋 로드 실패: ${error.message}`;
      });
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
    const loadBtn = document.getElementById("load-latest-btn");
    const shareBtn = document.getElementById("make-share-btn");
    const shareState = document.getElementById("share-state");

    async function loadLatest() {
      statusText.textContent = "로딩 중...";
      try {
        const list = await api("/plans?limit=1");
        if (!list.items.length) {
          statusText.textContent = "빈 데이터: 먼저 질문을 저장해 주세요.";
          return;
        }
        const detail = await api(`/plans/${list.items[0].planId}`);
        title.textContent = `${detail.title} ${detail.isLegacyVersion ? "(v1 플랜)" : ""}`;
        summary.textContent = detail.result.summary || detail.result.goal || "-";
        why.innerHTML = (detail.result.whyThisPlan || [])
          .map(function (item) {
            return `<li>${item}</li>`;
          })
          .join("");
        goal.textContent = detail.result.goal || detail.result.summary || "-";
        day7.textContent = (detail.result.plan7d || []).join(", ");
        day30.textContent = (detail.result.plan30d || []).join(", ");
        const split = detail.result.budgetSplit || {};
        budget.textContent = `교통 ${split.transport || 0}% / 숙소 ${split.lodging || 0}% / 식비 ${split.food || 0}% / 체험 ${split.activity || 0}%`;
        checklist.innerHTML = (detail.result.checklist || [])
          .map(function (item) {
            return `<label><input type="checkbox" ${item.done ? "checked" : ""} /> ${item.label}</label>`;
          })
          .join("<br/>");
        firstAction.textContent = detail.result.firstActionToday || "-";
        statusText.textContent = "완료";
        shareBtn.dataset.planId = detail.planId;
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
    loadBtn.addEventListener("click", loadLatest);
    loadLatest();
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
    let cursor = 0;
    let nextCursor = null;

    async function load() {
      status.textContent = "로딩 중...";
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
    const version = document.getElementById("share-version");

    async function load() {
      const params = new URLSearchParams(location.search);
      const shareId = params.get("shareId");
      if (!shareId) {
        status.textContent = "빈 데이터: shareId가 없습니다.";
        return;
      }

      status.textContent = "로딩 중...";
      try {
        const data = await api(`/share/${shareId}`, { headers: {} });
        goal.textContent = data.result.goal;
        version.textContent = data.isLegacyVersion ? "v1 플랜" : "최신";
        status.textContent = "완료";
      } catch (error) {
        status.textContent = `오류: ${error.message}`;
      }
    }

    load();
  }

  setupTheme();
  setupAuth();
  setupMainPage();
  setupQuestionPage();
  setupResultPage();
  setupPlansPage();
  setupSharePage();
})();
