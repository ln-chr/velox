(() => {
    const V = (window.Velox = window.Velox || {});
    const outputs = { mainStage: null, secondMonitor: null };
    const LAYER_CLASS = "stage-media-layer";

    function ensureStageMediaLayer(container) {
        if (!container) return null;
        let layer = container.querySelector(`.${LAYER_CLASS}`);
        if (!layer) {
            layer = document.createElement("div");
            layer.className = LAYER_CLASS;
            layer.style.cssText =
                "position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:0;";
            container.prepend(layer);
        }
        return layer;
    }

    function clearMediaLayer(layer) {
        if (!layer) return;
        const vid = layer.querySelector("video");
        if (vid) {
            vid.pause();
            vid.removeAttribute("src");
            vid.load();
        }
        layer.innerHTML = "";
    }

    function syncMediaElement(layer, st, mb, showMedia) {
        if (!layer) return;
        if (!showMedia) {
            clearMediaLayer(layer);
            return;
        }

        const isVideo = st.mediaType === "video";
        const tag = isVideo ? "video" : "img";
        let mediaEl = layer.querySelector(tag);

        if (!mediaEl || mediaEl.tagName.toLowerCase() !== tag) {
            clearMediaLayer(layer);
            mediaEl = document.createElement(tag);
            layer.appendChild(mediaEl);
        }

        Object.assign(mediaEl.style, {
            position: "absolute",
            left: `${mb.x ?? 0}%`,
            top: `${mb.y ?? 0}%`,
            width: `${mb.w ?? 100}%`,
            height: `${mb.h ?? 100}%`,
            objectFit: "contain",
            opacity: String((st.opacity ?? 100) / 100),
        });

        if (isVideo) {
            mediaEl.muted = true;
            mediaEl.loop = true;
            mediaEl.playsInline = true;
            mediaEl.autoplay = true;
            if (mediaEl.src !== st.mediaUrl) {
                mediaEl.src = st.mediaUrl;
                mediaEl.load();
            }
            mediaEl.play().catch(() => {});
        } else if (mediaEl.src !== st.mediaUrl) {
            mediaEl.src = st.mediaUrl;
        }
    }

    function syncPopoutWindows(state, current, next, st, mb, showMedia) {
        Object.entries(outputs).forEach(([key, win]) => {
            if (!win || win.closed) return;
            const enabled = state.outputs ? Boolean(state.outputs[key]) : true;
            if (!enabled) return;

            try {
                const doc = win.document;
                const cur = doc.getElementById("cur");
                const nxt = doc.getElementById("nxt");
                const bg = doc.getElementById("bg");

                if (cur) cur.textContent = state.blackout ? "" : (current || "");
                if (nxt) {
                    nxt.textContent = state.blackout ? "" : (next || "");
                    nxt.style.display = state.stageLayout === "single" ? "none" : "";
                }
                doc.body.style.background = state.blackout ? "#000" : "#0b0b0c";

                if (bg) {
                    syncMediaElement(bg, st, mb, showMedia);
                }
            } catch {
                // Ignore cross-frame/closed window errors
            }
        });
    }

    function renderStage(els, state, item, current, next, slide) {
        const safeState = state || {};
        const activeSlide =
            slide || item?.slides?.[safeState.activeSlideIndex] || item?.slides?.[0] || null;
        const st = activeSlide?.style || {};
        const mb = st.mediaBox || { x: 0, y: 0, w: 100, h: 100, visible: true };

        const isVideo = st.mediaType === "video";
        const showMedia =
            !safeState.blackout &&
            Boolean(st.mediaUrl) &&
            mb.visible !== false &&
            !safeState.cleared?.media &&
            !(isVideo && safeState.cleared?.video);

        if (els?.stageCurrentText) {
            els.stageCurrentText.textContent = safeState.blackout ? "" : (current || "");
        }
        if (els?.stageNextText) {
            els.stageNextText.textContent = safeState.blackout ? "" : (next || "");
        }
        if (els?.stageNextBox) {
            els.stageNextBox.hidden = safeState.stageLayout === "single";
        }
        if (els?.stageDrawerScreen) {
            els.stageDrawerScreen.style.position = "relative";
            els.stageDrawerScreen.classList.toggle("is-blackout", Boolean(safeState.blackout));
            const layer = ensureStageMediaLayer(els.stageDrawerScreen);
            syncMediaElement(layer, st, mb, showMedia);
        }
        if (els?.stageDrawerLabel) {
            const cleared = Object.entries(safeState.cleared || {})
                .filter(([, v]) => v)
                .map(([k]) => k);
            els.stageDrawerLabel.textContent =
                `${safeState.stageName || "Stage Screen"} · ${safeState.blackout ? "BLACKOUT" : "LIVE"}` +
                (cleared.length ? ` · Cleared: ${cleared.join(", ")}` : "");
        }

        syncPopoutWindows(safeState, current, next, st, mb, showMedia);
    }

    function openOutput(key, state, current, next, slide = null) {
        const existing = outputs[key];
        if (existing && !existing.closed) {
            existing.focus();
            renderStage({}, state, null, current, next, slide);
            return existing;
        }

        const win = window.open("", key, "width=1280,height=720");
        if (!win) return null;

        win.document.write(`<!doctype html><html><head><title>${key}</title><style>
            html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#0b0b0c;color:#fff;font-family:system-ui,sans-serif;}
            #bg{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:0;}
            #stage{position:relative;z-index:1;display:grid;place-items:center;width:100%;height:100%;text-align:center;}
            #cur{font-size:5vw;font-weight:700;white-space:pre-line;padding:2rem;text-shadow:0 2px 18px rgba(0,0,0,.75);}
            #nxt{position:fixed;bottom:1.5rem;right:2rem;opacity:.65;font-size:1.5vw;z-index:2;}
        </style></head><body><div id="bg"></div><div id="stage"><div id="cur"></div></div><div id="nxt"></div></body></html>`);
        win.document.close();

        outputs[key] = win;
        renderStage({}, state, null, current, next, slide);
        return win;
    }

    function closeOutput(key) {
        const win = outputs[key];
        if (win && !win.closed) win.close();
        outputs[key] = null;
    }

    V.stage = Object.assign(V.stage || {}, {
        renderStage,
        openOutput,
        closeOutput,
        outputs,
    });
})();