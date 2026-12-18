window.Velox = window.Velox || {};

(() => {
    function renderLeft(els, state, onChange) {
        els.libraryList.innerHTML = "";
        state.libraries.forEach((lib) => {
            const row = document.createElement("div");
            row.className = `nav-row${lib === state.activeLibrary ? " is-active" : ""}`;
            row.textContent = lib;
            row.addEventListener("click", () => { state.activeLibrary = lib; onChange(); });
            els.libraryList.appendChild(row);
        });

        els.playlistList.innerHTML = "";
        state.playlists.forEach((pl) => {
            const row = document.createElement("div");
            row.className = `nav-row${pl.id === state.activePlaylistId ? " is-active" : ""}`;
            row.innerHTML = `<span>${pl.name}</span><span class="nav-sub">${pl.count}</span>`;
            row.addEventListener("click", () => { state.activePlaylistId = pl.id; onChange(); });
            els.playlistList.appendChild(row);
        });

        els.itemsList.innerHTML = "";
        const groups = [...new Set(state.items.map((i) => i.group))];
        groups.forEach((group) => {
            const hdr = document.createElement("div");
            hdr.className = "group-hdr";
            hdr.textContent = group;
            els.itemsList.appendChild(hdr);

            state.items.filter((i) => i.group === group).forEach((item) => {
                const row = document.createElement("div");
                row.className = `nav-row${item.id === state.activeItemId ? " is-active" : ""}`;
                row.innerHTML = `<span>${item.title}</span><span class="nav-sub">${item.sub}</span>`;
                row.addEventListener("click", () => { state.activeItemId = item.id; state.activeSlideIndex = 0; onChange(); });
                els.itemsList.appendChild(row);
            });
        });
    }

    function renderRight(els, state, item, currentText, formatTime, onToggleInspector) {
        const activeClears = Object.entries(state.cleared).filter(([, v]) => v).map(([k]) => k);

        els.clearButtons.forEach((btn) => btn.classList.toggle("is-active", Boolean(state.cleared[btn.dataset.clear])));
        els.previewSlideText.textContent = state.blackout || state.cleared.slide ? "" : currentText;
        els.previewLabel.textContent = `${state.stageName || state.screen} · ${activeClears.length ? `Cleared: ${activeClears.join(", ")}` : (state.transport.playing ? "LIVE" : "READY")}`;

        els.modeButtons.forEach((btn) => btn.classList.toggle("is-active", btn.dataset.mode === state.transport.mode));
        const pct = (state.transport.currentTime / state.transport.duration) * 100;
        els.scrubberFill.style.width = `${Math.min(100, Math.max(0, pct))}%`;
        els.transportTitle.textContent = `${(item?.title || "Media").split(" - ")[0]} (${formatTime(state.transport.currentTime)} / ${formatTime(state.transport.duration)})`;

        els.transportButtons.forEach((btn) => {
            if (btn.dataset.action === "play") btn.textContent = state.transport.playing ? "❚❚" : "▶";
            if (btn.dataset.action === "loop") btn.classList.toggle("is-active", state.transport.loop);
        });

        const tabNames = ["AUDIO", "MACROS", "TIMERS", "MESSAGES", "PROPS", "STAGE"];
        els.inspectorTitle.textContent = tabNames[state.activeTab] || "STAGE";
        els.inspectorTabs.forEach((btn, idx) => {
            const active = idx === state.activeTab;
            btn.classList.toggle("is-active", active);
            btn.setAttribute("aria-selected", String(active));
        });

        els.stageList.innerHTML = "";
        state.inspectorItems.forEach((entry) => {
            const row = document.createElement("div");
            row.className = `stage-item${entry.active ? "" : " is-muted"}`;
            row.innerHTML = `<div class="stage-info"><div class="stage-title">${entry.title}</div><div class="stage-sub">${entry.subtitle}</div></div><div class="stage-thumb"></div>`;
            row.addEventListener("click", () => { entry.active = !entry.active; onToggleInspector(); });
            els.stageList.appendChild(row);
        });
    }

    function initLeftResizer(workspace, resizer) {
        if (!workspace || !resizer) return;
        const MIN_WIDTH = 150, MAX_WIDTH = 420, COLLAPSE_THRESHOLD = 55, KEY = "velox_left_sidebar_width";
        let lastExpanded = Number(localStorage.getItem(KEY)) || 215;
        let dragging = false;

        const setWidth = (px, persist = true) => {
            const clamped = Math.max(0, Math.min(MAX_WIDTH, Math.round(px)));
            workspace.style.setProperty("--left-width", `${clamped}px`);
            if (clamped >= MIN_WIDTH && persist) { lastExpanded = clamped; localStorage.setItem(KEY, String(clamped)); }
        };

        setWidth(lastExpanded, false);

        resizer.addEventListener("pointerdown", (e) => {
            e.preventDefault(); dragging = true; resizer.classList.add("is-dragging"); document.body.classList.add("is-resizing");
            resizer.setPointerCapture(e.pointerId);
        });
        resizer.addEventListener("pointermove", (e) => {
            if (!dragging) return;
            let next = e.clientX - workspace.getBoundingClientRect().left;
            if (next < COLLAPSE_THRESHOLD) next = 0; else if (next < MIN_WIDTH) next = MIN_WIDTH;
            setWidth(next, next >= MIN_WIDTH);
        });
        const stop = (e) => {
            if (!dragging) return;
            dragging = false; resizer.classList.remove("is-dragging"); document.body.classList.remove("is-resizing");
            if (e && resizer.hasPointerCapture(e.pointerId)) resizer.releasePointerCapture(e.pointerId);
        };
        resizer.addEventListener("pointerup", stop);
        resizer.addEventListener("pointercancel", stop);
        resizer.addEventListener("dblclick", () => {
            const cur = parseFloat(getComputedStyle(workspace).getPropertyValue("--left-width")) || 0;
            if (cur > 0) { lastExpanded = Math.max(MIN_WIDTH, cur); localStorage.setItem(KEY, String(lastExpanded)); setWidth(0, false); }
            else setWidth(lastExpanded || 215, true);
        });
    }

    window.Velox.sidebar = { renderLeft, renderRight, initLeftResizer };
})();
