const $ = (selector) => document.querySelector(selector);
const state = { query: "", family: "全部", items: [] };

const esc = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));

function safePath(item) {
  const path = String(item.path || "");
  if (!path || path.includes("..") || path.startsWith("/") || path.includes("\\")) return "";
  return `./${path.replace(/\/?$/, "/")}`;
}

function matches(item, query) {
  if (!query) return true;
  const haystack = [item.title, item.family, item.status, item.summary, ...(item.tags || [])]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

function renderFamilies() {
  const families = ["全部", ...new Set(state.items.map((item) => item.family).filter(Boolean))];
  $("#families").innerHTML = families
    .map((family) => `<button type="button" class="${state.family === family ? "active" : ""}" data-family="${esc(family)}">${esc(family)}</button>`)
    .join("");
  $("#families").querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      state.family = button.dataset.family;
      render();
    });
  });
}

function render() {
  const query = state.query.trim().toLowerCase();
  const items = state.items.filter((item) => {
    const familyOk = state.family === "全部" || item.family === state.family;
    return familyOk && matches(item, query) && safePath(item);
  });
  $("#result-count").textContent = String(items.length);
  $("#list-title").innerHTML = `${state.family === "全部" ? "全部模型" : esc(state.family)} <small id="result-count">${items.length}</small>`;
  $("#model-total").textContent = `${state.items.length} 个模型`;

  renderFamilies();
  if (!items.length) {
    $("#models").innerHTML = state.items.length
      ? `<div class="empty"><strong>没有匹配的模型</strong><p>换一个系列或关键词试试。</p></div>`
      : `<div class="empty"><strong>还没有手写模型</strong><p>在 models.json 里登记模型，并把代码放到 models/ 对应目录。</p></div>`;
    return;
  }
  $("#models").innerHTML = items
    .map((item, index) => {
      const href = safePath(item);
      const tags = (item.tags || []).map((tag) => `<span class="tag">${esc(tag)}</span>`).join("");
      return `<article class="model-card">
        <div class="q-icon">${String(index + 1).padStart(2, "0")}</div>
        <div class="q-content">
          <h3>${esc(item.title || item.id)}</h3>
          <p class="meta">${esc(item.family || "未分组")} · ${esc(item.status || "待手写")}</p>
          ${item.summary ? `<p class="summary">${esc(item.summary)}</p>` : ""}
          <div class="tags"><span class="tag model">${esc(item.status || "待手写")}</span>${tags}</div>
        </div>
        <div class="card-actions">
          <a href="${esc(href)}">打开目录</a>
          <time class="q-date">${esc(item.updated_at || "")}</time>
        </div>
      </article>`;
    })
    .join("");
}

$("#search").addEventListener("input", (event) => {
  state.query = event.target.value;
  render();
});

fetch("./models.json", { cache: "no-store" })
  .then((response) => {
    if (!response.ok) throw new Error("data");
    return response.json();
  })
  .then((data) => {
    state.items = Array.isArray(data.models) ? data.models : [];
    if (data.updated_at) $("#updated").textContent = `更新于 ${data.updated_at}`;
    render();
  })
  .catch(() => {
    $("#models").innerHTML = `<div class="empty"><strong>暂时无法读取模型目录</strong><p>请稍后刷新页面。</p></div>`;
  });
