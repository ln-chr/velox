window.Velox = window.Velox || {};

(() => {
    const TAG_COLORS = {
        verse: "#2468a8",
        chorus: "#a62655",
        bridge: "#5c2d91",
        blank: "#2c2c2e",
    };

    const DEFAULT_STYLE = {
        fontFamily: "system-ui, -apple-system, sans-serif",
        fontSize: 44,
        color: "#ffffff",
        bold: false,
        italic: false,
        align: "center",
        bgColor: "#1e1f22",
        transparentBg: false,
        mediaUrl: "",
        mediaType: "",
        x: 10,
        y: 14,
        w: 80,
        h: 68,
        opacity: 100,
        visible: true,
        boxSelected: true,
        notes: "",
    };

    function renderCanvas(els, state, item) {
        if (!els?.slideGrid) return;

        if (els.topbarTitle) els.topbarTitle.textContent = item?.title || "Velox — ProPresenter Shell";
        if (els.activeItemTitle) els.activeItemTitle.textContent = item?.title || "No Item";
        els.reflowBtn?.classList.toggle("is-active", Boolean(state.reflowMode));
        els.slideGrid.classList.toggle("is-reflow", Boolean(state.reflowMode));
        els.slideGrid.innerHTML = "";

        const slides = item?.slides || [];
        if (!slides.length) {
            els.slideGrid.innerHTML = `<div class="slide-empty">No slides in this item — click + Slide</div>`;
            return;
        }

        const validSelected = (state.selectedSlideIndices || []).filter((i) => i >= 0 && i < slides.length);
        const selectedSet = new Set(validSelected.length ? validSelected : [state.activeSlideIndex]);

        slides.forEach((slide, idx) => {
            const tag = slide.tag || "verse";
            const color = slide.color || TAG_COLORS[tag] || TAG_COLORS.verse;
            const label = slide.label || `Slide ${slide.num ?? idx + 1}`;
            const st = slide.style || null;

            const card = document.createElement("div");
            card.className = [
                "slide-card",
                idx === state.activeSlideIndex ? "is-active" : "",
                selectedSet.has(idx) ? "is-selected" : "",
                st?.transparentBg ? "is-transparent" : "",
            ].filter(Boolean).join(" ");

            if (st?.transparentBg) {
                card.style.backgroundColor = "transparent";
            } else if (st?.bgColor) {
                card.style.backgroundColor = st.bgColor;
            }
            if (st?.mediaType === "image" && st?.mediaUrl) {
                card.style.backgroundImage = `url("${st.mediaUrl}")`;
                card.style.backgroundSize = "cover";
                card.style.backgroundPosition = "center";
            }

            const body = document.createElement("div");
            body.className = "slide-body";
            body.textContent = st && st.visible === false ? "" : (slide.text || "");
            if (st?.color) body.style.color = st.color;
            if (st?.fontFamily) body.style.fontFamily = st.fontFamily;
            if (st?.bold) body.style.fontWeight = "700";
            if (st?.italic) body.style.fontStyle = "italic";
            if (st?.align) body.style.textAlign = st.align;
            if (st?.opacity != null) body.style.opacity = String(st.opacity / 100);
            if (st?.fontSize) {
                body.style.fontSize = `${Math.max(9, Math.min(18, Math.round(st.fontSize * 0.26)))}px`;
            }

            const footer = document.createElement("div");
            footer.className = `slide-footer tag-${tag}`;
            footer.style.backgroundColor = color;
            footer.innerHTML = `<span>${slide.num ?? idx + 1}</span><span>${label}</span>`;

            card.append(body, footer);
            card.addEventListener("click", (e) => {
                if (state.editMode || e.altKey) return;

                if (e.metaKey || e.ctrlKey) {
                    const next = new Set(selectedSet);
                    if (next.has(idx) && next.size > 1) next.delete(idx);
                    else next.add(idx);
                    state.selectedSlideIndices = [...next].sort((a, b) => a - b);
                    state.activeSlideIndex = idx;
                } else if (e.shiftKey) {
                    const start = Math.min(state.activeSlideIndex, idx);
                    const end = Math.max(state.activeSlideIndex, idx);
                    state.selectedSlideIndices = Array.from({ length: end - start + 1 }, (_, i) => start + i);
                    state.activeSlideIndex = idx;
                } else {
                    state.activeSlideIndex = idx;
                    state.selectedSlideIndices = [idx];
                }

                state.blackout = false;
                window.Velox.render?.();
            });
            els.slideGrid.appendChild(card);
        });
    }

    function renderSlideEditor(els, state, item, render) {
        const shell = document.querySelector(".app-shell");
        const isEditing = Boolean(state.editMode && els?.editorView);

        shell?.classList.toggle("is-editing", isEditing);
        if (els?.editorView) els.editorView.hidden = !isEditing;
        if (!isEditing) return;

        const slides = item?.slides || [];
        const slide = slides[state.activeSlideIndex] || slides[0] || null;
        if (!slide) return;

        slide.style = Object.assign({}, DEFAULT_STYLE, slide.style || {});
        const st = slide.style;

        if (els.edItemTitle) els.edItemTitle.textContent = item?.title || "Slide Editor";

        if (els.edThumbs) {
            els.edThumbs.innerHTML = "";
            slides.forEach((s, idx) => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = `ed-thumb${idx === state.activeSlideIndex ? " is-active" : ""}`;
                btn.style.backgroundColor = s.style?.transparentBg ? "transparent" : (s.style?.bgColor || "#111");
                btn.innerHTML = `<span class="ed-thumb-num">${idx + 1}. ${s.label || "Slide"}</span><span>${(s.text || "").slice(0, 40)}</span>`;
                btn.addEventListener("click", () => {
                    state.activeSlideIndex = idx;
                    state.selectedSlideIndices = [idx];
                    render();
                });
                els.edThumbs.appendChild(btn);
            });
        }

        const isVisible = st.visible !== false;
        const isSelected = Boolean(isVisible && st.boxSelected);

        if (els.edSlideStage) {
            els.edSlideStage.classList.toggle("is-transparent", Boolean(st.transparentBg));
            els.edSlideStage.style.backgroundColor = st.transparentBg ? "transparent" : st.bgColor;
        }

        if (els.edMediaImg) {
            const showImg = st.mediaType === "image" && Boolean(st.mediaUrl);
            els.edMediaImg.hidden = !showImg;
            if (showImg && els.edMediaImg.src !== st.mediaUrl) els.edMediaImg.src = st.mediaUrl;
        }
        if (els.edMediaVideo) {
            const showVid = st.mediaType === "video" && Boolean(st.mediaUrl);
            els.edMediaVideo.hidden = !showVid;
            if (showVid) {
                if (els.edMediaVideo.src !== st.mediaUrl) els.edMediaVideo.src = st.mediaUrl;
                els.edMediaVideo.play?.().catch(() => {});
            } else {
                els.edMediaVideo.pause?.();
            }
        }

        if (els.edTextBox) {
            els.edTextBox.hidden = !isVisible;
            els.edTextBox.classList.toggle("is-selected", isSelected);
            els.edTextBox.style.left = `${st.x}%`;
            els.edTextBox.style.top = `${st.y}%`;
            els.edTextBox.style.width = `${st.w}%`;
            els.edTextBox.style.height = `${st.h}%`;
            els.edTextBox.style.opacity = String((st.opacity ?? 100) / 100);
        }

        const objRow = document.querySelector('[data-select-obj="text"]');
        if (objRow) objRow.classList.toggle("is-active", isSelected);

        if (els.edCanvasText) {
            if (document.activeElement !== els.edCanvasText) els.edCanvasText.value = slide.text || "";
            els.edCanvasText.style.fontFamily = st.fontFamily;
            els.edCanvasText.style.fontSize = `${st.fontSize}px`;
            els.edCanvasText.style.color = st.color;
            els.edCanvasText.style.fontWeight = st.bold ? "700" : "400";
            els.edCanvasText.style.fontStyle = st.italic ? "italic" : "normal";
            els.edCanvasText.style.textAlign = st.align;
        }

        if (els.edFontFamily && document.activeElement !== els.edFontFamily) els.edFontFamily.value = st.fontFamily;
        if (els.edFontSize && document.activeElement !== els.edFontSize) els.edFontSize.value = st.fontSize;
        if (els.edTextColor && document.activeElement !== els.edTextColor) els.edTextColor.value = st.color;
        if (els.edBgColor && document.activeElement !== els.edBgColor) els.edBgColor.value = st.bgColor;
        if (els.edNotesInput && document.activeElement !== els.edNotesInput) els.edNotesInput.value = st.notes || "";
        if (els.edPosX && document.activeElement !== els.edPosX) els.edPosX.value = Math.round(st.x);
        if (els.edPosY && document.activeElement !== els.edPosY) els.edPosY.value = Math.round(st.y);
        if (els.edWidth && document.activeElement !== els.edWidth) els.edWidth.value = Math.round(st.w);
        if (els.edHeight && document.activeElement !== els.edHeight) els.edHeight.value = Math.round(st.h);
        if (els.edOpacity) els.edOpacity.value = st.opacity ?? 100;
        if (els.edOpacityVal) els.edOpacityVal.textContent = `${st.opacity ?? 100}%`;
        if (els.edRemoveBgBtn) els.edRemoveBgBtn.classList.toggle("is-active", Boolean(st.transparentBg));
        if (els.edCoordsText) {
            els.edCoordsText.textContent = `X: ${Math.round(st.x * 12.8)}  Y: ${Math.round(st.y * 7.2)}  W: ${Math.round(st.w * 12.8)}  H: ${Math.round(st.h * 7.2)}`;
        }
        if (els.edGroupSelect) {
            const preset = `${slide.label || "Verse"}|${slide.color || TAG_COLORS[slide.tag] || "#2468a8"}|${slide.tag || "verse"}`;
            if ([...els.edGroupSelect.options].some((o) => o.value === preset)) els.edGroupSelect.value = preset;
        }

        els.edBoldBtn?.classList.toggle("is-active", Boolean(st.bold));
        els.edItalicBtn?.classList.toggle("is-active", Boolean(st.italic));
        document.querySelectorAll("[data-align]").forEach((b) => b.classList.toggle("is-active", b.dataset.align === st.align));
    }

    window.Velox.canvas = { renderCanvas, renderSlideEditor };
})();
