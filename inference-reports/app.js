const $ = (selector) => document.querySelector(selector);
const state = { query: "", items: [], activeId: "" };

const esc = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));

function pdfPath(item) {
  const file = String(item.file || "");
  if (!file.toLowerCase().endsWith(".pdf") || file.includes("..") || file.startsWith("/")) return "";
  return `./files/${file}`;
}

function matches(item, query) {
  if (!query) return true;
  const haystack = [item.title, item.model, item.date, item.summary, ...(item.tags || [])]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

function closeViewer() {
  state.activeId = "";
  $("#viewer").hidden = true;
  $("#viewer-frame").removeAttribute("src");
  $(".report-layout").classList.remove("has-viewer");
  render();
}

function openViewer(item) {
  const href = pdfPath(item);
  if (!href) return;
  state.activeId = item.id;
  $("#viewer").hidden = false;
  $("#viewer-title").textContent = item.title || item.file;
  $("#viewer-frame").src = href;
  $("#viewer-open").href = href;
  $("#viewer-download").href = href;
  $("#viewer-download").setAttribute("download", item.file);
  $(".report-layout").classList.add("has-viewer");
  render();
}

function render() {
  const query = state.query.trim().toLowerCase();
  const items = state.items.filter((item) => matches(item, query) && pdfPath(item));
  $("#result-count").textContent = String(items.length);
  $("#report-total").textContent = `${state.items.length} 份报告`;
  if (!items.length) {
    $("#reports").innerHTML = state.items.length
      ? `<div class="empty"><strong>没有匹配的报告</strong><p>换一个模型名或关键词试试。</p></div>`
      : `<div class="empty"><strong>还没有 PDF 报告</strong><p>把 PDF 放到 inference-reports/files/，并在 reports.json 里登记标题、模型和日期。</p></div>`;
    return;
  }
  $("#reports").innerHTML = items
    .map((item, index) => {
      const href = pdfPath(item);
      const tags = (item.tags || []).map((tag) => `<span class="tag">${esc(tag)}</span>`).join("");
      return `<article class="report-card ${state.activeId === item.id ? "active" : ""}">
        <div class="q-icon">${String(index + 1).padStart(2, "0")}</div>
        <div class="q-content">
          <h3>${esc(item.title || item.file)}</h3>
          <p class="meta">${esc(item.model || "未标注模型")} · ${esc(item.date || "")}</p>
          ${item.summary ? `<p class="summary">${esc(item.summary)}</p>` : ""}
          <div class="tags"><span class="tag model">PDF</span>${tags}</div>
        </div>
        <div class="card-actions">
          <button type="button" data-open="${esc(item.id)}">预览</button>
          <a href="${esc(href)}" download="${esc(item.file)}">下载</a>
          <time class="q-date">${esc(item.date || "")}</time>
        </div>
      </article>`;
    })
    .join("");
  $("#reports").querySelectorAll("[data-open]").forEach((button) => {
    button.addEventListener("click", () => {
      const item = state.items.find((entry) => entry.id === button.dataset.open);
      if (item) openViewer(item);
    });
  });
}

$("#search").addEventListener("input", (event) => {
  state.query = event.target.value;
  render();
});
$("#viewer-close").addEventListener("click", closeViewer);

fetch("./reports.json", { cache: "no-store" })
  .then((response) => {
    if (!response.ok) throw new Error("data");
    return response.json();
  })
  .then((data) => {
    state.items = Array.isArray(data.reports) ? data.reports : [];
    if (data.updated_at) $("#updated").textContent = `更新于 ${data.updated_at}`;
    render();
  })
  .catch(() => {
    $("#reports").innerHTML = `<div class="empty"><strong>暂时无法读取报告目录</strong><p>请稍后刷新页面。</p></div>`;
  });
