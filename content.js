(async () => {
  /* ========= REGEX SAFE ========= */
  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  /* ========= STYLES ========= */
  const style = document.createElement("style");
  style.textContent = `
    #csv-panel {
      position: fixed;
      right: 20px;
      bottom: 20px;
      width: 460px;
      max-height: 320px;
      background: transparent;
      overflow-y: auto;
      z-index: 999999;
      display: none;
      pointer-events: auto;
      font-family: system-ui, monospace;
    }

    #csv-panel::-webkit-scrollbar {
      width: 0;
      height: 0;
    }

    #csv-search {
      width: 100%;
      border: none;
      border-bottom: 1px solid rgba(0,0,0,0.25);
      background: transparent;
      opacity: 0.05;
      font-size: 13px;
      margin-bottom: 8px;
      outline: none;
    }

    .csv-row {
      white-space: pre-wrap;
      font-size: 13px;
      line-height: 1.5;
      opacity: 0.08;
      text-shadow: 0 1px 2px rgba(0,0,0,0.25);
      padding: 4px 0;
      border-bottom: 1px dashed rgba(0,0,0,0.15);
    }

    .csv-row.match {
      background: rgba(117, 143, 127, 0.27);
      opacity: 0.13;
      border-radius: 4px;
      padding: 4px 6px;
    }

    .csv-row.active {
      background: rgba(211, 208, 203, 0.45);
      opacity: 0.18;
    }
  `;
  document.head.appendChild(style);

  /* ========= PANEL ========= */
  const panel = document.createElement("div");
  panel.id = "csv-panel";
  panel.innerHTML = `
    <input id="csv-search" placeholder="Search…" />
    <div id="csv-content"></div>
  `;
  document.body.appendChild(panel);

  const searchInput = panel.querySelector("#csv-search");
  const contentEl = panel.querySelector("#csv-content");

  let rows = [];
  let matches = [];
  let index = 0;
  let loaded = false;
  let visible = false;

  /* ========= LOAD CSV ========= */
  async function loadCSV() {
    const url = chrome.runtime.getURL("data/notes.csv");
    const res = await fetch(url);
    const text = await res.text();

    rows = text
      .replace(/\r/g, "")
      .split("\n")
      .map(r => r.trim())
      .filter(Boolean)
      .map(r => r.replace(/[,;]/g, "  "));

    renderRows(rows);
  }

  function renderRows(data) {
    contentEl.innerHTML = "";
    data.forEach(row => {
      const div = document.createElement("div");
      div.className = "csv-row";
      div.textContent = row;
      contentEl.appendChild(div);
    });
  }

  /* ========= SEARCH ========= */
  function applySearch(term) {
    matches = [];
    index = 0;

    const safe = escapeRegExp(term);
    const regex = term ? new RegExp(safe, "i") : null;

    [...contentEl.children].forEach(rowEl => {
      rowEl.classList.remove("match", "active");

      if (regex && regex.test(rowEl.textContent)) {
        rowEl.classList.add("match");
        matches.push(rowEl);
      }
    });

    activate();
  }

  function activate() {
    matches.forEach(m => m.classList.remove("active"));
    if (!matches.length) return;

    matches[index].classList.add("active");
    matches[index].scrollIntoView({ block: "center" });
  }

  searchInput.addEventListener("input", e => {
    applySearch(e.target.value.trim());
  });

  searchInput.addEventListener("keydown", e => {
    if (e.key === "Enter" && matches.length) {
      index = (index + 1) % matches.length;
      activate();
    }
  });

  /* ========= CONTROLS ========= */
  document.addEventListener("mousedown", async (e) => {
    // Middle mouse toggles panel
    if (e.button === 1) {
      e.preventDefault();

      if (!loaded) {
        await loadCSV();
        loaded = true;
      }

      visible = !visible;
      panel.style.display = visible ? "block" : "none";

      if (visible) searchInput.focus();
    }
  });
})();
