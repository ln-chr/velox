window.Velox = window.Velox || {};

(() => {
    const STORAGE_KEY = "velox_propresenter_shell_state_v5";

    const defaultState = {
        screen: "Stage Screen",
        liveMaster: true,
        outputs: {
            monitor: true,
            mainStage: true,
            secondMonitor: false,
        },
        editMode: false,
        reflowMode: false,
        blackout: false,
        stageName: "Stage Screen",
        stageCurrentOverride: "",
        stageNextOverride: "",
        stageEditOpen: false,
        stageLayout: "split",
        stageDrawerCollapsed: false,
        activeLibrary: "Default",
        activePlaylistId: "pl-1",
        activeItemId: "item-1",
        activeSlideIndex: 0,
        selectedSlideIndices: [0],
        activeTab: 1,
        stageMessage: "",
        cleared: {
            audio: false, messages: false, props: false, announcements: false,
            slide: false, media: false, video: false,
        },
        transport: { mode: "Media", playing: false, currentTime: 0, duration: 180, loop: false },
        libraries: ["Default", "Sample 1"],
        playlists: [
            { id: "pl-1", name: "Playlist", count: 4 },
            { id: "pl-2", name: "Sample Playlist", count: 2 },
            { id: "pl-3", name: "Event", count: 1 },
        ],
        items: [
            { id: "item-1", group: "Pre show", title: "Announcement Loop", sub: "Default", slides: [{ num: 1, label: "Verse", tag: "verse", color: "#2468a8", text: "GOD IS GREAT" }] },
            {
                id: "item-2", group: "Music", title: "Goodness Of God - ( Default )", sub: "Default",
                slides: [
                    { num: 1, label: "Verse", tag: "verse", color: "#2468a8", text: "Intro Church Music Graphic" },
                    { num: 2, label: "Verse", tag: "verse", color: "#2468a8", text: "I love You, Lord\nOh Your mercy never fails me" },
                    { num: 3, label: "Chorus", tag: "chorus", color: "#a62655", text: "All my life\nYou have been faithful" },
                ],
            },
            { id: "item-3", group: "Music", title: "Good Grace", sub: "Sample 1", slides: [{ num: 1, label: "Verse", tag: "verse", color: "#2468a8", text: "People come together\nStrange as neighbors" }] },
            { id: "item-4", group: "Communication", title: "Presentation Notes", sub: "Default", slides: [{ num: 1, label: "Blank", tag: "blank", color: "#2c2c2e", text: "Pastor cue: transition to prayer" }] },
            { id: "item-5", group: "Post show", title: "Announcement Loop", sub: "Default", slides: [{ num: 1, label: "Verse", tag: "verse", color: "#2468a8", text: "Thank You for Joining Us" }] },
        ],
        inspectorItems: [
            { title: "Music", subtitle: "Macro · Stage + Lower 3rd", active: true },
            { title: "Clear All", subtitle: "Macro · Reset Layers", active: false },
        ],
        audioTracks: [],
        activeAudioId: null,
        deletedAudioIds: [],
        timers: [],
        macros: [],
        messages: [],
        props: [],
    };

    const cloneDefault = () => JSON.parse(JSON.stringify(defaultState));

    const pickArray = (candidate, fallback) =>
        Array.isArray(candidate) ? candidate : fallback;

    function loadState() {
        const fallback = cloneDefault();
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return fallback;

            const parsed = JSON.parse(raw);
            const deletedAudioIds = Array.isArray(parsed.deletedAudioIds)
                ? parsed.deletedAudioIds.filter((id) => typeof id === "string")
                : [];
            const deletedSet = new Set(deletedAudioIds);

            const audioTracks = pickArray(parsed.audioTracks, fallback.audioTracks)
                .filter((trk) => trk && !deletedSet.has(trk.id))
                .map((trk) => ({ ...trk, url: "", playing: false }));

            const selectedSlideIndices = Array.isArray(parsed.selectedSlideIndices)
                ? parsed.selectedSlideIndices.filter((n) => Number.isInteger(n) && n >= 0)
                : [Number.isInteger(parsed.activeSlideIndex) ? parsed.activeSlideIndex : 0];

            const activeAudioId =
                parsed.activeAudioId && !deletedSet.has(parsed.activeAudioId)
                    ? parsed.activeAudioId
                    : audioTracks[0]?.id || null;

            return {
                ...fallback,
                ...parsed,
                outputs: { ...fallback.outputs, ...(parsed.outputs || {}) },
                cleared: { ...fallback.cleared, ...(parsed.cleared || {}) },
                transport: { ...fallback.transport, ...(parsed.transport || {}), playing: false },
                libraries: pickArray(parsed.libraries, fallback.libraries),
                playlists: pickArray(parsed.playlists, fallback.playlists),
                items: pickArray(parsed.items, fallback.items),
                inspectorItems: pickArray(parsed.inspectorItems, fallback.inspectorItems),
                audioTracks,
                activeAudioId,
                deletedAudioIds,
                timers: pickArray(parsed.timers, fallback.timers),
                macros: pickArray(parsed.macros, fallback.macros),
                messages: pickArray(parsed.messages, fallback.messages),
                props: pickArray(parsed.props, fallback.props),
                selectedSlideIndices,
            };
        } catch {
            return fallback;
        }
    }

    function saveState(state) {
        if (!state) return;
        try {
            const payload = {
                ...state,
                transport: { ...state.transport, playing: false },
                audioTracks: Array.isArray(state.audioTracks)
                    ? state.audioTracks.map((trk) => ({ ...trk, url: "", playing: false }))
                    : [],
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        } catch {}
    }

    function formatTime(sec) {
        const safeSec = Math.max(0, Math.floor(Number(sec) || 0));
        const m = Math.floor(safeSec / 60);
        const s = safeSec % 60;
        return `${m}:${String(s).padStart(2, "0")}`;
    }

    function getStageTexts(state, item) {
        const slides = item?.slides || [];
        const slideCurr = slides[state?.activeSlideIndex]?.text || "";
        const slideNext = slides[(state?.activeSlideIndex ?? 0) + 1]?.text || "";
        return {
            current: state?.stageCurrentOverride?.trim() ? state.stageCurrentOverride : slideCurr,
            next: state?.stageNextOverride?.trim() ? state.stageNextOverride : slideNext,
        };
    }

    window.Velox.state = loadState();
    window.Velox.saveState = () => saveState(window.Velox.state);
    window.Velox.formatTime = formatTime;
    window.Velox.getActiveItem = () => {
        const s = window.Velox.state;
        return s.items.find((i) => i.id === s.activeItemId) || s.items[0] || null;
    };
    window.Velox.getStageTexts = getStageTexts;
})();