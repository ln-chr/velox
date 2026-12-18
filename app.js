(() => {
    const V = (window.Velox = window.Velox || {});
    const { state, saveState, formatTime, getActiveItem, getStageTexts, stage, sidebar, canvas, editor } = V;
    if (!state || !canvas) return;

    const q = (sel) => document.querySelector(sel);
    const qa = (sel) => [...document.querySelectorAll(sel)];

    const els = {
        appShell: q(".app-shell"),
        topbarTitle: q("#topbarTitle"),
        liveIndicator: q("#liveIndicator"),
        liveMasterBtn: q("#liveMasterBtn"),
        outputPills: qa("[data-output]"),
        editTopBtn: q('[data-top-action="edit"]'),
        reflowBtn: q('[data-top-action="reflow"]'),
        libraryList: q("#libraryList"),
        playlistList: q("#playlistList"),
        itemsList: q("#itemsList"),
        addLibraryBtn: q("#addLibraryBtn"),
        addPlaylistBtn: q("#addPlaylistBtn"),
        addItemBtn: q("#addItemBtn"),
        activeItemTitle: q("#activeItemTitle"),
        slideGrid: q("#slideGrid"),
        addSlideBtn: q("#addSlideBtn"),
        toggleStageDrawerBtn: q("#toggleStageDrawerBtn"),
        stageDrawer: q("#stageDrawer"),
        stageDrawerLabel: q("#stageDrawerLabel"),
        stageDrawerScreen: q("#stageDrawerScreen"),
        stageLayoutSelect: q("#stageLayoutSelect"),
        editStageBtn: q("#editStageBtn"),
        stageEditPanel: q("#stageEditPanel"),
        stageNameInput: q("#stageNameInput"),
        stageCurrentInput: q("#stageCurrentInput"),
        stageNextInput: q("#stageNextInput"),
        stageCurrentText: q("#stageCurrentText"),
        stageNextText: q("#stageNextText"),
        blackoutBtn: q("#blackoutBtn"),
        previewSlideText: q("#previewSlideText"),
        previewLabel: q("#previewLabel"),
        clearButtons: qa(".clear-btn"),
        screenSelect: q("#screenSelect"),
        modeButtons: qa(".mode-btn"),
        transportTitle: q(".transport-title"),
        scrubber: q(".transport-scrubber"),
        scrubberFill: q(".transport-scrubber-fill"),
        transportButtons: qa(".transport-controls button"),
        inspectorTabsBar: q(".inspector-tabs"),
        inspectorTitle: q("#inspectorTitle"),
        stageList: q(".stage-list"),
        addBtn: q(".inspector-panel .add-btn") || q(".add-btn"),
        messageInput: q(".stage-message-input"),
        workspace: q(".workspace"),
        resizerLeft: q(".resizer-left"),
        ctxMenu: q("#ctxMenu"),
        editorView: q("#editorView"),
        edItemTitle: q("#edItemTitle"),
        edThumbs: q("#edThumbs"),
        edAddSlideBtn: q("#edAddSlideBtn"),
        edSlideStage: q("#edSlideStage"),
        edMediaLayer: q("#edMediaLayer"),
        edMediaImg: q("#edMediaImg"),
        edMediaVideo: q("#edMediaVideo"),
        edTextBox: q("#edTextBox"),
        edCanvasText: q("#edCanvasText"),
        edCoordsText: q("#edCoordsText"),
        edBgColor: q("#edBgColor"),
        edRemoveBgBtn: q("#edRemoveBgBtn"),
        edAddMediaBtn: q("#edAddMediaBtn"),
        edPaneAddMediaBtn: q("#edPaneAddMediaBtn"),
        edClearMediaBtn: q("#edClearMediaBtn"),
        edMediaFileInput: q("#edMediaFileInput"),
        edNotesBar: q("#edNotesBar"),
        edNotesInput: q("#edNotesInput"),
        edFontFamily: q("#edFontFamily"),
        edFontSize: q("#edFontSize"),
        edTextColor: q("#edTextColor"),
        edBoldBtn: q("#edBoldBtn"),
        edItalicBtn: q("#edItalicBtn"),
        edPosX: q("#edPosX"),
        edPosY: q("#edPosY"),
        edWidth: q("#edWidth"),
        edHeight: q("#edHeight"),
        edOpacity: q("#edOpacity"),
        edOpacityVal: q("#edOpacityVal"),
        edLowBtn: q("#edLowBtn"),
        edHighBtn: q("#edHighBtn"),
        edGroupSelect: q("#edGroupSelect"),
        edToggleNotesBtn: q("#edToggleNotesBtn"),
        edExitShowBtn: q("#edExitShowBtn"),
    };

    const INSPECTOR_TABS = [
        { key: "audio",    label: "AUDIO / MUSIC" },
        { key: "macros",   label: "MACROS" },
        { key: "timers",   label: "TIMERS" },
        { key: "messages", label: "MESSAGES" },
        { key: "props",    label: "PROPS" },
        { key: "stage",    label: "STAGE" },
    ];

    const CLEAR_KEYS = ["audio", "messages", "props", "announcements", "slide", "media", "video"];

    const DEFAULT_AUDIO_TRACKS = [
        { id: "trk-1", name: "Ambient Pad", url: "", duration: 180, playing: false },
        { id: "trk-2", name: "Walk-In Bed", url: "", duration: 240, playing: false },
    ];

    const getInspectorTabButtons = () =>
        els.inspectorTabsBar ? qa(".inspector-tabs .tab-btn, .inspector-tabs .inspector-tab, .inspector-tabs [role='tab'], .inspector-tabs button") : [];

    // State defaults (respects empty arrays & deleted tombstones from state.js)
    state.outputs = Object.assign({ monitor: true, mainStage: true, secondMonitor: false }, state.outputs || {});
    state.cleared = state.cleared || {};
    state.transport = Object.assign(
        { playing: false, currentTime: 0, duration: 180, loop: false, mode: "Media" },
        state.transport || {}
    );
    state.activeTab = Number.isInteger(state.activeTab) ? state.activeTab : 0;
    state.deletedAudioIds = Array.isArray(state.deletedAudioIds) ? state.deletedAudioIds : [];
    const deletedAudioSet = new Set(state.deletedAudioIds);

    state.audioTracks = Array.isArray(state.audioTracks)
        ? state.audioTracks.filter((t) => t && !deletedAudioSet.has(t.id))
        : DEFAULT_AUDIO_TRACKS.filter((t) => !deletedAudioSet.has(t.id));

    state.activeAudioId =
        state.activeAudioId && !deletedAudioSet.has(state.activeAudioId)
            ? state.activeAudioId
            : state.audioTracks[0]?.id || null;

    state.timers = Array.isArray(state.timers) ? state.timers : [
        { id: "tmr-1", name: "Service Countdown", remaining: 300, duration: 300, running: false },
    ];
    state.macros = Array.isArray(state.macros) ? state.macros : [
        { id: "mac-1", name: "Music", desc: "Macro · Stage + Lower 3rd", active: true },
        { id: "mac-2", name: "Clear All", desc: "Macro · Reset Layers", active: false },
        { id: "mac-3", name: "Blackout Toggle", desc: "Macro · Screen Blackout", active: false },
    ];
    state.messages = Array.isArray(state.messages) ? state.messages : [
        { id: "msg-1", name: "Welcome", text: "Welcome — Worship starts shortly" },
        { id: "msg-2", name: "Parking", text: "Overflow parking available" },
    ];
    state.props = Array.isArray(state.props) ? state.props : [
        { id: "prp-1", name: "Logo Bug", subtitle: "Top Right Overlay", active: false },
        { id: "prp-2", name: "Lower Third Bar", subtitle: "Speaker Strip", active: false },
    ];

    const audioEl = new Audio();
    audioEl.preload = "metadata";
    audioEl.loop = Boolean(state.transport.loop);

    const audioFileInput = Object.assign(document.createElement("input"), {
        type: "file",
        accept: "audio/*",
        hidden: true,
    });
    document.body.appendChild(audioFileInput);

    let transportTimerId = null;
    let countdownId = null;

    function safeRun(label, fn) {
        try { fn(); } catch (err) { console.error(`[Velox:${label}]`, err); }
    }

    function persistNow() {
        safeRun("saveState", () => saveState?.());
    }

    function fmtClock(sec) {
        if (typeof formatTime === "function") return formatTime(sec);
        const s = Math.max(0, Math.floor(Number(sec) || 0));
        return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    }

    function stageTexts(item = getActiveItem?.()) {
        return getStageTexts ? getStageTexts(state, item) : { current: "", next: "" };
    }

    function stopTransportTimer() {
        clearInterval(transportTimerId);
        transportTimerId = null;
    }

    function syncTransportTimer() {
        stopTransportTimer();
        const activeTrk = state.audioTracks.find((t) => t.id === state.activeAudioId);
        const hasAudioSource = Boolean(activeTrk?.url && audioEl.src);
        if (state.transport.playing && !hasAudioSource) {
            transportTimerId = setInterval(() => {
                state.transport.currentTime = Math.min(state.transport.duration, state.transport.currentTime + 1);
                syncScrubberUI();
                if (state.transport.currentTime >= state.transport.duration) {
                    if (state.transport.loop) state.transport.currentTime = 0;
                    else { state.transport.playing = false; stopTransportTimer(); render(); }
                }
            }, 1000);
        }
    }

    function stopAllAudio() {
        audioEl.pause();
        state.audioTracks.forEach((t) => { t.playing = false; });
        state.transport.playing = false;
        stopTransportTimer();
    }

    function deleteAudioTrack(trackId) {
        const idx = state.audioTracks.findIndex((t) => t.id === trackId);
        if (idx === -1) return;
        const target = state.audioTracks[idx];
        if (target.url?.startsWith("blob:")) URL.revokeObjectURL(target.url);
        if (target.playing || state.activeAudioId === trackId) stopAllAudio();
        state.audioTracks.splice(idx, 1);
        if (!state.deletedAudioIds.includes(trackId)) state.deletedAudioIds.push(trackId);
        if (state.activeAudioId === trackId) state.activeAudioId = state.audioTracks[0]?.id || null;
        persistNow();
        render();
    }

    function deleteListItem(listKey, id) {
        const list = state[listKey];
        if (!Array.isArray(list)) return;
        const idx = list.findIndex((item) => item.id === id);
        if (idx === -1) return;
        list.splice(idx, 1);
        persistNow();
        render();
    }

    function activeSlide() {
        const item = getActiveItem?.();
        const slide = item?.slides?.[state.activeSlideIndex] || item?.slides?.[0] || null;
        if (!slide) return null;
        slide.style = Object.assign({
            x: 10, y: 14, w: 80, h: 68, baseW: 80,
            visible: true, boxSelected: true, opacity: 100, transparentBg: false,
            mediaUrl: "", mediaType: "",
        }, slide.style || {});
        slide.style.mediaBox = Object.assign({
            x: 0, y: 0, w: 100, h: 100, visible: true, selected: false,
        }, slide.style.mediaBox || {});
        return slide;
    }

    function syncScrubberUI() {
        const dur = Math.max(1, Number(state.transport.duration) || 180);
        const pct = Math.max(0, Math.min(100, (state.transport.currentTime / dur) * 100));
        if (els.scrubberFill) els.scrubberFill.style.width = `${pct}%`;
    }

    function syncClearButtons() {
        els.clearButtons.forEach((btn) => {
            const key = btn.dataset.clear;
            if (!key) return;
            const active = Boolean(state.cleared[key]);
            btn.classList.toggle("is-cleared", active);
            btn.classList.toggle("is-active", active);
            btn.setAttribute("aria-pressed", String(active));
        });
    }

    function syncEditMode() {
        const editing = Boolean(state.editMode);
        els.appShell?.classList.toggle("is-editing", editing);
        els.editTopBtn?.classList.toggle("is-active", editing);
        if (els.editorView) els.editorView.hidden = !editing;
    }

    function applyClearSideEffects(key, active) {
        if (!active) return;
        if (key === "messages") {
            state.stageMessage = "";
            if (els.messageInput) els.messageInput.value = "";
        }
        if (key === "audio") stopAllAudio();
    }

    function goToTabArea(key) {
        if (state.editMode) state.editMode = false;
        if (key === "audio") {
            q(".transport-bar")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            const trk = state.audioTracks.find((t) => t.id === state.activeAudioId) || state.audioTracks[0];
            if (trk && !trk.url) audioFileInput.click();
            return;
        }
        if (key === "messages") {
            q(".stage-message-box")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            els.messageInput?.focus({ preventScroll: true });
            return;
        }
        if (key === "stage") {
            state.stageDrawerCollapsed = false;
            els.stageDrawer?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            return;
        }
        q(".inspector-panel")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function makeRow(tag, className, title, sub, onClick, onDelete) {
        const el = document.createElement(tag);
        if (tag === "button") el.type = "button";
        el.className = className;
        el.innerHTML = `<span class="stage-row-title">${title}</span><span class="stage-row-sub">${sub}</span>`;
        if (onClick) el.addEventListener("click", onClick);
        if (onDelete) {
            const delBtn = Object.assign(document.createElement("button"), {
                type: "button",
                className: "stage-del-btn",
                title: `Delete ${title}`,
                textContent: "✕",
            });
            delBtn.setAttribute("aria-label", `Delete ${title}`);
            delBtn.addEventListener("click", (e) => { e.stopPropagation(); onDelete(); });
            el.appendChild(delBtn);
        }
        return el;
    }

    function renderInspectorPanel() {
        const tabs = getInspectorTabButtons();
        const idx = Math.max(0, Math.min(INSPECTOR_TABS.length - 1, state.activeTab));
        const tab = INSPECTOR_TABS[idx];

        tabs.forEach((btn, i) => {
            const active = i === idx;
            btn.classList.toggle("is-active", active);
            btn.setAttribute("aria-selected", String(active));
        });
        if (els.inspectorTitle) els.inspectorTitle.textContent = tab.label;
        if (!els.stageList) return;
        els.stageList.innerHTML = "";

        if (tab.key === "audio") {
            els.stageList.appendChild(
                makeRow("button", "stage-row is-active", "+ Add Audio / Music File", "MP3 · WAV · OGG", () => audioFileInput.click())
            );
            state.audioTracks.forEach((trk) => {
                els.stageList.appendChild(
                    makeRow(
                        "button",
                        `stage-row${trk.playing ? " is-active" : ""}`,
                        trk.name,
                        `${trk.url ? fmtClock(trk.duration) : "No file"} · ${trk.playing ? "Playing" : "Play"}`,
                        () => {
                            if (!trk.url) { state.activeAudioId = trk.id; audioFileInput.click(); return; }
                            const wasPlaying = trk.playing;
                            stopAllAudio();
                            state.activeAudioId = trk.id;
                            if (!wasPlaying) {
                                if (audioEl.src !== trk.url) audioEl.src = trk.url;
                                audioEl.play().catch(() => {});
                                trk.playing = true;
                                state.transport.playing = true;
                                state.transport.duration = trk.duration || state.transport.duration;
                                state.cleared.audio = false;
                            }
                            render();
                        },
                        () => deleteAudioTrack(trk.id)
                    )
                );
            });
        } else if (tab.key === "timers") {
            state.timers.forEach((tmr) => {
                const row = makeRow(
                    "div",
                    `stage-row${tmr.running ? " is-active" : ""}`,
                    `${tmr.name} — ${fmtClock(tmr.remaining)}`,
                    tmr.running ? "Pause" : "Start",
                    () => { tmr.running = !tmr.running; render(); },
                    () => deleteListItem("timers", tmr.id)
                );
                const resetBtn = Object.assign(document.createElement("button"), { type: "button", className: "mini-btn", textContent: "Reset" });
                resetBtn.addEventListener("click", (e) => { e.stopPropagation(); tmr.running = false; tmr.remaining = tmr.duration; render(); });
                const delBtn = row.querySelector(".stage-del-btn");
                if (delBtn) row.insertBefore(resetBtn, delBtn);
                else row.appendChild(resetBtn);
                els.stageList.appendChild(row);
            });
        } else if (tab.key === "macros") {
            state.macros.forEach((mac) => {
                els.stageList.appendChild(
                    makeRow("button", `stage-row${mac.active ? " is-active" : ""}`, mac.name, mac.desc, () => {
                        if (mac.name === "Clear All") {
                            CLEAR_KEYS.forEach((k) => { state.cleared[k] = true; });
                            state.stageMessage = "";
                            if (els.messageInput) els.messageInput.value = "";
                            stopAllAudio();
                        } else if (mac.name === "Blackout Toggle") state.blackout = !state.blackout;
                        else if (mac.name === "Music") { state.cleared.audio = false; state.activeTab = 0; goToTabArea("audio"); }
                        mac.active = !mac.active;
                        render();
                    }, () => deleteListItem("macros", mac.id))
                );
            });
        } else if (tab.key === "messages") {
            state.messages.forEach((msg) => {
                const active = state.stageMessage === msg.text && Boolean(msg.text);
                els.stageList.appendChild(
                    makeRow("button", `stage-row${active ? " is-active" : ""}`, msg.name, msg.text, () => {
                        state.stageMessage = active ? "" : msg.text;
                        state.cleared.messages = false;
                        if (els.messageInput) { els.messageInput.value = state.stageMessage; els.messageInput.focus(); }
                        render();
                    }, () => deleteListItem("messages", msg.id))
                );
            });
        } else if (tab.key === "props") {
            state.props.forEach((prp) => {
                els.stageList.appendChild(
                    makeRow("button", `stage-row${prp.active ? " is-active" : ""}`, prp.name, prp.subtitle, () => {
                        prp.active = !prp.active;
                        state.cleared.props = false;
                        render();
                    }, () => deleteListItem("props", prp.id))
                );
            });
        } else if (tab.key === "stage") {
            [
                { title: `Layout: ${state.stageLayout === "single" ? "Current Only" : "Current + Next"}`, sub: "Toggle split", fn: () => { state.stageLayout = state.stageLayout === "single" ? "split" : "single"; } },
                { title: `Blackout: ${state.blackout ? "ON" : "OFF"}`, sub: "Toggle blackout", fn: () => { state.blackout = !state.blackout; } },
                { title: "Edit Stage Panel", sub: "Open overrides", fn: () => { state.stageDrawerCollapsed = false; state.stageEditOpen = !state.stageEditOpen; if (els.stageEditPanel) els.stageEditPanel.hidden = !state.stageEditOpen; } },
            ].forEach((c) => els.stageList.appendChild(makeRow("button", "stage-row", c.title, c.sub, () => { c.fn(); render(); })));
        }
    }

    function render() {
        const item = getActiveItem?.();
        const { current, next } = stageTexts(item);
        const slide = activeSlide();

        syncEditMode();
        syncClearButtons();
        syncScrubberUI();
        els.blackoutBtn?.classList.toggle("is-active", Boolean(state.blackout));

        safeRun("sidebar.renderLeft", () => sidebar?.renderLeft?.(els, state, render));
        safeRun("canvas.renderCanvas", () => canvas?.renderCanvas?.(els, state, item));
        safeRun("canvas.renderSlideEditor", () => canvas?.renderSlideEditor?.(els, state, item, render));
        safeRun("stage.renderStage", () => stage?.renderStage?.(els, state, item, current, next, slide));
        safeRun("sidebar.renderRight", () => sidebar?.renderRight?.(els, state, item, current, formatTime, render));
        safeRun("inspectorPanel", renderInspectorPanel);

        syncEditMode();
        syncClearButtons();
        if (slide) {
            safeRun("editor.syncStageGeometry", () => editor?.syncStageGeometry?.(els, state, slide));
        }
        persistNow();
    }
    V.render = render;

    // Inspector tabs & + button
    els.inspectorTabsBar?.addEventListener("click", (e) => {
        const tabs = getInspectorTabButtons();
        const btn = e.target.closest(".tab-btn, .inspector-tab, [role='tab'], button");
        if (!btn || !els.inspectorTabsBar.contains(btn)) return;
        const idx = tabs.indexOf(btn);
        if (idx < 0) return;
        e.preventDefault();
        state.activeTab = idx;
        render();
        goToTabArea(INSPECTOR_TABS[idx].key);
    });

    els.addBtn?.addEventListener("click", (e) => {
        e.preventDefault();
        const key = INSPECTOR_TABS[state.activeTab]?.key || "macros";
        if (key === "audio") { audioFileInput.click(); return; }
        if (key === "timers") {
            const mins = Number(prompt("Timer minutes:", "5") || 5);
            const sec = Math.max(10, (Number.isFinite(mins) ? mins : 5) * 60);
            state.timers.push({ id: `tmr-${Date.now()}`, name: `Timer ${state.timers.length + 1}`, remaining: sec, duration: sec, running: false });
        } else if (key === "macros") {
            state.macros.push({ id: `mac-${Date.now()}`, name: `Macro ${state.macros.length + 1}`, desc: "Custom Action", active: true });
        } else if (key === "messages") {
            const text = prompt("Stage message text:", "Attention");
            if (text) state.messages.push({ id: `msg-${Date.now()}`, name: `Msg ${state.messages.length + 1}`, text });
        } else if (key === "props") {
            state.props.push({ id: `prp-${Date.now()}`, name: `Prop ${state.props.length + 1}`, subtitle: "Overlay", active: true });
        }
        render();
    });

    // Audio & timer events
    audioFileInput.addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        const probe = new Audio(url);
        probe.addEventListener("loadedmetadata", () => {
            const dur = Number.isFinite(probe.duration) ? Math.round(probe.duration) : 180;
            const target = state.audioTracks.find((t) => t.id === state.activeAudioId);
            const name = file.name.replace(/\.[^.]+$/, "");
            let id = target?.id;
            if (target && !target.url) Object.assign(target, { name, url, duration: dur });
            else {
                id = `trk-${Date.now()}`;
                state.audioTracks.push({ id, name, url, duration: dur, playing: false });
                state.activeAudioId = id;
            }
            if (id) state.deletedAudioIds = state.deletedAudioIds.filter((x) => x !== id);
            state.transport.duration = dur;
            render();
        }, { once: true });
        e.target.value = "";
    });

    audioEl.addEventListener("loadedmetadata", () => {
        if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
            state.transport.duration = Math.round(audioEl.duration);
            syncScrubberUI();
        }
    });
    audioEl.addEventListener("timeupdate", () => {
        state.transport.currentTime = Math.floor(audioEl.currentTime || 0);
        syncScrubberUI();
    });
    audioEl.addEventListener("ended", () => { stopAllAudio(); render(); });

    els.scrubber?.addEventListener("click", (e) => {
        const rect = els.scrubber.getBoundingClientRect();
        if (!rect.width) return;
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const dur = audioEl.duration || state.transport.duration || 180;
        const nextTime = ratio * dur;
        if (audioEl.src) audioEl.currentTime = nextTime;
        state.transport.currentTime = Math.floor(nextTime);
        syncScrubberUI();
    });

    if (!countdownId) {
        countdownId = setInterval(() => {
            let changed = false;
            state.timers.forEach((t) => {
                if (!t.running) return;
                if (t.remaining > 0) { t.remaining -= 1; changed = true; }
                else { t.running = false; changed = true; }
            });
            if (changed) render();
        }, 1000);
    }

    // Clear strip & topbar
    els.clearButtons.forEach((btn) => btn.addEventListener("click", (e) => {
        e.preventDefault();
        const key = btn.dataset.clear;
        if (!key) return;
        const nextVal = !state.cleared[key];
        state.cleared[key] = nextVal;
        applyClearSideEffects(key, nextVal);
        render();
    }));

    els.liveMasterBtn?.addEventListener("click", () => {
        state.liveMaster = !state.liveMaster;
        if (state.liveMaster) state.blackout = false;
        render();
    });

    els.outputPills.forEach((pill) => pill.addEventListener("click", () => {
        const key = pill.dataset.output;
        state.outputs[key] = !state.outputs[key];
        const { current, next } = stageTexts();
        if (state.outputs[key] && (key === "mainStage" || key === "secondMonitor")) {
            stage?.openOutput?.(key, state, current, next);
        }
        render();
    }));

    qa("[data-top-action]").forEach((btn) => btn.addEventListener("click", (e) => {
        e.preventDefault();
        const act = btn.dataset.topAction;
        const { current, next } = stageTexts();
        if (act === "popout") {
            stage?.openOutput?.("mainStage", state, current, next);
            if (state.outputs.secondMonitor) stage?.openOutput?.("secondMonitor", state, current, next);
        }
        if (act === "show") { state.blackout = false; state.editMode = false; }
        if (act === "edit") { state.editMode = !state.editMode; if (state.editMode) state.blackout = false; }
        if (act === "reflow") state.reflowMode = !state.reflowMode;
        render();
    }));

    // Editor controls
    els.edCanvasText?.addEventListener("input", (e) => {
        const s = activeSlide();
        if (!s) return;
        s.text = e.target.value;
        const item = getActiveItem?.();
        const { current, next } = stageTexts(item);
        safeRun("stage.renderStage", () => stage?.renderStage?.(els, state, item, current, next, s));
        persistNow();
    });
    els.edFontFamily?.addEventListener("change", (e) => { const s = activeSlide(); if (s) { s.style.fontFamily = e.target.value; render(); } });
    els.edFontSize?.addEventListener("input", (e) => {
        const s = activeSlide();
        if (!s) return;
        s.style.fontSize = Math.max(10, Math.min(200, Number(e.target.value) || 44));
        s.style.baseW = s.style.w || 80;
        render();
    });
    els.edTextColor?.addEventListener("input", (e) => { const s = activeSlide(); if (s) { s.style.color = e.target.value; render(); } });
    els.edBgColor?.addEventListener("input", (e) => { const s = activeSlide(); if (s) { s.style.transparentBg = false; s.style.bgColor = e.target.value; render(); } });
    els.edRemoveBgBtn?.addEventListener("click", () => { const s = activeSlide(); if (s) { s.style.transparentBg = !s.style.transparentBg; render(); } });
    els.edNotesInput?.addEventListener("input", (e) => { const s = activeSlide(); if (s) { s.style.notes = e.target.value; persistNow(); } });
    els.edBoldBtn?.addEventListener("click", () => { const s = activeSlide(); if (s) { s.style.bold = !s.style.bold; render(); } });
    els.edItalicBtn?.addEventListener("click", () => { const s = activeSlide(); if (s) { s.style.italic = !s.style.italic; render(); } });
    els.edOpacity?.addEventListener("input", (e) => { const s = activeSlide(); if (s) { s.style.opacity = Number(e.target.value); render(); } });
    els.edLowBtn?.addEventListener("click", () => { const s = activeSlide(); if (s) { s.style.opacity = 35; render(); } });
    els.edHighBtn?.addEventListener("click", () => { const s = activeSlide(); if (s) { s.style.opacity = 100; render(); } });
    els.edExitShowBtn?.addEventListener("click", () => { state.editMode = false; render(); });
    els.edToggleNotesBtn?.addEventListener("click", () => { els.edNotesBar?.classList.toggle("is-hidden"); els.edToggleNotesBtn.classList.toggle("is-active"); });
    els.edGroupSelect?.addEventListener("change", (e) => {
        const s = activeSlide();
        if (!s) return;
        const [label, color, tag] = e.target.value.split("|");
        Object.assign(s, { label, color, tag });
        render();
    });

    ["edPosX", "edPosY", "edWidth", "edHeight"].forEach((key) => {
        els[key]?.addEventListener("input", (e) => {
            const s = activeSlide();
            const rect = els.edSlideStage?.getBoundingClientRect();
            if (!s || !rect) return;
            const val = Number(e.target.value);
            if (Number.isNaN(val)) return;
            const minW = (24 / rect.width) * 100;
            const minH = (24 / rect.height) * 100;
            const isMedia = Boolean(s.style.mediaBox?.selected && s.style.mediaUrl);
            const box = isMedia ? s.style.mediaBox : s.style;
            if (key === "edPosX") box.x = Math.max(0, Math.min(100 - box.w, val));
            if (key === "edPosY") box.y = Math.max(0, Math.min(100 - box.h, val));
            if (key === "edWidth") box.w = Math.max(minW, Math.min(100 - box.x, val));
            if (key === "edHeight") box.h = Math.max(minH, Math.min(100 - box.y, val));
            editor?.syncStageGeometry?.(els, state, s);
            persistNow();
        });
    });

    const triggerMediaPicker = () => els.edMediaFileInput?.click();
    els.edAddMediaBtn?.addEventListener("click", triggerMediaPicker);
    els.edPaneAddMediaBtn?.addEventListener("click", triggerMediaPicker);
    els.edMediaFileInput?.addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        const s = activeSlide();
        if (!file || !s) return;
        if (s.style.mediaUrl?.startsWith("blob:")) URL.revokeObjectURL(s.style.mediaUrl);
        s.style.mediaUrl = URL.createObjectURL(file);
        s.style.mediaType = file.type.startsWith("video/") ? "video" : "image";
        s.style.mediaBox = Object.assign({ x: 0, y: 0, w: 100, h: 100, visible: true, selected: true }, s.style.mediaBox || {});
        s.style.boxSelected = false;
        state.cleared.media = false;
        if (s.style.mediaType === "video") state.cleared.video = false;
        render();
        e.target.value = "";
    });
    els.edClearMediaBtn?.addEventListener("click", () => {
        const s = activeSlide();
        if (!s) return;
        if (s.style.mediaUrl?.startsWith("blob:")) URL.revokeObjectURL(s.style.mediaUrl);
        s.style.mediaUrl = "";
        s.style.mediaType = "";
        if (s.style.mediaBox) s.style.mediaBox.selected = false;
        render();
    });

    qa("[data-align]").forEach((btn) => btn.addEventListener("click", () => { const s = activeSlide(); if (s) { s.style.align = btn.dataset.align; render(); } }));
    qa("[data-ed-tab]").forEach((tab) => tab.addEventListener("click", () => {
        const t = tab.dataset.edTab;
        qa("[data-ed-tab]").forEach((x) => x.classList.toggle("is-active", x === tab));
        if (q("#edPaneShape")) q("#edPaneShape").hidden = t !== "shape";
        if (q("#edPaneText")) q("#edPaneText").hidden = t !== "text";
        if (q("#edPaneBuild")) q("#edPaneBuild").hidden = t !== "build";
    }));

    q('[data-select-obj="text"]')?.addEventListener("click", () => {
        const s = activeSlide();
        if (!s) return;
        s.style.visible = true;
        s.style.boxSelected = true;
        if (s.style.mediaBox) s.style.mediaBox.selected = false;
        render();
    });

    q('[data-select-obj="media"]')?.addEventListener("click", () => {
        const s = activeSlide();
        if (!s?.style?.mediaUrl) return;
        s.style.mediaBox.visible = true;
        s.style.mediaBox.selected = true;
        s.style.boxSelected = false;
        render();
    });

    els.edSlideStage?.addEventListener("pointerdown", (e) => {
        if (e.target.closest("#edTextBox") || e.target.closest("#edMediaLayer")) return;
        const s = activeSlide();
        if (!s) return;
        s.style.boxSelected = false;
        if (s.style.mediaBox) s.style.mediaBox.selected = false;
        editor?.syncStageGeometry?.(els, state, s);
        persistNow();
    });

    // Transport & stage bindings
    els.addSlideBtn?.addEventListener("click", () => {
        const item = getActiveItem?.();
        if (!item) return;
        const num = item.slides.length + 1;
        item.slides.push({ num, label: "Verse", tag: "verse", color: "#2468a8", text: `Slide ${num} text` });
        state.activeSlideIndex = item.slides.length - 1;
        state.selectedSlideIndices = [state.activeSlideIndex];
        render();
    });
    els.blackoutBtn?.addEventListener("click", () => { state.blackout = !state.blackout; render(); });
    els.toggleStageDrawerBtn?.addEventListener("click", () => { state.stageDrawerCollapsed = !state.stageDrawerCollapsed; render(); });
    els.editStageBtn?.addEventListener("click", () => { state.stageEditOpen = !state.stageEditOpen; render(); });
    els.stageLayoutSelect?.addEventListener("change", (e) => { state.stageLayout = e.target.value; render(); });
    els.messageInput?.addEventListener("input", (e) => { state.stageMessage = e.target.value; persistNow(); });

    els.transportButtons.forEach((btn) => btn.addEventListener("click", () => {
        const a = btn.dataset.action;
        if (a === "play") {
            const activeTrk = state.audioTracks.find((t) => t.id === state.activeAudioId);
            if (activeTrk?.url) {
                if (audioEl.paused) {
                    if (audioEl.src !== activeTrk.url) audioEl.src = activeTrk.url;
                    audioEl.play().catch(() => {});
                    activeTrk.playing = true;
                    state.transport.playing = true;
                    stopTransportTimer();
                } else {
                    audioEl.pause();
                    activeTrk.playing = false;
                    state.transport.playing = false;
                }
            } else {
                state.transport.playing = !state.transport.playing;
                syncTransportTimer();
            }
        }
        if (a === "back15") {
            const nextT = Math.max(0, (audioEl.src ? audioEl.currentTime : state.transport.currentTime) - 15);
            if (audioEl.src) audioEl.currentTime = nextT;
            state.transport.currentTime = Math.floor(nextT);
        }
        if (a === "fwd15") {
            const dur = audioEl.duration || state.transport.duration;
            const nextT = Math.min(dur, (audioEl.src ? audioEl.currentTime : state.transport.currentTime) + 15);
            if (audioEl.src) audioEl.currentTime = nextT;
            state.transport.currentTime = Math.floor(nextT);
        }
        if (a === "reset") {
            if (audioEl.src) audioEl.currentTime = 0;
            state.transport.currentTime = 0;
        }
        if (a === "loop") {
            state.transport.loop = !state.transport.loop;
            audioEl.loop = state.transport.loop;
        }
        render();
    }));

    safeRun("sidebar.initLeftResizer", () => sidebar?.initLeftResizer?.(els.workspace, els.resizerLeft));
    safeRun("editor.initEditor", () => editor?.initEditor?.(els, state, getActiveItem, render));
    render();
})();