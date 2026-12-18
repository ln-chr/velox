(() => {
    const V = (window.Velox = window.Velox || {});
    let activeOp = null;
    let rafId = null;

    const DEFAULT_STYLE = {
        x: 10,
        y: 14,
        w: 80,
        h: 68,
        baseW: 80,
        visible: true,
        boxSelected: true,
        opacity: 100,
        transparentBg: false,
        bgColor: "transparent",
        fontSize: 44,
        fontFamily: "system-ui, -apple-system, sans-serif",
        color: "#ffffff",
        align: "center",
        bold: false,
        italic: false,
        mediaUrl: "",
        mediaType: "",
        notes: "",
    };

    const DEFAULT_MEDIA_BOX = {
        x: 0,
        y: 0,
        w: 100,
        h: 100,
        visible: true,
        selected: false,
    };

    function ensureSlideStyles(slide) {
        if (!slide || typeof slide !== "object") return null;
        const currentStyle = slide.style && typeof slide.style === "object" ? slide.style : {};
        const currentBox =
            currentStyle.mediaBox && typeof currentStyle.mediaBox === "object"
                ? currentStyle.mediaBox
                : {};

        slide.style = Object.assign({}, DEFAULT_STYLE, currentStyle);
        slide.style.mediaBox = Object.assign({}, DEFAULT_MEDIA_BOX, currentBox);
        return slide;
    }

    function getSlide(state, getActiveItem) {
        const item = getActiveItem?.();
        const slides = item?.slides;
        if (!Array.isArray(slides) || !slides.length) return null;
        const idx = Number.isInteger(state?.activeSlideIndex) ? state.activeSlideIndex : 0;
        return ensureSlideStyles(slides[idx] || slides[0]);
    }

    function clampPercent(val, min = 0, max = 100) {
        const n = Number(val);
        if (!Number.isFinite(n)) return min;
        return Math.max(min, Math.min(max, n));
    }

    function syncStageGeometry(els, state, slide) {
        if (!slide || !els?.edSlideStage) return;
        ensureSlideStyles(slide);

        const st = slide.style;
        const mb = st.mediaBox;

        // Text box geometry & typography
        if (els.edTextBox) {
            const textVisible = st.visible !== false;
            Object.assign(els.edTextBox.style, {
                left: `${clampPercent(st.x)}%`,
                top: `${clampPercent(st.y)}%`,
                width: `${clampPercent(st.w, 1, 100)}%`,
                height: `${clampPercent(st.h, 1, 100)}%`,
                display: textVisible ? "" : "none",
                zIndex: st.boxSelected ? "3" : "2",
            });
            els.edTextBox.classList.toggle("is-selected", Boolean(textVisible && st.boxSelected));
        }

        if (els.edCanvasText) {
            const baseW = st.baseW || st.w || 80;
            const ratio = Math.max(0.25, Math.min(2.5, (st.w || 80) / baseW));
            const scaledPx = Math.max(10, Math.min(220, Math.round((st.fontSize || 44) * ratio)));

            Object.assign(els.edCanvasText.style, {
                fontFamily: st.fontFamily,
                fontSize: `${scaledPx}px`,
                color: st.color,
                textAlign: st.align || "center",
                fontWeight: st.bold ? "700" : "400",
                fontStyle: st.italic ? "italic" : "normal",
                opacity: String(clampPercent(st.opacity ?? 100, 0, 100) / 100),
                backgroundColor: st.transparentBg ? "transparent" : (st.bgColor || "transparent"),
            });

            if (document.activeElement !== els.edCanvasText && els.edCanvasText.value !== (slide.text || "")) {
                els.edCanvasText.value = slide.text || "";
            }
        }

        // Media box geometry & playback (image + video)
        const clearedMedia = Boolean(state?.cleared?.media);
        const clearedVideo = Boolean(state?.cleared?.video);
        const isVideo = st.mediaType === "video";
        const showMedia =
            Boolean(st.mediaUrl) &&
            mb.visible !== false &&
            !clearedMedia &&
            !(isVideo && clearedVideo);

        if (mb.selected && !showMedia) {
            mb.selected = false;
            if (st.visible !== false) st.boxSelected = true;
        }

        if (els.edMediaLayer) {
            Object.assign(els.edMediaLayer.style, {
                left: `${clampPercent(mb.x)}%`,
                top: `${clampPercent(mb.y)}%`,
                width: `${clampPercent(mb.w, 1, 100)}%`,
                height: `${clampPercent(mb.h, 1, 100)}%`,
                display: showMedia ? "" : "none",
                zIndex: mb.selected ? "3" : "1",
            });
            els.edMediaLayer.classList.toggle("is-selected", Boolean(showMedia && mb.selected));
        }

        if (els.edMediaImg) {
            const showImg = showMedia && !isVideo;
            els.edMediaImg.hidden = !showImg;
            if (showImg) {
                if (els.edMediaImg.src !== st.mediaUrl) els.edMediaImg.src = st.mediaUrl;
            } else if (els.edMediaImg.hasAttribute("src")) {
                els.edMediaImg.removeAttribute("src");
            }
        }

        if (els.edMediaVideo) {
            const showVid = showMedia && isVideo;
            els.edMediaVideo.hidden = !showVid;
            if (showVid) {
                els.edMediaVideo.muted = true;
                els.edMediaVideo.loop = true;
                els.edMediaVideo.playsInline = true;
                if (els.edMediaVideo.src !== st.mediaUrl) {
                    els.edMediaVideo.src = st.mediaUrl;
                    els.edMediaVideo.load();
                }
                els.edMediaVideo.play().catch(() => {});
            } else if (!els.edMediaVideo.paused || els.edMediaVideo.hasAttribute("src")) {
                els.edMediaVideo.pause();
                els.edMediaVideo.removeAttribute("src");
                els.edMediaVideo.load();
            }
        }

        // Sync numeric inspector inputs to active selection
        const targetBox = mb.selected && showMedia ? mb : st;
        if (els.edPosX && document.activeElement !== els.edPosX) els.edPosX.value = Math.round(targetBox.x);
        if (els.edPosY && document.activeElement !== els.edPosY) els.edPosY.value = Math.round(targetBox.y);
        if (els.edWidth && document.activeElement !== els.edWidth) els.edWidth.value = Math.round(targetBox.w);
        if (els.edHeight && document.activeElement !== els.edHeight) els.edHeight.value = Math.round(targetBox.h);

        const opacity = clampPercent(st.opacity ?? 100, 0, 100);
        if (els.edOpacity && document.activeElement !== els.edOpacity) els.edOpacity.value = String(opacity);
        if (els.edOpacityVal) els.edOpacityVal.textContent = `${opacity}%`;

        if (els.edCoordsText) {
            els.edCoordsText.textContent =
                `X: ${Math.round(targetBox.x * 12.8)}  Y: ${Math.round(targetBox.y * 7.2)}  ` +
                `W: ${Math.round(targetBox.w * 12.8)}  H: ${Math.round(targetBox.h * 7.2)}`;
        }

        document.querySelector('[data-select-obj="text"]')?.classList.toggle("is-active", Boolean(st.boxSelected));
        document.querySelector('[data-select-obj="media"]')?.classList.toggle("is-active", Boolean(mb.selected));
    }

    function scheduleSync(els, state, slide) {
        if (rafId !== null) return;
        rafId = requestAnimationFrame(() => {
            rafId = null;
            if (activeOp) syncStageGeometry(els, state, slide);
        });
    }

    function initEditor(els, state, getActiveItem, render) {
        if (!els?.edSlideStage || els.edSlideStage.dataset.veloxEditorBound === "1") return;
        els.edSlideStage.dataset.veloxEditorBound = "1";

        const startOp = (e, target) => {
            if (e.button !== 0) return;
            const slide = getSlide(state, getActiveItem);
            const rect = els.edSlideStage.getBoundingClientRect();
            if (!slide || !rect.width || !rect.height) return;

            const isMedia = target === "media";
            const box = isMedia ? slide.style.mediaBox : slide.style;
            if (!box || box.visible === false) return;

            slide.style.boxSelected = !isMedia;
            slide.style.mediaBox.selected = isMedia;

            const capEl = isMedia ? els.edMediaLayer : els.edTextBox;
            const handle = e.target.closest("[data-handle]");

            if (handle) {
                e.preventDefault();
                e.stopPropagation();
                if (!isMedia && !slide.style.baseW) slide.style.baseW = slide.style.w || 80;
                activeOp = {
                    target,
                    mode: "resize",
                    handle: handle.dataset.handle,
                    startX: e.clientX,
                    startY: e.clientY,
                    rect,
                    slide,
                    pointerId: e.pointerId,
                    x: box.x,
                    y: box.y,
                    w: box.w,
                    h: box.h,
                };
                capEl?.setPointerCapture?.(e.pointerId);
                syncStageGeometry(els, state, slide);
                return;
            }

            if (!isMedia && e.target === els.edCanvasText && !e.altKey) {
                syncStageGeometry(els, state, slide);
                return;
            }

            e.preventDefault();
            activeOp = {
                target,
                mode: "move",
                startX: e.clientX,
                startY: e.clientY,
                rect,
                slide,
                pointerId: e.pointerId,
                x: box.x,
                y: box.y,
                w: box.w,
                h: box.h,
            };
            capEl?.setPointerCapture?.(e.pointerId);
            syncStageGeometry(els, state, slide);
        };

        els.edTextBox?.addEventListener("pointerdown", (e) => startOp(e, "text"));
        els.edMediaLayer?.addEventListener("pointerdown", (e) => startOp(e, "media"));

        document.addEventListener("pointermove", (e) => {
            if (!activeOp) return;
            const { rect, slide, target } = activeOp;
            const box = target === "media" ? slide.style.mediaBox : slide.style;
            const dx = ((e.clientX - activeOp.startX) / rect.width) * 100;
            const dy = ((e.clientY - activeOp.startY) / rect.height) * 100;
            const minW = (24 / rect.width) * 100;
            const minH = (24 / rect.height) * 100;

            if (activeOp.mode === "move") {
                box.x = clampPercent(activeOp.x + dx, 0, 100 - activeOp.w);
                box.y = clampPercent(activeOp.y + dy, 0, 100 - activeOp.h);
            } else {
                let { x, y, w, h } = activeOp;
                const hd = activeOp.handle;
                if (hd.includes("e")) w = Math.max(minW, Math.min(100 - x, w + dx));
                if (hd.includes("s")) h = Math.max(minH, Math.min(100 - y, h + dy));
                if (hd.includes("w")) {
                    const d = Math.max(-x, Math.min(w - minW, dx));
                    x += d;
                    w -= d;
                }
                if (hd.includes("n")) {
                    const d = Math.max(-y, Math.min(h - minH, dy));
                    y += d;
                    h -= d;
                }
                Object.assign(box, { x, y, w, h });
            }

            scheduleSync(els, state, slide);
        });

        const finishOp = (e) => {
            if (!activeOp) return;
            if (rafId !== null) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
            const cap = activeOp.target === "media" ? els.edMediaLayer : els.edTextBox;
            const pid = e?.pointerId ?? activeOp.pointerId;
            if (pid != null && cap?.hasPointerCapture?.(pid)) {
                cap.releasePointerCapture(pid);
            }
            activeOp = null;
            V.saveState?.();
            render?.();
        };

        document.addEventListener("pointerup", finishOp);
        document.addEventListener("pointercancel", finishOp);
    }

    V.editor = Object.assign(V.editor || {}, {
        initEditor,
        syncStageGeometry,
    });
})();