// ==UserScript==
// @name         BC - Gag entgarbeln2
// @namespace    https://github.com/AdyaAagni/BC-Gag-gabbler.user.js
// @version      2.6
// @description  Entgarbelt ausgewählte Gags und Masken in Bondage Club.
// @author       AdyaAagni
// @match        https://*.bondageprojects.elementfx.com/R*/*
// @match        https://*.bondageprojects.elementfx.com/dev/*
// @match        https://*.bondageeurope.com/R*/*
// @match        https://*.bondageeurope.com/dev/*
// @match        https://*.bondage-europe.com/R*/*
// @match        https://*.bondage-europe.com/dev/*
// @match        https://*.bondage-asia.com/club/*
// @match        https://*.bondage-asia.com/Club/*
// @match        https://*.bondage-asia.com/R*/*
// @match        https://*.bondage-asia.com/dev/*
// @match        https://*.bondageprojects.com/R*/*
// @match        https://*.bondageprojects.com/dev/*
// @match        https://*/*BondageClub/*
// @match        http://localhost:*/*BondageClub/*
// @downloadURL  https://raw.githubusercontent.com/AdyaAagni/BC-Gag-gabbler.user.js/main/gag.user.js
// @updateURL    https://raw.githubusercontent.com/AdyaAagni/BC-Gag-gabbler.user.js/main/gag.user.js
// @inject-into  page
// @grant        none
// ==/UserScript==

(() => {
    const norm = (s) => s?.replace(/\s+/g, "").toLowerCase();
    const FREE = ["OTNPlugGag", "Smooth Latex Mask", "Latex Dog Drone Hood"].map(norm);
    const isFree = (i) => FREE.includes(norm(i.Asset?.Name)) || FREE.includes(norm(i.Asset?.Description));
    const lvl = (e) => Math.max(0, ...(e || []).map((x) => window.SpeechGagLevelLookup?.[x] || 0));

    const isPlugged = (i) => {
        const key = i.Asset?.Group?.Name + i.Asset?.Name;
        const opts = window.TypedItemDataLookup?.[key]?.options;
        if (opts?.length > 1) {
            const l = opts.map((o) => lvl(o.Property?.Effect ?? i.Asset?.Effect));
            if (Math.max(...l) > Math.min(...l)) return lvl(InventoryGetItemProperty(i, "Effect")) >= Math.max(...l);
        }
        const mods = window.ModularItemDataLookup?.[key]?.modules;
        if (mods?.length) {
            for (const m of mods) {
                const l = (m.options || m.Options || []).map((o) => lvl(o.Property?.Effect));
                if (Math.max(...l) > Math.min(...l)) return l[i.Property?.TypeRecord?.[m.Key ?? m.key] ?? 0] >= Math.max(...l);
            }
        }
        return Object.values(i.Property?.TypeRecord || {}).some((v) => v > 0);
    };

    const t = setInterval(() => {
        if (!window.bcModSdk?.registerMod || !window.SpeechGetTotalGagLevel) return;
        clearInterval(t);
        const MAX = window.SpeechGagLevelLookup?.GagTotal4 || 24;
        const state = (C) => {
            if (!C?.IsPlayer?.() || !C.Appearance) return 0;
            if (C.Appearance.some((i) => norm(i.Asset?.Name) === "otnpluggag" && isPlugged(i))) return 1;
            return C.Appearance.some(isFree) && !C.Appearance.some((i) => !isFree(i) && lvl(InventoryGetItemProperty(i, "Effect")) > 0) ? -1 : 0;
        };
        const m = bcModSdk.registerMod({ name: "NoGarble", fullName: "No Garble", version: "2.6" });
        for (const [f, cb] of Object.entries({
            SpeechTransformProcess: (a, n) => {
                const s = state(a[0]);
                if (Array.isArray(a[2])) {
                    if (s < 0) a[2] = a[2].filter((e) => e !== "gagGarble");
                    else if (s > 0 && !a[2].includes("gagGarble")) a[2] = [...a[2], "gagGarble"];
                }
                return n(a);
            },
            SpeechTransformGagGarbleIntensity: (a, n) => {
                const s = state(a[0]);
                return s < 0 ? 0 : s > 0 ? Math.max(n(a), MAX) : n(a);
            },
            SpeechGetTotalGagLevel: (a, n) => {
                const s = state(a[0]);
                return s < 0 ? 0 : s > 0 ? Math.max(n(a), MAX) : n(a);
            },
            SpeechGarble: (a, n) => (state(a[0]) < 0 && typeof a[1] === "string" ? a[1] : n(a)),
        })) if (window[f]) m.hookFunction(f, 10, cb);
    }, 500);
})();
