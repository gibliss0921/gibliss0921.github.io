(function() {
  "use strict";
  const COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
  const FONT_KEYS = ["serif", "ridi", "maru", "gowun", "nanum", "iropke", "sans", "rounded", "mono", "custom"];
  const LATIN_KEYS = ["same", "garamond", "cormorant", "crimson", "baskerville", "playfair"];
  const ALIGN_KEYS = ["left", "center", "justify"];
  const SMALL_TEXT_RATIO = 0.85;
  const WORD_BREAK_KEYS = ["character", "word"];
  const GRADIENT_DIRECTION_KEYS = ["vertical", "horizontal", "diagonal"];
  const PHOTO_FADE_STEPS = 12;
  const TEXTURE_KEYS = ["none", "noise", "paper", "stars"];
  const MAX_CORNER_RADIUS = 120;
  const DEFAULT_STYLE = {
    background: {
      kind: "solid",
      gradientDirection: "diagonal",
      color1: "#414B4B",
      color2: "#263131",
      texture: "noise",
      textureStrength: 0.5
    },
    overlay: 0.08,
    cornerRadius: 0,
    font: "serif",
    latinFont: "same",
    webFontSource: "",
    webFontFamily: "",
    indent: false,
    wordBreak: "character",
    fontSize: 24,
    lineHeight: 1.65,
    textColor: "#FFFFFF",
    align: "left",
    padding: 56
  };
  const preset = (id, name, background, overrides = {}) => ({
    id,
    name,
    builtin: true,
    style: {
      ...DEFAULT_STYLE,
      ...overrides,
      background: { ...DEFAULT_STYLE.background, ...background }
    }
  });
  const BUILTIN_PRESETS = [
    preset(
      "builtin-ridi",
      "리디",
      { kind: "gradient", color1: "#211B2D", color2: "#48415F", texture: "stars" },
      { overlay: 0.01, cornerRadius: 0, font: "ridi", fontSize: 24, lineHeight: 1.65, textColor: "#FFFFFF", align: "left", padding: 42 }
    ),
    preset(
      "builtin-charcoal",
      "차콜",
      { kind: "solid", color1: "#414B4B", color2: "#263131", texture: "noise" }
    ),
    preset(
      "builtin-paper",
      "크림",
      { kind: "solid", color1: "#F2EDE2", color2: "#DED4C3", texture: "none" },
      { textColor: "#2C2925", overlay: 0 }
    ),
    preset(
      "builtin-ivory",
      "아이보리",
      { kind: "solid", color1: "#FAF9F5", color2: "#FAF9F5", texture: "none" },
      { textColor: "#2C2925", overlay: 0 }
    ),
    preset(
      "builtin-snow",
      "백설",
      { kind: "solid", color1: "#F7FAFC", color2: "#F7FAFC", texture: "none" },
      { textColor: "#282623", overlay: 0 }
    ),
    preset(
      "builtin-forest",
      "숲",
      { kind: "gradient", color1: "#0F3D3E", color2: "#163020", texture: "noise", textureStrength: 0.2 },
      { overlay: 0.06 }
    ),
    preset(
      "builtin-twilight",
      "황혼",
      { kind: "gradient", color1: "#1E1E20", color2: "#574531", texture: "stars" },
      { textColor: "#FFFFFF", overlay: 0 }
    ),
    preset(
      "builtin-midnight",
      "밤하늘",
      { kind: "gradient", color1: "#020617", color2: "#172554", texture: "stars" },
      { overlay: 0.04 }
    ),
    preset(
      "builtin-rose",
      "장미",
      { kind: "gradient", color1: "#4C1D3D", color2: "#9D174D", texture: "noise", textureStrength: 0.2 },
      { overlay: 0.1, align: "center" }
    )
  ];
  function cloneStyle(style) {
    return {
      ...style,
      background: { ...style.background }
    };
  }
  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }
  function color(value, fallback) {
    return typeof value === "string" && COLOR_PATTERN.test(value) ? value.toUpperCase() : fallback.toUpperCase();
  }
  function normalizeStyle(value, fallback = DEFAULT_STYLE) {
    if (!value || typeof value !== "object") return cloneStyle(fallback);
    const raw = value;
    const rawBackground = raw.background && typeof raw.background === "object" ? raw.background : {};
    const background = rawBackground;
    // Keep saved legacy grain settings usable after removing the sparse texture.
    const texture = rawBackground.texture === "grain" ? "noise" : rawBackground.texture;
    return {
      background: {
        kind: background.kind === "gradient" ? "gradient" : "solid",
        // Older presets have no direction field and used a top-left to bottom-right gradient.
        gradientDirection: GRADIENT_DIRECTION_KEYS.includes(background.gradientDirection) ? background.gradientDirection : fallback.background.gradientDirection ?? "diagonal",
        color1: color(background.color1, fallback.background.color1),
        color2: color(background.color2, fallback.background.color2),
        texture: TEXTURE_KEYS.includes(texture) ? texture : fallback.background.texture,
        textureStrength: clamp(Number.isFinite(background.textureStrength) ? background.textureStrength : fallback.background.textureStrength ?? 0.5, 0, 1)
      },
      overlay: clamp(Number.isFinite(raw.overlay) ? Number(raw.overlay) : fallback.overlay, 0, 0.85),
      cornerRadius: Math.round(
        clamp(Number.isFinite(raw.cornerRadius) ? Number(raw.cornerRadius) : fallback.cornerRadius, 0, MAX_CORNER_RADIUS)
      ),
      font: FONT_KEYS.includes(raw.font) ? raw.font : fallback.font,
      latinFont: LATIN_KEYS.includes(raw.latinFont) ? raw.latinFont : "same",
      webFontSource: typeof raw.webFontSource === "string" ? stripWebFontStyleTag(raw.webFontSource).slice(0, 8000) : fallback.webFontSource,
      webFontFamily: typeof raw.webFontFamily === "string" ? raw.webFontFamily.slice(0, 160) : fallback.webFontFamily,
      indent: typeof raw.indent === "boolean" ? raw.indent : fallback.indent,
      // Styles saved before this option existed always wrapped by word; keep their line breaks.
      wordBreak: WORD_BREAK_KEYS.includes(raw.wordBreak) ? raw.wordBreak : "word",
      fontSize: clamp(Number.isFinite(raw.fontSize) ? Number(raw.fontSize) : fallback.fontSize, 14, 72),
      lineHeight: clamp(Number.isFinite(raw.lineHeight) ? Number(raw.lineHeight) : fallback.lineHeight, 1.1, 2.2),
      textColor: color(raw.textColor, fallback.textColor),
      align: ALIGN_KEYS.includes(raw.align) ? raw.align : fallback.align,
      padding: clamp(Number.isFinite(raw.padding) ? Number(raw.padding) : fallback.padding, 40, 120)
    };
  }
  function normalizePresetName(name) {
    return name.trim().replace(/\s+/g, " ");
  }
  function validatePresetName(name, presets, excludeId) {
    const normalized = normalizePresetName(name);
    if (!normalized) return { ok: false, message: "프리셋 이름을 입력해 주세요." };
    if (Array.from(normalized).length > 40) {
      return { ok: false, message: "프리셋 이름은 40자 이하여야 합니다." };
    }
    const duplicate = presets.some(
      (item) => item.id !== excludeId && item.name.toLocaleLowerCase() === normalized.toLocaleLowerCase()
    );
    if (duplicate) return { ok: false, message: "같은 이름의 프리셋이 이미 있습니다." };
    return { ok: true, name: normalized };
  }
  function createPresetId() {
    try {
      return `preset-${crypto.randomUUID()}`;
    } catch {
      return `preset-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    }
  }
  function createPersistedState(userPresets, lastStyle) {
    return {
      version: 1,
      userPresets: userPresets.map((item) => ({
        id: item.id,
        name: item.name,
        style: cloneStyle(item.style)
      })),
      lastStyle: cloneStyle(lastStyle)
    };
  }
  function parsePersistedState(raw) {
    if (!raw) return createPersistedState([], DEFAULT_STYLE);
    try {
      const value = JSON.parse(raw);
      if (value.version !== 1 || !Array.isArray(value.userPresets)) {
        return createPersistedState([], DEFAULT_STYLE);
      }
      const usedNames = /* @__PURE__ */ new Set();
      const userPresets = [];
      for (const candidate of value.userPresets) {
        if (!candidate || typeof candidate !== "object") continue;
        const nameResult = validatePresetName(String(candidate.name ?? ""), userPresets);
        if (!nameResult.ok) continue;
        const key = nameResult.name.toLocaleLowerCase();
        if (usedNames.has(key)) continue;
        usedNames.add(key);
        userPresets.push({
          id: typeof candidate.id === "string" && candidate.id ? candidate.id : createPresetId(),
          name: nameResult.name,
          style: normalizeStyle(candidate.style)
        });
      }
      return createPersistedState(userPresets, normalizeStyle(value.lastStyle));
    } catch {
      return createPersistedState([], DEFAULT_STYLE);
    }
  }
  function stylesEqual(a, b) {
    return JSON.stringify(normalizeStyle(a)) === JSON.stringify(normalizeStyle(b));
  }
  function serializePresetExport(presets) {
    const bundle = {
      format: "risu-capture-style-presets",
      version: 1,
      presets: presets.map((item) => ({ name: item.name, style: cloneStyle(item.style) }))
    };
    return JSON.stringify(bundle, null, 2);
  }
  function importedName(name, usedNames) {
    const normalized = normalizePresetName(name);
    if (!usedNames.has(normalized.toLocaleLowerCase())) return normalized;
    for (let index = 1; index < 1e4; index += 1) {
      const suffix = index === 1 ? " (가져옴)" : ` (가져옴 ${index})`;
      const baseLength = Math.max(1, 40 - Array.from(suffix).length);
      const candidate = `${Array.from(normalized).slice(0, baseLength).join("")}${suffix}`;
      if (!usedNames.has(candidate.toLocaleLowerCase())) return candidate;
    }
    return `${Array.from(normalized).slice(0, 24).join("")} ${Date.now()}`.slice(0, 40);
  }
  function parsePresetExport(raw, existing) {
    const value = JSON.parse(raw);
    if (value.format !== "risu-capture-style-presets" || value.version !== 1 || !Array.isArray(value.presets)) {
      throw new Error("Log Capture 프리셋 파일 형식이 아닙니다.");
    }
    const presets = existing.map((item) => ({ ...item, style: cloneStyle(item.style) }));
    const usedNames = new Set(presets.map((item) => item.name.toLocaleLowerCase()));
    let imported = 0;
    let skipped = 0;
    for (const candidate of value.presets.slice(0, 100)) {
      if (!candidate || typeof candidate !== "object" || !candidate.style || typeof candidate.style !== "object") {
        skipped += 1;
        continue;
      }
      const validation = validatePresetName(String(candidate.name ?? ""), []);
      if (!validation.ok) {
        skipped += 1;
        continue;
      }
      const name = importedName(validation.name, usedNames);
      usedNames.add(name.toLocaleLowerCase());
      presets.push({ id: createPresetId(), name, style: normalizeStyle(candidate.style) });
      imported += 1;
    }
    skipped += Math.max(0, value.presets.length - 100);
    return { presets, imported, skipped };
  }
  // Same keys as before, so presets saved by earlier site versions keep working.
  const webStorage = {
    async getItem(key) {
      return window.localStorage.getItem(key);
    },
    async setItem(key, value) {
      window.localStorage.setItem(key, value);
    }
  };
  const STORAGE_KEY = "risu_capture_store_v1";
  // The editor theme is independent of exported styles and the editor reset.
  const THEME_KEY = "risu_capture_ui_theme_v1";
  async function loadTheme() {
    try {
      return await webStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  }
  async function loadPersistedState$1() {
    try {
      return parsePersistedState(await webStorage.getItem(STORAGE_KEY));
    } catch {
      return parsePersistedState(null);
    }
  }
  async function savePersistedState(userPresets, lastStyle) {
    const value = createPersistedState(userPresets, lastStyle);
    await webStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  }
  const SERIF_DEFAULT_MIGRATION_KEY = "log_capture_webfont_serif_default_v1";
  async function loadPersistedState() {
    const persisted = await loadPersistedState$1();
    try {
      const migrated = await webStorage.getItem(SERIF_DEFAULT_MIGRATION_KEY);
      if (migrated !== "1") {
        if (persisted.lastStyle.font !== "custom") persisted.lastStyle = { ...persisted.lastStyle, font: "serif" };
        await savePersistedState(persisted.userPresets, persisted.lastStyle);
        await webStorage.setItem(SERIF_DEFAULT_MIGRATION_KEY, "1");
      }
    } catch {
      if (persisted.lastStyle.font !== "custom") persisted.lastStyle = { ...persisted.lastStyle, font: "serif" };
    }
    return persisted;
  }
  const WORKSPACE_DB_NAME = "log_capture_workspace_v1";
  const WORKSPACE_DB_VERSION = 1;
  const PROJECT_STORE = "projects";
  const DRAFT_STORE = "drafts";
  const CURRENT_DRAFT_ID = "current";
  const MAX_PROJECT_BACKUP_BYTES = 100 * 1024 * 1024;
  const WORKSPACE_SNAPSHOT_VERSION = 2;
  // Highlighter pigments. Neighbours in this order stay easy to tell apart, so new speakers take
  // the next free one. The drawn strength is worked out for each background in highlightFill().
  // Key, name, character, sample width and sample outline. Outlines show the real shapes in the list
  // without downloading a single font file.
  const FONT_CHOICES = [
    ["serif", "본명조", "원래 있던 명조/바탕", 494, "M98 -20Q101 -20 103 -19Q106 -19 108 -19Q110 -18 112 -18Q113 -17 113 -16Q113 -14 113 -13Q112 -12 111 -12Q109 -12 107 -12Q104 -12 101 -12Q99 -12 97 -12Q95 -12 89 -12Q84 -12 77 -12Q69 -12 61 -12Q53 -12 46 -12Q39 -12 34 -11Q29 -11 27 -11Q26 -11 24 -11Q21 -10 19 -10Q17 -9 15 -9Q12 -10 9 -12Q6 -13 3 -15Q3 -16 3 -16L4 -18Q7 -17 11 -17Q14 -17 17 -17Q19 -17 23 -17Q28 -17 34 -17Q41 -17 48 -17Q55 -17 63 -17Q70 -17 76 -17Q83 -17 88 -18Q92 -18 94 -18ZM82 -78Q79 -78 74 -78Q69 -78 64 -78Q59 -78 53 -78Q48 -78 44 -78Q40 -78 39 -78Q36 -78 33 -77Q29 -76 27 -75Q24 -77 21 -78Q19 -80 17 -81Q16 -82 16 -83L17 -84Q20 -84 23 -83Q26 -83 29 -83Q30 -83 34 -83Q38 -83 44 -83Q49 -83 55 -83Q61 -84 66 -84Q71 -84 76 -84Q80 -84 82 -84ZM91 -77 81 -78 81 -84 86 -86Q87 -87 88 -86Q89 -86 90 -85Q92 -84 93 -83Q93 -82 93 -81ZM76 -15Q75 -16 75 -16Q75 -16 75 -17Q76 -24 78 -32Q79 -40 79 -48Q80 -56 81 -64Q81 -72 81 -78L87 -80L91 -77Q91 -71 90 -63Q89 -55 88 -47Q86 -39 84 -31Q82 -23 80 -16Q80 -15 78 -15ZM196 -29Q195 -29 191 -29Q187 -29 183 -29Q179 -29 174 -29Q170 -29 167 -29Q163 -29 162 -29Q160 -29 157 -28Q154 -28 152 -27Q149 -28 147 -29Q144 -31 142 -32Q142 -33 142 -33L143 -35Q145 -34 148 -34Q151 -34 154 -34Q155 -34 160 -34Q164 -34 169 -34Q175 -34 180 -34Q186 -34 190 -34Q194 -34 196 -34ZM199 -39Q198 -41 198 -44Q198 -47 198 -50Q198 -54 198 -56V-93Q196 -95 194 -96Q191 -98 188 -99L189 -102Q189 -102 190 -102Q192 -102 195 -102Q198 -101 201 -101Q204 -100 205 -99Q207 -99 207 -97L207 -91V-58Q207 -55 206 -51Q206 -48 205 -45Q205 -41 204 -39ZM211 9 158 9 159 4Q162 4 166 4Q170 4 174 4Q179 4 184 4Q188 4 192 4Q196 4 198 4L201 2Q204 2 207 2Q210 2 212 3Q213 3 213 4Q213 6 213 7Q213 8 212 9Q212 9 212 9Q211 9 211 9ZM158 9Q153 9 151 8Q149 6 149 2V-5H158V2Q158 4 160 4ZM158 -2H149V-10Q148 -11 146 -12Q145 -12 143 -13L143 -15Q143 -16 144 -16Q146 -16 149 -16Q151 -16 154 -15Q157 -15 158 -15L158 -10ZM205 -29 196 -29 196 -34 200 -36Q201 -36 202 -36Q203 -36 204 -35Q206 -34 206 -34Q207 -33 207 -32ZM195 -16Q196 -18 196 -20Q196 -23 196 -25Q196 -28 196 -30L205 -29Q205 -28 205 -25Q204 -22 204 -20Q203 -18 203 -16ZM204 -11 157 -10V-15Q158 -15 162 -15Q166 -15 171 -15Q175 -15 180 -15Q185 -15 188 -15Q192 -15 194 -16L196 -17Q198 -17 200 -17Q201 -17 202 -16L205 -15Q206 -15 206 -14Q206 -13 205 -12Q205 -11 204 -11ZM227 -61 205 -61V-66L215 -66L219 -69Q222 -69 225 -69Q228 -68 229 -68Q231 -68 231 -66Q231 -64 231 -63Q230 -62 230 -62Q229 -61 229 -61Q228 -61 227 -61ZM199 -56Q191 -53 181 -51Q171 -49 161 -47Q152 -46 144 -45Q143 -45 142 -45Q141 -45 140 -45Q137 -45 135 -47Q133 -48 132 -51Q132 -52 132 -53Q132 -55 132 -56V-80H140V-54Q140 -52 142 -52Q148 -52 155 -53Q163 -54 171 -55Q178 -56 186 -58Q193 -59 199 -61ZM140 -66H132V-82Q130 -84 128 -85Q126 -86 123 -86L124 -89Q124 -90 125 -90Q127 -90 130 -90Q132 -89 135 -89Q137 -89 139 -89Q140 -88 140 -86L140 -81ZM322 13Q321 11 321 8Q321 5 321 2Q321 -1 321 -4Q321 -7 321 -9V-93Q319 -95 317 -96Q314 -98 311 -99L312 -102Q312 -102 312 -102Q312 -102 313 -102Q315 -102 318 -102Q321 -101 324 -101Q327 -100 328 -99Q330 -99 330 -97L329 -90V-12Q329 -9 329 -6Q329 -3 329 0Q328 4 328 7Q327 10 327 13ZM258 -16Q256 -16 253 -15Q250 -15 249 -14Q246 -15 242 -17Q239 -19 237 -21Q236 -21 236 -22L237 -24Q240 -23 244 -23Q247 -23 250 -23ZM323 -26Q323 -25 322 -25Q318 -24 311 -23Q305 -21 298 -20Q291 -19 284 -18Q276 -17 270 -17Q263 -16 258 -16L250 -23Q256 -23 263 -23Q270 -24 278 -24Q286 -25 294 -26Q302 -27 309 -27Q316 -28 321 -29Q322 -30 323 -29ZM301 -64Q301 -57 298 -52Q294 -47 289 -44Q283 -41 275 -41Q268 -41 262 -44Q256 -47 252 -52Q249 -57 249 -64Q249 -70 252 -76Q256 -81 262 -84Q268 -87 275 -87Q283 -87 289 -84Q294 -81 298 -76Q301 -70 301 -64ZM293 -64Q293 -69 290 -73Q288 -76 284 -78Q280 -81 275 -81Q270 -81 266 -78Q262 -76 260 -73Q258 -69 258 -64Q258 -59 260 -55Q262 -51 266 -49Q270 -47 275 -47Q280 -47 284 -49Q288 -51 290 -55Q293 -59 293 -64ZM461 -33Q461 -34 461 -36Q461 -38 461 -41Q461 -43 461 -45Q461 -48 461 -50V-93Q459 -95 456 -96Q454 -98 450 -99L451 -102Q452 -102 453 -102Q455 -102 458 -102Q461 -101 464 -101Q466 -100 468 -99Q469 -99 469 -97L469 -91V-52Q469 -49 469 -45Q468 -41 468 -38Q467 -35 466 -33ZM414 -22Q412 -24 408 -25L408 -28Q409 -28 410 -28Q411 -28 414 -28Q416 -28 419 -28Q421 -27 423 -27L423 -22ZM417 12Q417 11 416 9Q416 8 416 6L414 -22L423 -23L424 5Q424 7 423 9Q423 11 422 12ZM468 8 423 9 423 3Q427 3 431 3Q436 3 441 3Q445 3 450 3Q454 3 457 2L460 1Q462 1 463 1Q464 1 465 1L468 3Q469 3 469 4Q469 5 469 6Q468 7 468 8ZM460 -22Q451 -22 441 -22Q431 -22 423 -22V-27Q426 -27 431 -27Q436 -27 441 -27Q446 -27 451 -28Q456 -28 459 -28ZM469 -22 460 -22 459 -28 463 -30Q464 -30 465 -30Q466 -29 467 -29Q469 -28 470 -27Q470 -27 470 -26ZM466 2 459 2 460 -22 469 -22Q468 -16 468 -10Q467 -4 466 2ZM490 -60 467 -59V-65L478 -65L481 -67Q484 -67 487 -67Q490 -67 492 -67Q494 -66 494 -65Q494 -63 493 -62Q493 -61 492 -60Q492 -60 491 -60Q491 -60 490 -60ZM433 -86Q432 -87 430 -88Q428 -90 426 -91L426 -93Q427 -94 427 -94Q427 -94 428 -94Q430 -94 432 -93Q434 -93 437 -93Q439 -92 440 -91Q442 -91 442 -89L441 -85ZM392 -81Q391 -82 389 -83Q387 -84 385 -84L386 -87Q386 -87 386 -88Q386 -88 387 -88Q389 -88 391 -88Q394 -87 396 -87Q399 -87 400 -86Q401 -86 401 -84L401 -79ZM394 -36Q394 -38 393 -40Q393 -42 393 -44L392 -81L401 -80L401 -45Q401 -42 400 -40Q400 -38 399 -36ZM440 -47H433V-86L441 -85L441 -58Q441 -55 441 -52Q440 -49 440 -47ZM434 -66 400 -65V-71L434 -71ZM442 -46Q443 -46 443 -45Q443 -44 443 -43Q442 -42 442 -42Q439 -42 435 -42Q431 -42 426 -42Q421 -42 416 -42Q411 -42 407 -41Q403 -41 400 -41L401 -47L433 -47L438 -47Z"],
    ["ridi", "리디바탕", "또렷한 이북 글씨", 488, "M13 -3C18 -5 22 -6 26 -6H90C96 -6 102 -5 108 -5C109 -7 110 -12 110 -13C110 -15 109 -15 107 -15C106 -15 96 -14 87 -14H82C87 -34 91 -64 91 -76C91 -79 90 -80 88 -80C85 -80 79 -79 76 -79H36C30 -79 24 -79 20 -80C19 -79 18 -77 18 -77C18 -76 18 -75 18 -75C21 -73 24 -71 27 -69C32 -71 34 -71 37 -71H80C79 -54 77 -32 73 -14H25C15 -14 11 -14 3 -15C3 -14 1 -12 1 -11C1 -11 2 -10 2 -10C5 -7 9 -5 13 -3ZM193 -31C196 -31 199 -31 201 -32C201 -32 202 -33 202 -34C202 -38 203 -46 203 -51V-57H224C224 -60 225 -63 225 -64C225 -66 224 -66 223 -66C222 -66 214 -65 209 -65H203V-89C203 -90 203 -90 201 -91C198 -92 190 -94 186 -94C186 -94 185 -94 185 -93C184 -92 183 -90 183 -89C186 -88 190 -87 191 -86C193 -85 193 -84 193 -82V-52C176 -48 150 -45 136 -45V-76C136 -77 135 -78 134 -78C130 -80 124 -81 120 -81C120 -81 119 -81 119 -80C119 -79 118 -78 118 -76C121 -76 123 -75 124 -74C126 -73 126 -72 126 -70V-43C126 -39 127 -36 132 -36C148 -36 174 -40 193 -45ZM150 19H206C207 17 207 13 207 12C207 10 207 10 205 10C204 10 195 11 190 11H155V0H200C201 0 202 -1 202 -2V-24C202 -26 201 -27 199 -27C196 -27 188 -26 185 -26H156C151 -26 145 -26 140 -27C140 -27 138 -25 138 -24C138 -24 139 -23 139 -23C141 -21 144 -19 148 -18C152 -19 155 -19 157 -19H192V-8H151C148 -8 143 -8 141 -8C140 -8 139 -5 139 -3C142 -3 145 -2 145 2V12C145 17 147 19 150 19ZM312 21C314 21 318 21 319 21C320 21 320 20 320 19C321 15 322 6 322 1V-89C322 -90 321 -90 320 -91C316 -92 308 -94 305 -94C304 -94 304 -94 303 -93C303 -92 302 -90 302 -89C305 -88 309 -87 310 -86C311 -84 312 -84 312 -82V-25C293 -21 267 -18 252 -18C243 -18 238 -18 231 -19C230 -18 228 -16 228 -15C228 -14 229 -14 229 -14C232 -11 236 -9 240 -7C243 -8 248 -9 254 -10C262 -11 292 -14 312 -18ZM269 -33C285 -33 296 -43 296 -58C296 -72 285 -82 269 -82C253 -82 242 -72 242 -58C242 -43 253 -33 269 -33ZM269 -41C259 -41 252 -48 252 -58C252 -67 259 -75 269 -75C279 -75 286 -67 286 -58C286 -48 279 -41 269 -41ZM455 -26C457 -26 461 -26 462 -26C463 -26 463 -27 463 -28C464 -32 465 -41 465 -46V-55H484C485 -57 486 -61 486 -62C486 -64 485 -64 484 -64C482 -64 475 -63 470 -63H465V-89C465 -90 464 -90 463 -91C459 -92 451 -94 447 -94C447 -94 446 -94 446 -93C446 -92 445 -90 444 -89C448 -88 451 -87 453 -86C454 -85 455 -84 455 -82ZM390 -33H431C433 -33 435 -34 435 -37V-81C435 -82 434 -83 433 -83C429 -85 425 -86 421 -86C420 -86 420 -85 420 -85C419 -84 418 -82 418 -81C422 -80 425 -79 425 -76V-66H394V-76C394 -78 394 -78 393 -78C389 -80 384 -81 381 -81C380 -81 380 -81 379 -80C379 -79 378 -77 378 -76C382 -75 385 -74 385 -71V-39C385 -35 387 -33 390 -33ZM394 -41V-58H425V-41ZM410 18H460C462 18 463 18 463 15V-17C463 -19 462 -20 460 -20C457 -20 450 -20 447 -20H413C410 -20 404 -21 401 -21C399 -21 399 -17 399 -15C402 -15 405 -13 405 -10V12C405 16 407 18 410 18ZM414 10V-12H454V10Z"],
    ["maru", "마루 부리", "부드럽고 선명함", 499, "M73 -16Q74 -20 76 -27Q78 -34 80 -42Q81 -50 82 -59Q83 -67 84 -73H42Q38 -73 36 -73Q33 -72 32 -72Q30 -72 28 -72Q26 -73 24 -74Q22 -75 20 -75Q19 -76 18 -76Q18 -77 19 -77Q19 -78 19 -79Q19 -79 19 -80Q20 -80 20 -80Q21 -80 23 -80Q25 -80 28 -80Q32 -80 35 -80Q39 -79 42 -79H75Q78 -79 80 -80Q83 -81 84 -81Q86 -81 88 -80Q91 -80 92 -80Q92 -79 93 -79Q93 -78 93 -77Q93 -71 92 -63Q90 -55 89 -46Q87 -38 85 -30Q83 -22 80 -17Q80 -16 79 -16Q78 -16 77 -16Q76 -16 74 -16Q73 -16 73 -16ZM29 -1Q28 -1 26 -1Q24 0 23 0Q21 0 20 1Q18 1 18 1Q17 1 15 0Q13 0 11 -1Q9 -2 7 -2Q5 -3 4 -4Q4 -6 5 -7Q5 -8 6 -8Q8 -8 14 -7Q20 -7 29 -7H90Q92 -7 94 -7Q96 -7 97 -8Q99 -8 101 -8Q102 -9 103 -9Q106 -9 109 -8Q111 -8 112 -7Q112 -6 112 -4Q112 -2 112 -1ZM201 -31H205Q205 -32 206 -34Q206 -36 207 -38Q207 -41 207 -43Q208 -46 208 -48V-52H231Q232 -53 232 -55Q232 -57 231 -58Q230 -59 228 -59Q226 -59 223 -59Q222 -59 221 -59Q219 -59 218 -58Q216 -58 214 -58Q213 -57 211 -57H208L208 -82Q208 -82 208 -83Q208 -84 208 -85Q208 -86 208 -86Q208 -87 208 -88Q208 -89 208 -89Q207 -90 207 -90Q206 -90 204 -91Q202 -92 201 -92Q199 -93 197 -93Q195 -94 194 -94Q193 -94 192 -92Q191 -91 191 -90L198 -85Q198 -85 199 -84Q199 -83 199 -82V-53Q194 -51 185 -50Q177 -49 169 -48Q160 -47 152 -46Q145 -45 140 -45V-72Q140 -74 140 -75Q140 -76 140 -77Q140 -79 139 -79Q139 -80 137 -80Q137 -80 135 -81Q134 -81 132 -81Q131 -81 129 -82Q128 -82 127 -82Q127 -82 126 -81Q126 -81 125 -80Q125 -79 125 -79Q124 -78 124 -78L130 -74Q131 -74 131 -73Q131 -73 131 -72L132 -45Q132 -45 133 -43Q134 -42 135 -41Q136 -39 138 -39Q139 -38 140 -38Q143 -38 148 -38Q153 -38 158 -39Q163 -40 169 -41Q175 -42 180 -43Q186 -44 191 -45Q196 -47 199 -48V-44Q199 -40 200 -37Q200 -33 201 -31ZM163 19H213Q215 18 215 16Q215 14 214 13Q213 12 211 12Q209 12 206 12Q204 12 201 12Q197 13 193 13H163Q162 13 161 13Q160 12 160 10V-2H203Q205 -2 206 -2Q207 -3 207 -4Q207 -5 206 -6Q206 -7 204 -7Q204 -8 204 -8Q204 -9 205 -9Q205 -11 205 -13Q205 -16 206 -18Q206 -20 206 -22Q207 -24 207 -24Q207 -25 206 -26Q206 -26 204 -26Q203 -27 201 -27Q199 -27 198 -27Q198 -27 197 -27Q196 -27 195 -27Q193 -27 192 -26Q191 -26 191 -26H165Q163 -26 160 -26Q157 -27 155 -27Q152 -27 150 -27Q148 -27 147 -27Q147 -27 147 -26Q146 -25 146 -23Q147 -23 148 -22Q149 -21 151 -21Q153 -20 155 -20Q157 -20 158 -20Q159 -20 161 -20Q163 -21 165 -21H197Q197 -17 197 -13Q197 -9 197 -7H159Q158 -7 157 -7Q155 -7 154 -7Q152 -7 151 -7Q150 -8 149 -8Q148 -8 148 -6Q147 -5 147 -4L151 -2Q151 -2 152 -1Q152 -1 152 0V11Q152 16 155 17Q158 19 163 19ZM277 -33Q271 -33 266 -35Q262 -36 258 -39Q255 -43 253 -47Q251 -51 251 -56Q251 -62 253 -66Q255 -70 258 -73Q262 -76 266 -78Q271 -80 277 -80Q283 -80 288 -78Q293 -76 296 -73Q300 -70 302 -66Q303 -62 303 -56Q303 -51 302 -47Q300 -43 296 -39Q293 -36 288 -35Q283 -33 277 -33ZM251 -8Q250 -8 248 -9Q247 -9 245 -10Q243 -10 241 -11Q240 -12 239 -12Q239 -14 239 -15Q240 -16 241 -16Q241 -16 242 -16Q244 -16 245 -16Q247 -16 249 -16Q251 -15 252 -15Q252 -15 253 -15Q254 -15 255 -15Q257 -15 258 -15Q260 -15 261 -15Q267 -16 275 -16Q283 -17 291 -18Q300 -19 308 -20Q316 -21 322 -23V-82Q322 -83 321 -84Q321 -85 320 -85L314 -90Q314 -91 315 -92Q316 -94 317 -94Q317 -94 319 -93Q321 -93 323 -92Q325 -92 327 -91Q328 -90 329 -90Q330 -90 330 -89Q331 -89 331 -88Q331 -87 331 -86Q330 -86 330 -85Q330 -84 330 -83Q330 -82 330 -82L330 5Q330 7 330 10Q330 13 329 15Q329 17 328 19Q328 21 327 22H323Q322 20 322 16Q322 12 322 9V-17Q316 -16 308 -14Q300 -13 291 -12Q283 -11 275 -10Q267 -10 261 -9Q257 -9 255 -9Q253 -8 251 -8ZM277 -39Q281 -39 285 -41Q288 -42 290 -44Q293 -46 294 -49Q296 -53 296 -56Q296 -60 294 -63Q293 -66 290 -69Q288 -71 285 -72Q281 -73 277 -73Q273 -73 270 -72Q266 -71 264 -69Q262 -66 260 -63Q259 -60 259 -56Q259 -53 260 -49Q262 -46 264 -44Q266 -42 270 -41Q273 -39 277 -39ZM470 -19Q469 -20 468 -20Q466 -20 465 -20Q464 -20 463 -19Q462 -19 460 -19H415Q414 -19 414 -18Q414 -18 414 -17Q413 -16 413 -16Q413 -15 413 -15Q413 -14 414 -14Q415 -14 416 -13Q417 -13 417 -13Q418 -12 418 -12L420 12Q420 16 421 18Q421 20 422 22H425Q426 21 426 20Q427 19 427 18H474Q474 17 474 16Q474 16 474 15Q474 14 474 14Q474 13 474 13L469 12L470 10L472 -16Q473 -17 472 -18Q471 -19 470 -19ZM399 -29H403Q403 -29 404 -30Q405 -32 406 -33H442Q443 -33 444 -35Q445 -36 445 -39L446 -79Q446 -80 446 -81Q446 -82 446 -82Q446 -84 444 -84Q443 -85 441 -85Q440 -85 438 -86Q437 -86 436 -86Q435 -86 434 -86Q433 -86 432 -85Q431 -84 431 -83Q432 -82 434 -81Q435 -81 436 -79Q437 -79 437 -78Q437 -78 437 -77V-63H406V-75Q406 -76 406 -77Q406 -78 406 -78Q406 -80 404 -81Q403 -81 402 -81Q400 -81 399 -81Q397 -81 396 -81Q395 -81 394 -81Q393 -81 393 -80Q392 -79 392 -78Q393 -77 395 -77Q396 -76 397 -76Q397 -75 398 -75Q398 -75 398 -74L398 -36Q398 -34 399 -32Q399 -30 399 -29ZM427 12 426 -13H463L462 12ZM467 -23H471Q472 -24 472 -26Q473 -27 473 -30Q474 -32 474 -35Q474 -37 474 -39V-50H497Q498 -51 498 -52Q498 -54 497 -55Q496 -56 494 -57Q492 -57 489 -57Q489 -57 487 -57Q486 -56 484 -56Q483 -56 481 -55Q479 -55 477 -55H474L474 -82Q474 -82 474 -83Q474 -84 474 -85Q474 -86 475 -86Q475 -87 475 -88Q475 -89 474 -89Q474 -90 473 -90Q472 -90 471 -91Q469 -92 467 -92Q465 -93 463 -93Q461 -94 461 -94Q460 -94 459 -92Q458 -91 458 -90L464 -85Q465 -85 465 -84Q466 -83 466 -82V-36Q466 -32 466 -28Q466 -24 467 -23ZM406 -39V-57H437V-39Z"],
    ["gowun", "고운바탕", "가늘고 감성적", 472, "M72 -33Q71 -33 71 -36Q72 -38 73 -42Q73 -47 74 -52Q75 -57 76 -63Q77 -69 78 -74Q78 -79 79 -83Q79 -84 78 -84Q78 -84 77 -84Q77 -84 77 -84Q76 -84 72 -84Q68 -84 64 -83Q60 -83 56 -83Q52 -83 51 -83Q48 -82 43 -82Q39 -82 36 -82Q32 -81 30 -81Q27 -80 26 -81Q25 -81 24 -82Q23 -83 22 -84Q21 -85 20 -85Q20 -86 21 -87Q21 -88 22 -88Q24 -87 28 -87Q31 -87 35 -87Q39 -87 43 -87Q47 -87 50 -87Q53 -87 57 -87Q61 -88 65 -88Q69 -88 73 -89Q77 -89 79 -90Q80 -90 80 -90L88 -87Q88 -87 88 -87Q89 -86 88 -85Q88 -84 87 -82Q86 -79 86 -76Q85 -74 85 -73Q85 -70 84 -65Q83 -61 82 -56Q81 -51 80 -46Q79 -42 78 -40Q76 -33 72 -33ZM14 -14Q12 -13 11 -13Q10 -13 9 -14Q8 -15 7 -16Q6 -17 5 -18Q4 -19 4 -19Q3 -20 4 -21Q5 -22 6 -22Q10 -21 14 -21Q19 -20 25 -20Q32 -20 40 -20Q47 -21 54 -21Q61 -21 66 -21Q72 -21 76 -21Q84 -21 90 -22Q96 -23 99 -24Q100 -25 101 -24Q101 -24 102 -23Q103 -22 104 -20Q104 -19 104 -18Q104 -17 104 -17Q103 -16 102 -16Q97 -16 90 -16Q83 -17 77 -17Q70 -16 62 -16Q53 -16 45 -16Q37 -16 30 -15Q25 -15 21 -15Q17 -14 14 -14ZM153 7Q147 7 145 5Q142 2 142 -3V-9Q142 -11 141 -11Q141 -12 139 -13Q138 -14 137 -15Q136 -15 137 -16Q138 -18 139 -18Q143 -17 148 -17Q150 -16 154 -16Q158 -17 163 -17Q168 -17 172 -17Q177 -17 181 -18Q185 -18 187 -18Q187 -19 187 -21Q187 -23 188 -26Q188 -28 188 -30Q188 -31 188 -31Q187 -31 187 -31L158 -30Q154 -30 151 -29Q148 -29 145 -29Q144 -28 143 -28Q142 -29 141 -29Q141 -30 139 -31Q138 -32 138 -33Q138 -33 138 -34Q139 -35 140 -35Q141 -35 144 -34Q147 -34 150 -34Q153 -34 156 -34Q159 -34 164 -34Q169 -35 173 -35Q178 -35 182 -36Q186 -36 187 -37Q187 -37 187 -37Q188 -37 188 -37Q189 -37 189 -37L195 -35Q196 -35 195 -33Q195 -33 195 -31Q194 -29 194 -27Q193 -24 192 -22Q192 -20 192 -19Q193 -18 194 -17Q196 -17 196 -16Q196 -15 195 -14Q194 -13 193 -13Q192 -13 188 -13Q184 -13 179 -13Q173 -13 168 -13Q162 -13 157 -12Q152 -12 149 -12V-4Q149 0 150 1Q151 2 153 2Q154 2 155 2Q157 2 161 2Q165 2 170 2Q175 2 180 2Q186 1 190 1Q193 0 196 -1Q198 -1 198 -1Q199 -1 200 0Q201 1 201 2Q202 3 202 4Q202 4 201 5Q200 6 200 6Q194 6 189 6Q185 6 179 6Q173 7 166 7Q159 7 153 7ZM129 -47Q126 -47 125 -50Q123 -52 123 -56V-75Q123 -79 122 -82Q121 -85 118 -88Q116 -88 117 -90Q119 -92 121 -91Q123 -91 125 -90Q127 -88 129 -87Q131 -86 130 -85Q130 -83 130 -81Q130 -79 130 -76V-59Q130 -58 130 -58Q130 -56 130 -55Q131 -54 133 -54Q141 -54 148 -55Q156 -56 162 -58Q169 -59 174 -61Q178 -63 181 -64Q183 -65 184 -64Q184 -62 182 -61Q181 -59 176 -58Q172 -56 166 -54Q160 -52 153 -51Q147 -49 140 -48Q134 -47 129 -47ZM189 -42Q188 -42 188 -43Q188 -44 188 -47Q188 -49 188 -52Q188 -54 188 -56V-87Q188 -91 187 -93Q187 -95 186 -96Q184 -98 182 -99Q180 -100 181 -101Q182 -103 184 -103Q186 -103 189 -102Q192 -101 194 -99Q194 -99 195 -98Q195 -98 195 -97Q195 -95 195 -93Q194 -91 194 -88V-69Q201 -69 205 -70Q209 -70 211 -71Q212 -72 213 -71Q213 -71 214 -70Q214 -69 215 -68Q215 -66 215 -65Q215 -65 215 -64Q214 -63 213 -63Q209 -64 204 -64Q200 -64 194 -64V-57Q194 -54 194 -51Q194 -47 193 -45Q192 -42 189 -42ZM258 -49Q251 -48 245 -51Q239 -54 236 -58Q232 -63 232 -70Q232 -76 236 -81Q239 -86 245 -89Q251 -92 258 -92Q265 -92 270 -90Q276 -87 280 -82Q283 -78 283 -71Q283 -65 280 -60Q276 -55 270 -52Q264 -49 258 -49ZM258 -54Q265 -54 271 -59Q276 -63 276 -71Q276 -79 271 -83Q265 -87 258 -87Q250 -86 244 -82Q239 -78 239 -70Q239 -62 244 -58Q250 -54 258 -54ZM304 3Q303 3 303 1Q303 0 302 -2Q302 -5 302 -8Q302 -11 302 -13V-87Q302 -90 302 -92Q301 -94 300 -96Q299 -97 296 -99Q295 -99 295 -100Q295 -101 296 -102Q297 -103 297 -103Q299 -103 301 -102Q303 -101 305 -100Q307 -99 308 -99Q310 -98 310 -96Q309 -94 309 -92Q309 -89 309 -87V-13Q309 -11 309 -9Q309 -6 308 -3Q308 -1 307 1Q306 3 304 3ZM231 -21Q231 -21 230 -22Q229 -22 228 -23Q226 -24 225 -25Q223 -26 223 -27Q222 -28 223 -29Q224 -30 224 -30Q228 -29 231 -29Q234 -29 237 -29Q241 -29 247 -29Q253 -30 260 -30Q267 -31 274 -32Q281 -33 287 -34Q293 -36 297 -37Q297 -37 298 -37Q299 -37 299 -36Q299 -35 298 -34Q297 -33 296 -33Q295 -32 290 -31Q286 -30 280 -29Q274 -28 267 -27Q261 -25 254 -25Q248 -24 243 -24Q238 -23 235 -22Q233 -21 231 -21ZM400 10Q398 11 398 7L396 -17Q396 -21 395 -22Q393 -24 390 -26Q389 -26 390 -28Q390 -29 391 -29Q392 -30 393 -30Q394 -29 396 -29Q399 -28 400 -28Q401 -28 405 -28Q409 -28 413 -28Q418 -28 423 -28Q427 -29 430 -29Q433 -29 436 -29Q438 -30 440 -30Q440 -30 440 -31Q441 -31 442 -31L448 -29Q449 -29 449 -27Q448 -26 448 -23Q447 -20 447 -17Q447 -15 446 -12Q446 -9 446 -6Q445 -3 445 -1Q446 0 447 1Q449 2 449 3Q449 4 448 5Q447 6 447 6Q443 5 437 5Q431 5 424 5Q418 6 413 6Q407 6 403 6Q403 8 402 9Q401 10 400 10ZM379 -42Q377 -41 377 -42Q376 -43 376 -46L375 -75Q375 -78 375 -81Q374 -85 371 -87Q370 -88 370 -89Q372 -91 374 -90Q376 -90 378 -89Q379 -88 381 -87Q383 -85 382 -84Q382 -83 382 -81Q382 -79 382 -77Q382 -77 382 -76Q382 -76 382 -75V-74Q385 -74 389 -74Q393 -74 398 -74Q402 -75 406 -75Q410 -75 412 -75V-79Q412 -79 412 -80Q412 -80 412 -81Q412 -84 411 -87Q411 -90 408 -92Q407 -92 407 -94Q408 -96 411 -95Q413 -95 414 -94Q416 -93 418 -92Q419 -91 419 -89Q419 -85 419 -79L418 -52Q418 -49 418 -46Q417 -44 414 -43Q413 -43 412 -44Q412 -45 412 -47Q410 -47 406 -47Q402 -47 398 -47Q393 -47 389 -47Q385 -47 382 -47Q382 -44 381 -43Q380 -42 379 -42ZM403 1Q404 1 407 1Q409 1 414 1Q418 1 423 1Q428 1 432 0Q437 0 439 0L441 -24Q441 -24 440 -24Q440 -25 439 -25Q439 -25 439 -25Q437 -24 432 -24Q427 -24 422 -24Q416 -24 411 -24Q406 -24 402 -24ZM443 -35Q442 -35 441 -36Q441 -38 441 -40Q441 -43 441 -45Q441 -48 441 -49V-87Q441 -91 440 -93Q440 -95 439 -96Q438 -98 435 -99Q434 -100 434 -101Q435 -103 437 -103Q439 -103 442 -102Q445 -101 447 -99Q447 -99 448 -98Q448 -98 448 -97Q448 -95 448 -93Q448 -91 448 -88V-67Q454 -67 458 -68Q462 -69 464 -70Q465 -70 466 -70Q466 -70 467 -69Q467 -68 468 -66Q469 -65 469 -64Q469 -63 468 -63Q467 -62 467 -62Q462 -63 457 -63Q453 -63 448 -63V-50Q448 -48 447 -46Q447 -43 447 -41Q446 -39 445 -37Q444 -35 443 -35ZM382 -51Q385 -51 389 -51Q393 -51 398 -51Q402 -51 406 -51Q410 -52 412 -52V-70Q410 -70 406 -70Q402 -70 398 -70Q393 -70 389 -70Q385 -70 382 -70Z"],
    ["nanum", "나눔명조", "가늘고 고전적", 489, "M74 -12Q76 -19 78 -28Q80 -37 81 -46Q82 -55 83 -64Q84 -72 84 -79Q80 -79 74 -78Q68 -78 62 -78Q57 -78 51 -78Q46 -77 42 -77Q41 -77 38 -77Q36 -77 33 -77Q30 -76 27 -76Q25 -76 23 -75L19 -83Q23 -82 28 -82Q33 -82 36 -82Q43 -82 51 -82Q58 -82 66 -82Q73 -83 81 -83Q88 -84 93 -85L95 -83Q94 -75 92 -65Q91 -56 88 -46Q86 -37 84 -28Q82 -19 79 -12Q80 -12 80 -12Q81 -12 81 -12Q90 -13 97 -14Q104 -14 111 -15L109 -7Q105 -8 98 -8Q91 -8 83 -8Q80 -8 75 -8Q70 -8 64 -8Q59 -8 53 -7Q47 -7 42 -7Q37 -7 32 -6Q28 -6 26 -6Q21 -6 17 -6Q12 -5 8 -5L5 -13Q10 -12 15 -12Q20 -12 26 -11Q29 -11 35 -11Q41 -11 48 -11Q55 -11 62 -12Q69 -12 74 -12ZM194 -29Q191 -30 186 -30Q182 -30 178 -29Q173 -29 169 -29Q165 -29 162 -29Q160 -29 158 -28Q157 -28 154 -28Q152 -28 150 -28Q147 -27 145 -27L141 -34Q142 -34 144 -34Q146 -33 148 -33Q150 -33 153 -33Q155 -33 157 -33Q161 -33 167 -33Q172 -33 179 -33Q185 -33 191 -33Q197 -34 203 -34Q203 -33 202 -31Q202 -29 202 -26L200 -15Q202 -16 203 -16L202 -10Q196 -11 189 -11Q182 -11 175 -10Q169 -10 164 -10Q159 -10 156 -10Q155 -9 155 -7Q155 -6 155 -5V3Q155 5 156 6Q157 6 160 6Q165 6 171 6Q177 6 184 6Q190 5 197 5Q203 4 208 3L207 10Q200 10 193 10Q186 10 179 10Q172 10 165 11Q159 11 153 11Q150 11 149 10Q148 8 148 5V-3Q148 -5 147 -7Q147 -8 146 -9Q145 -10 143 -11Q142 -12 139 -12L140 -15Q147 -14 154 -14Q161 -14 167 -14Q174 -14 181 -14Q188 -15 193 -15ZM203 -58Q203 -56 203 -53Q203 -50 202 -48Q202 -45 202 -42Q201 -40 201 -39L196 -38Q195 -40 195 -44Q195 -48 195 -52V-58Q190 -56 183 -53Q176 -51 169 -49Q161 -47 154 -46Q147 -44 141 -43Q135 -43 133 -45Q131 -47 131 -52V-74Q131 -76 131 -77Q130 -79 129 -80Q128 -81 125 -82Q123 -82 119 -83L120 -86Q126 -86 131 -85Q136 -85 140 -84Q140 -82 139 -79Q139 -76 139 -74V-54Q139 -52 140 -51Q142 -50 144 -51Q149 -51 155 -52Q162 -53 169 -54Q176 -56 183 -58Q189 -59 195 -61V-86Q195 -90 191 -92Q188 -94 180 -96L182 -99Q188 -99 194 -98Q200 -96 204 -96Q204 -93 203 -91Q203 -88 203 -86V-68Q208 -68 214 -69Q220 -70 227 -71L226 -63Q223 -64 220 -64Q217 -64 214 -64Q211 -64 208 -63Q205 -63 203 -63ZM278 -83Q283 -82 287 -80Q291 -79 294 -76Q297 -73 299 -69Q300 -66 300 -61Q300 -57 298 -53Q296 -49 293 -46Q289 -43 284 -42Q279 -40 274 -40Q268 -40 263 -42Q259 -43 255 -46Q252 -49 250 -53Q248 -57 248 -61Q248 -66 249 -70Q251 -73 255 -76Q258 -79 262 -81Q267 -83 272 -83Q272 -84 271 -85Q270 -86 267 -87L268 -90Q271 -89 274 -89Q276 -88 279 -87Q279 -86 278 -85Q278 -84 278 -83ZM292 -62Q292 -65 291 -69Q289 -72 287 -74Q284 -76 281 -78Q278 -79 274 -79Q270 -79 267 -78Q264 -76 261 -74Q259 -72 258 -69Q256 -65 256 -62Q256 -58 258 -55Q259 -52 261 -50Q264 -48 267 -46Q270 -45 274 -45Q278 -45 281 -46Q285 -48 287 -50Q289 -52 291 -55Q292 -58 292 -62ZM319 -26Q311 -25 303 -23Q295 -22 287 -20Q279 -19 272 -18Q264 -17 258 -17Q257 -17 255 -17Q253 -16 250 -16Q248 -16 245 -16Q243 -15 241 -15L236 -23Q240 -22 245 -22Q249 -21 253 -22Q262 -22 271 -23Q279 -23 288 -24Q296 -26 304 -27Q312 -28 319 -30V-86Q319 -90 315 -92Q311 -94 304 -96L305 -99Q311 -99 317 -98Q323 -96 328 -96Q327 -93 327 -91Q327 -88 327 -86V-20Q327 -16 326 -12Q326 -7 326 -2Q326 2 325 7Q325 11 324 13L320 14Q319 12 319 9Q319 6 319 3Q319 -1 319 -4Q319 -8 319 -11ZM429 -41Q421 -42 413 -41Q404 -41 396 -41Q395 -39 395 -37L390 -36Q390 -38 390 -41Q389 -44 389 -48V-74Q389 -76 389 -77Q389 -79 388 -80Q386 -81 385 -82Q383 -82 380 -83L381 -86Q385 -85 389 -85Q393 -84 398 -83Q398 -81 397 -79Q397 -76 397 -74V-69Q405 -69 412 -70Q420 -70 429 -71V-78Q429 -80 428 -82Q428 -83 426 -84Q425 -85 423 -86Q421 -87 418 -88L419 -91Q424 -90 428 -89Q433 -89 437 -88Q437 -86 437 -83Q436 -81 436 -79V-54Q436 -52 436 -50Q436 -48 436 -46Q435 -43 435 -41Q435 -40 434 -38L429 -37Q429 -38 429 -39Q429 -40 429 -41ZM429 -49V-66Q421 -66 413 -66Q405 -65 397 -65V-53Q397 -51 397 -49Q396 -47 396 -45Q404 -45 412 -46Q421 -46 429 -47ZM464 -53Q464 -51 464 -48Q464 -46 464 -43Q463 -40 463 -38Q463 -35 463 -34L457 -33Q457 -36 457 -39Q456 -43 456 -47V-86Q456 -90 453 -92Q449 -94 442 -96L443 -99Q449 -99 455 -98Q461 -96 466 -96Q465 -93 465 -91Q464 -88 464 -86V-66Q469 -66 475 -67Q481 -67 488 -68L487 -61Q484 -61 481 -61Q478 -61 475 -61Q472 -61 470 -61Q467 -61 464 -61ZM461 2Q462 1 463 1Q464 1 465 1L464 8Q459 7 453 7Q447 7 441 7Q435 7 429 7Q423 7 418 7Q418 10 417 12L413 13Q412 11 412 8Q412 5 411 2L410 -17Q410 -19 409 -21Q409 -22 408 -23Q407 -24 406 -24Q404 -25 402 -26L403 -29Q418 -27 433 -27Q448 -28 464 -29Q464 -26 463 -22Q463 -18 462 -14Q462 -10 462 -6Q461 -2 461 2ZM455 -23Q451 -23 446 -23Q441 -23 436 -23Q431 -23 426 -23Q421 -23 418 -23L418 0V3Q427 3 437 3Q446 3 455 2Z"],
    ["iropke", "이롭게 바탕", "단정한 책 본문", 466, "M88 -73Q86 -57 83 -42Q81 -27 76 -13H99Q101 -13 102 -14Q103 -14 104 -14Q106 -14 106 -12Q106 -10 104 -8Q102 -7 99 -7H19Q16 -7 14 -6Q12 -6 11 -6Q9 -6 7 -7Q5 -8 3 -10Q3 -11 3 -12Q3 -13 3 -14Q3 -14 4 -14Q5 -15 6 -14Q7 -14 11 -13Q14 -13 19 -13H71Q74 -28 75 -44Q77 -59 78 -75H33Q30 -75 28 -75Q26 -74 24 -74Q23 -74 21 -75Q19 -76 17 -79Q16 -79 16 -80Q16 -81 17 -82Q17 -82 18 -83Q18 -83 19 -83Q21 -82 24 -82Q28 -82 33 -82H74Q78 -82 80 -82Q82 -82 83 -82Q85 -82 86 -81Q88 -80 88 -79Q88 -78 88 -76Q88 -75 88 -73ZM191 -29Q193 -29 194 -28Q196 -26 196 -25Q196 -24 196 -23Q195 -22 195 -19V-6Q195 -5 194 -3Q193 -1 191 -1H144V10Q144 13 147 13H194Q195 13 197 12Q198 12 199 12Q199 12 200 13Q201 14 201 14Q201 15 200 16Q199 17 198 18Q197 18 196 19Q195 19 194 19H144Q140 19 138 17Q136 15 136 11V2Q136 -1 135 -2Q135 -3 131 -3Q130 -3 130 -4Q129 -5 129 -6Q129 -7 130 -7Q131 -8 131 -8H187V-22H147Q144 -22 142 -21Q140 -21 139 -21Q137 -21 135 -22Q134 -23 132 -25Q131 -26 131 -27Q131 -28 131 -28Q132 -29 132 -29Q133 -29 134 -29Q135 -28 139 -28Q142 -28 147 -28H183Q186 -28 188 -28Q190 -29 191 -29ZM196 -67H209Q210 -67 211 -68Q212 -68 213 -68Q214 -68 214 -67Q215 -66 215 -66Q215 -65 214 -64Q214 -63 213 -63Q212 -62 211 -61Q210 -61 209 -61H196V-42Q196 -39 195 -36Q194 -33 191 -33Q190 -33 189 -35Q188 -36 188 -39V-51Q171 -46 156 -44Q142 -41 128 -41Q124 -41 122 -43Q120 -46 120 -49V-74Q120 -76 119 -77Q119 -78 118 -79Q117 -80 116 -80Q115 -81 112 -81Q111 -81 111 -82Q111 -83 111 -84Q111 -85 112 -85Q113 -86 114 -86L126 -84Q128 -84 128 -83Q128 -82 128 -82Q128 -81 128 -80Q128 -78 128 -76V-51Q128 -48 131 -48Q143 -48 157 -50Q171 -52 188 -56V-81Q188 -85 186 -87Q184 -89 179 -90Q179 -90 178 -91Q178 -92 178 -92Q179 -93 179 -94Q180 -94 181 -94L194 -92Q196 -92 196 -91Q197 -90 197 -90Q197 -89 196 -87Q196 -86 196 -83ZM233 -61Q233 -68 235 -73Q237 -78 241 -81Q244 -84 249 -85Q254 -86 260 -86Q265 -86 270 -85Q275 -84 279 -81Q282 -78 285 -73Q287 -68 287 -61Q287 -55 285 -50Q282 -45 279 -42Q275 -40 270 -38Q265 -37 260 -37Q254 -37 249 -38Q244 -40 241 -42Q237 -45 235 -50Q233 -55 233 -61ZM239 -15Q254 -15 270 -16Q287 -17 302 -18V-81Q302 -85 300 -87Q298 -89 293 -90Q293 -90 292 -91Q292 -92 292 -92Q293 -93 293 -94Q294 -94 295 -94L308 -92Q310 -92 310 -91Q311 -90 311 -90Q311 -89 310 -87Q310 -86 310 -83V6Q310 10 309 13Q308 15 305 15Q304 15 303 14Q302 12 302 9V-13Q287 -11 271 -9Q255 -8 239 -8Q236 -8 234 -8Q232 -7 230 -7Q229 -7 227 -8Q225 -9 223 -12Q222 -12 222 -13Q222 -14 223 -15Q223 -15 224 -16Q224 -16 225 -15Q227 -15 230 -15Q234 -15 239 -15ZM241 -61Q241 -56 243 -53Q244 -49 247 -47Q249 -45 253 -44Q256 -43 260 -43Q263 -43 267 -44Q270 -45 273 -47Q275 -49 277 -53Q278 -56 278 -61Q278 -66 277 -70Q275 -74 273 -76Q270 -78 267 -79Q263 -80 260 -80Q256 -80 253 -79Q249 -78 247 -76Q244 -74 243 -70Q241 -66 241 -61ZM394 19Q390 19 388 17Q386 15 386 11V-9Q386 -12 385 -13Q384 -15 381 -15Q380 -15 380 -16Q379 -17 379 -18Q380 -19 380 -19Q381 -20 381 -20H434Q437 -20 438 -20Q439 -21 441 -21Q442 -21 444 -19Q445 -18 445 -17Q445 -16 445 -15Q445 -13 445 -11V14Q445 16 444 18Q442 19 440 19ZM375 -34Q371 -34 369 -37Q367 -39 367 -43V-72Q367 -73 367 -75Q366 -76 366 -77Q365 -77 363 -78Q362 -78 360 -79Q359 -79 358 -80Q358 -81 358 -82Q358 -82 359 -83Q360 -84 361 -83L373 -82Q375 -82 375 -81Q376 -80 376 -79Q376 -79 375 -77Q375 -76 375 -74V-64H409V-73Q409 -75 408 -76Q408 -78 407 -78Q406 -79 405 -80Q403 -80 401 -81Q400 -81 400 -82Q400 -83 400 -84Q400 -84 401 -85Q401 -85 402 -85L415 -84Q417 -84 417 -83Q417 -82 417 -81Q417 -80 417 -79Q417 -78 417 -75V-39Q417 -38 415 -36Q414 -34 412 -34ZM394 10Q394 13 397 13H437V-13H394ZM446 -61H458Q460 -61 461 -62Q462 -62 463 -62Q463 -62 464 -61Q465 -60 465 -60Q465 -59 464 -58Q463 -57 463 -57Q462 -56 460 -55Q459 -55 458 -55H446V-35Q446 -32 445 -29Q443 -26 441 -26Q439 -26 438 -27Q438 -29 438 -32V-81Q438 -85 436 -87Q434 -89 429 -90Q428 -90 428 -91Q428 -92 428 -92Q428 -93 429 -94Q429 -94 430 -94L444 -92Q446 -92 446 -91Q446 -90 446 -90Q446 -89 446 -87Q446 -86 446 -83ZM409 -41V-58H375V-44Q375 -41 378 -41Z"],
    ["sans", "고딕", "깔끔한 고딕", 468, "M17 -88H87V-80H17ZM6 -15H104V-6H6ZM81 -88H91V-77Q91 -70 91 -62Q91 -54 90 -45Q89 -36 87 -24L77 -25Q79 -36 80 -45Q81 -55 81 -62Q81 -70 81 -77ZM191 -99H201V-45H191ZM198 -77H217V-68H198ZM122 -94H132V-53H122ZM122 -58H130Q142 -58 154 -59Q166 -60 180 -63L181 -54Q167 -52 155 -51Q142 -50 130 -50H122ZM132 -39H201V-13H142V4H132V-20H191V-31H132ZM132 0H204V8H132ZM262 -91Q270 -91 277 -88Q284 -85 287 -79Q291 -73 291 -66Q291 -58 287 -52Q284 -47 277 -43Q270 -40 262 -40Q254 -40 247 -43Q240 -47 237 -52Q233 -58 233 -66Q233 -73 237 -79Q240 -85 247 -88Q254 -91 262 -91ZM262 -83Q256 -83 252 -81Q248 -78 245 -75Q243 -71 243 -66Q243 -61 245 -57Q248 -53 252 -51Q256 -49 262 -49Q268 -49 272 -51Q276 -53 279 -57Q281 -61 281 -66Q281 -71 279 -75Q276 -78 272 -81Q268 -83 262 -83ZM305 -99H315V9H305ZM229 -14 227 -23Q237 -23 249 -23Q261 -23 274 -24Q286 -25 298 -26L299 -19Q287 -17 274 -16Q262 -15 250 -15Q238 -14 229 -14ZM380 -31H448V8H380ZM438 -23H390V0H438ZM438 -99H448V-37H438ZM446 -73H464V-65H446ZM369 -94H378V-77H409V-94H419V-43H369ZM378 -69V-52H409V-69Z"],
    ["rounded", "둥근 고딕", "귀엽고 둥글게", 428, "M18 -70Q15 -70 13 -71Q10 -72 9 -74Q8 -76 8 -79Q8 -82 10 -84Q11 -85 13 -86Q15 -86 17 -86Q19 -86 21 -86Q23 -86 25 -86H29Q30 -87 31 -86Q32 -86 33 -86Q34 -86 37 -86Q41 -86 45 -86Q49 -86 53 -86Q56 -86 57 -86Q59 -86 61 -86Q63 -86 64 -86Q66 -86 69 -86Q71 -86 73 -86Q75 -85 77 -84Q78 -82 79 -80Q80 -77 80 -74Q81 -70 81 -66Q80 -64 80 -62Q81 -60 81 -57Q81 -56 81 -55Q81 -53 81 -52Q81 -51 81 -49Q81 -47 81 -45Q81 -43 81 -41Q81 -39 80 -37Q80 -36 80 -34Q80 -32 79 -30Q78 -29 77 -28Q76 -27 75 -27Q74 -27 73 -27Q71 -27 70 -27Q67 -28 66 -30Q64 -32 64 -35Q64 -36 64 -38Q64 -40 64 -43Q64 -45 64 -47Q64 -49 64 -50Q63 -54 63 -57Q63 -60 63 -64Q63 -65 63 -66Q63 -67 63 -68Q63 -69 62 -69Q61 -70 60 -70Q60 -70 59 -70Q58 -70 57 -70Q56 -70 55 -70Q54 -70 53 -70H27Q26 -70 25 -70Q24 -70 23 -70Q22 -70 20 -70Q19 -70 18 -70ZM13 -4Q11 -4 9 -4Q7 -5 6 -6Q4 -6 3 -8Q2 -9 2 -12Q2 -14 4 -16Q5 -17 6 -17Q8 -18 9 -18Q10 -18 11 -18Q12 -18 13 -18L78 -18Q81 -18 84 -18Q87 -18 89 -16Q91 -14 91 -11Q91 -9 90 -8Q89 -6 87 -6Q85 -5 82 -5Q80 -4 77 -4Q68 -4 60 -4Q51 -4 43 -4Q35 -4 26 -4Q18 -4 13 -4ZM102 -51Q99 -54 99 -58Q99 -59 99 -63Q99 -67 99 -71Q99 -75 99 -79Q99 -83 99 -84Q99 -87 101 -90Q102 -91 103 -92Q105 -93 107 -94Q108 -94 109 -94Q110 -94 111 -93Q111 -93 112 -92Q113 -92 113 -91Q114 -89 115 -87Q115 -86 116 -84Q116 -82 116 -79Q115 -77 115 -74Q115 -71 115 -69Q115 -66 115 -64Q115 -63 116 -62Q117 -61 117 -61Q118 -61 121 -61Q124 -61 127 -61Q131 -61 135 -61Q139 -61 141 -61Q143 -61 145 -61Q148 -61 150 -60Q151 -58 151 -57Q152 -55 152 -53Q151 -52 151 -50Q150 -49 148 -48Q147 -48 145 -47Q144 -47 142 -47H112Q110 -47 108 -47Q107 -47 106 -48Q105 -48 104 -49Q103 -50 102 -51ZM176 -37Q178 -36 179 -34Q179 -32 179 -30V-21Q179 -17 178 -15Q176 -12 173 -12Q172 -12 171 -12Q170 -12 170 -12H115V-7H174Q175 -7 176 -7Q176 -6 177 -6Q178 -6 179 -4Q179 -3 179 -2Q179 -1 179 1Q179 2 178 3Q177 4 174 4Q172 5 171 5H117H112Q111 5 109 4Q108 4 107 4Q103 4 102 2Q100 0 100 -3L100 -12Q100 -13 100 -14Q100 -15 100 -16Q100 -18 101 -20Q103 -21 105 -22Q107 -22 110 -22Q116 -22 122 -22Q127 -22 133 -22H160H165V-27H147H119H108H106Q105 -27 103 -28Q102 -29 101 -31Q101 -32 101 -34Q101 -35 102 -36Q103 -38 104 -38Q106 -39 107 -39Q109 -39 110 -39Q112 -39 113 -39H114H167Q173 -39 176 -37ZM193 -73Q193 -72 193 -71Q193 -71 193 -70Q193 -68 192 -67Q191 -64 188 -64Q187 -64 185 -64Q184 -64 182 -63H180V-59Q180 -58 180 -56Q180 -55 180 -54Q179 -50 178 -48Q176 -45 173 -45Q169 -45 167 -48Q166 -50 165 -54Q165 -54 165 -55Q165 -57 165 -59Q165 -61 165 -63Q165 -66 165 -68V-82Q165 -83 165 -84Q165 -84 165 -85Q165 -89 168 -92Q170 -94 174 -94Q176 -94 177 -93Q178 -92 179 -90Q180 -89 180 -87Q180 -86 180 -84V-79V-77H181Q181 -77 182 -77Q183 -77 184 -77Q184 -77 185 -77Q186 -77 186 -77Q187 -76 188 -76Q188 -76 188 -76Q191 -76 192 -75Q193 -74 193 -73ZM207 -41Q203 -45 201 -51Q199 -54 199 -57Q199 -60 199 -63Q199 -66 199 -68Q200 -71 201 -74Q202 -76 203 -79Q205 -81 207 -82Q208 -84 211 -86Q213 -87 215 -88Q218 -90 221 -90Q223 -91 227 -91Q229 -91 231 -91Q232 -91 233 -90Q234 -90 235 -90Q235 -90 236 -90Q237 -90 237 -90Q238 -90 238 -89Q239 -89 239 -89Q240 -89 242 -88Q243 -88 244 -87Q246 -86 248 -85Q249 -85 250 -84Q251 -83 251 -82Q254 -80 255 -78Q256 -77 256 -75Q257 -74 257 -73Q257 -71 258 -70Q258 -69 258 -67Q258 -66 258 -65Q258 -63 258 -62Q258 -61 258 -60Q258 -59 258 -58Q258 -57 258 -57Q258 -56 257 -55Q256 -50 254 -46Q253 -44 251 -43Q250 -41 248 -40Q246 -39 244 -38Q243 -37 241 -37Q240 -36 238 -36Q236 -36 235 -35Q234 -35 234 -35Q233 -35 232 -35Q232 -35 231 -35Q231 -35 230 -35H228Q228 -35 227 -35Q227 -35 226 -35Q225 -35 224 -35Q224 -35 223 -35Q222 -35 221 -36Q220 -36 220 -36Q216 -36 213 -38Q212 -38 210 -39Q209 -40 207 -41ZM285 -69Q285 -67 285 -64Q285 -62 285 -59V-40Q285 -37 285 -34Q285 -32 285 -30V-16Q285 -14 285 -12Q285 -10 285 -9Q285 -8 285 -6Q285 -5 285 -4Q285 -3 284 -1Q284 -1 283 0Q283 0 283 1Q282 1 282 2Q281 2 280 2Q279 3 278 3Q276 4 275 3Q273 3 272 2Q271 1 270 -1Q270 -1 270 -2Q269 -3 269 -4Q269 -4 269 -5Q269 -6 269 -6V-7L269 -78Q269 -80 269 -81Q269 -83 269 -85Q269 -88 271 -90Q273 -91 274 -92Q275 -92 275 -92Q276 -92 277 -92Q278 -92 279 -92Q280 -92 281 -91Q283 -90 283 -88Q284 -87 284 -85Q285 -84 285 -83Q285 -81 285 -80Q285 -78 285 -77ZM258 -22Q260 -21 261 -20Q262 -19 263 -18Q264 -17 264 -15Q264 -13 262 -12Q261 -10 260 -10Q259 -9 259 -9Q258 -9 257 -9Q257 -9 256 -9Q255 -9 255 -9H243Q241 -9 239 -9Q237 -9 235 -9H227Q224 -9 223 -9Q221 -9 219 -9H207Q206 -9 204 -9Q203 -9 202 -9Q202 -10 201 -10Q201 -10 200 -10Q199 -11 198 -11Q197 -12 197 -13Q196 -14 196 -16Q196 -18 198 -20Q199 -21 200 -21Q201 -22 202 -22Q202 -22 203 -22Q204 -22 204 -22Q205 -22 205 -22H251Q252 -22 253 -22Q254 -22 255 -22Q256 -22 257 -22Q258 -22 258 -22ZM215 -65Q214 -63 215 -60Q215 -57 216 -55Q219 -52 223 -50Q225 -49 227 -49Q228 -49 230 -49Q231 -49 232 -49Q233 -49 234 -49Q234 -49 235 -50Q236 -50 237 -50Q239 -51 241 -54Q242 -55 242 -56Q242 -58 243 -59Q243 -61 243 -63Q243 -65 242 -67Q242 -67 242 -68Q241 -69 241 -70Q240 -70 240 -70Q240 -71 239 -71Q239 -72 238 -73Q237 -73 236 -74Q236 -74 235 -74Q234 -74 234 -75Q231 -75 228 -75Q226 -75 225 -75Q223 -75 222 -74Q220 -74 219 -73Q218 -72 217 -71Q216 -70 216 -68Q215 -67 215 -65ZM338 2Q338 2 337 2Q336 1 336 -1Q335 -3 335 -4Q335 -6 335 -8Q335 -11 335 -13Q335 -16 335 -19Q335 -22 335 -25Q336 -27 337 -28Q337 -29 339 -30Q343 -31 346 -31H402Q405 -31 407 -31Q410 -30 412 -29Q414 -28 415 -26Q416 -24 416 -22Q416 -20 416 -17Q416 -14 416 -11Q416 -9 416 -6Q415 -3 415 -1Q414 0 414 1Q414 2 412 3Q411 3 409 3Q408 3 407 3L344 3Q343 3 341 3Q339 3 338 2ZM384 -45Q384 -44 384 -43Q383 -41 382 -40Q381 -40 380 -39Q379 -38 378 -38Q375 -38 372 -38Q370 -38 367 -38Q361 -38 354 -38Q348 -38 341 -39Q339 -39 338 -40Q337 -41 336 -43Q335 -45 335 -47Q335 -49 335 -50Q335 -53 335 -56Q335 -59 334 -62Q334 -66 334 -69Q334 -72 335 -75Q335 -76 335 -78Q335 -80 335 -81Q335 -83 335 -85Q335 -87 336 -88Q337 -90 339 -91Q340 -92 342 -92Q343 -92 345 -91Q347 -91 348 -89Q350 -86 350 -82Q350 -77 350 -74H365H367H371Q371 -76 371 -78Q371 -80 371 -83Q371 -85 371 -87Q372 -90 374 -91Q375 -92 378 -92Q380 -92 381 -91Q382 -90 383 -88Q384 -86 384 -84Q384 -82 384 -80ZM414 -82Q414 -82 414 -80Q414 -79 414 -77Q414 -75 414 -73Q414 -71 414 -70Q415 -70 416 -70Q417 -70 419 -70Q420 -69 422 -69Q423 -69 424 -69Q426 -69 427 -68Q428 -67 428 -66Q429 -64 429 -62Q429 -61 428 -60Q426 -57 423 -57Q421 -57 417 -56H414V-47Q414 -46 414 -44Q414 -43 413 -42Q412 -40 411 -39Q409 -38 407 -38Q405 -38 404 -39Q402 -39 402 -41Q401 -42 401 -43Q400 -44 400 -44Q400 -45 400 -45V-83Q400 -84 400 -86Q400 -88 401 -90Q402 -92 406 -93Q410 -93 412 -91Q413 -90 413 -89Q414 -88 414 -87Q414 -86 414 -84Q414 -83 414 -82ZM349 -12Q349 -11 349 -11Q349 -10 350 -10Q350 -10 350 -10Q351 -10 351 -10Q352 -10 353 -10H390Q392 -10 394 -9Q395 -9 396 -9Q398 -9 399 -10Q400 -10 401 -10Q401 -11 401 -12Q401 -13 401 -14Q401 -15 400 -16Q399 -17 398 -17Q396 -17 395 -17H362Q359 -18 357 -17Q354 -17 352 -17Q351 -17 350 -17Q350 -17 349 -16Q349 -15 349 -14Q349 -14 349 -13Q349 -13 349 -12Q349 -12 349 -12ZM371 -53Q371 -53 371 -54Q371 -54 371 -55Q371 -56 371 -58Q371 -59 371 -60V-63H359Q357 -63 355 -63Q354 -63 352 -63Q350 -63 349 -63Q349 -60 349 -58Q349 -57 350 -54Q350 -53 350 -53Q350 -52 351 -52Q352 -52 354 -52Q355 -52 357 -52H371Z"],
    ["mono", "고정폭", "타자기 느낌", 540, "M24 -85H88Q91 -85 93 -84Q94 -83 95 -82Q96 -81 97 -79Q97 -78 97 -75Q97 -72 97 -67Q97 -62 97 -56Q96 -50 96 -44Q95 -37 94 -31Q94 -25 93 -19Q92 -14 92 -9H111Q112 -9 112 -9Q113 -9 113 -8V-4Q113 -3 112 -3Q112 -2 111 -2H9Q8 -2 8 -3Q7 -3 7 -4V-8Q7 -9 8 -9Q8 -9 9 -9H84Q84 -12 85 -18Q86 -23 87 -29Q87 -35 88 -42Q88 -48 89 -55Q89 -61 89 -66Q89 -72 89 -75Q89 -77 88 -77Q88 -77 86 -77H24Q23 -77 23 -78Q22 -78 22 -79V-83Q22 -84 23 -84Q23 -85 24 -85ZM219 16Q219 16 218 17Q218 17 217 17H157Q151 17 149 15Q148 13 148 8V-1Q148 -6 150 -8Q152 -10 157 -10H205Q207 -10 207 -10Q208 -11 208 -12V-19Q208 -21 207 -21Q207 -22 205 -22H149Q148 -22 148 -22Q147 -23 147 -23V-28Q147 -28 148 -29Q148 -29 149 -29H207Q210 -29 211 -28Q213 -28 214 -27Q215 -26 216 -24Q216 -23 216 -20V-11Q216 -6 214 -4Q212 -3 207 -3H158Q157 -3 156 -2Q156 -2 156 0V7Q156 9 156 10Q157 10 159 10H217Q218 10 218 11Q219 11 219 12ZM149 -49Q161 -49 173 -50Q185 -51 197 -53Q199 -54 199 -52L200 -48Q200 -47 198 -46Q193 -45 187 -44Q181 -43 174 -43Q167 -42 160 -42Q153 -42 148 -42Q142 -42 140 -45Q138 -47 138 -52V-89Q138 -91 140 -91H145Q146 -91 146 -89V-53Q146 -51 147 -50Q148 -50 149 -49ZM214 -36H209Q208 -36 208 -38V-92Q208 -94 209 -94H214Q216 -94 216 -92V-68H233Q233 -68 234 -68Q234 -67 234 -67V-63Q234 -62 234 -62Q233 -61 233 -61H216V-38Q216 -36 214 -36ZM339 17H334Q332 17 332 15V-92Q332 -94 334 -94H339Q340 -94 340 -92V15Q340 17 339 17ZM313 -60Q313 -54 311 -49Q309 -44 305 -40Q301 -37 296 -35Q290 -33 284 -33Q278 -33 273 -35Q268 -37 264 -40Q260 -44 258 -49Q256 -54 256 -60Q256 -66 258 -71Q260 -76 264 -80Q268 -83 273 -85Q278 -87 284 -87Q290 -87 295 -85Q300 -83 304 -80Q308 -76 310 -71Q313 -66 313 -60ZM304 -60Q304 -65 303 -69Q301 -72 298 -75Q296 -77 292 -78Q288 -80 284 -80Q280 -80 276 -78Q273 -77 270 -75Q267 -72 266 -68Q264 -65 264 -60Q264 -51 270 -45Q275 -40 284 -40Q288 -40 292 -41Q296 -43 298 -45Q301 -48 303 -51Q304 -55 304 -60ZM324 -20Q325 -20 325 -20Q326 -20 326 -19L327 -15Q327 -14 325 -13Q321 -12 316 -12Q312 -11 307 -11Q302 -10 297 -9Q292 -9 287 -9Q283 -8 278 -8Q273 -8 268 -8Q263 -8 258 -8Q254 -7 251 -8Q250 -8 249 -8Q249 -9 249 -9V-13Q249 -14 249 -14Q250 -15 251 -15Q254 -15 259 -15Q264 -15 269 -15Q274 -15 279 -15Q283 -15 287 -16Q291 -16 296 -16Q301 -17 306 -18Q312 -18 316 -19Q321 -19 324 -20ZM447 -15Q447 -20 449 -22Q451 -24 457 -24H507Q510 -24 512 -24Q513 -23 514 -22Q515 -21 516 -20Q516 -18 516 -15V7Q516 12 514 14Q512 16 507 16H457Q454 16 452 15Q450 15 449 14Q448 13 448 11Q447 10 447 7ZM445 -37Q442 -37 441 -37Q439 -38 438 -39Q437 -40 437 -41Q436 -43 436 -45V-89Q436 -89 437 -90Q437 -90 438 -90H443Q444 -90 444 -90Q444 -89 444 -89V-70H480V-89Q480 -89 480 -90Q480 -90 481 -90H486Q487 -90 487 -90Q488 -89 488 -89V-45Q488 -40 486 -39Q484 -37 479 -37ZM459 -17Q457 -17 456 -16Q456 -15 456 -14V6Q456 7 456 8Q457 9 459 9H505Q507 9 507 8Q508 7 508 6V-14Q508 -15 507 -16Q507 -17 505 -17ZM444 -63V-47Q444 -45 445 -45Q446 -44 447 -44H477Q478 -44 479 -45Q480 -45 480 -47V-63ZM514 -31H509Q508 -31 508 -32V-92Q508 -94 509 -94H514Q516 -94 516 -92V-63H533Q533 -63 534 -63Q534 -62 534 -62V-58Q534 -57 534 -57Q533 -56 533 -56H516V-32Q516 -31 514 -31Z"],
    ["custom", "사용자 웹폰트", "CSS 주소로 직접 추가"]
  ];
  const LATIN_CHOICES = [
    ["same", "한글 글꼴과 같게", "바꾸지 않음"],
    ["garamond", "EB Garamond", "고전 소설", 317, "M26 1Q24 1 23 0Q21 0 21 -1Q21 -2 23 -2Q24 -3 26 -3Q31 -4 34 -7Q37 -10 37 -15V-36Q37 -39 36 -42Q34 -45 34 -46L17 -73Q16 -75 14 -78Q12 -81 9 -84Q7 -86 5 -87Q2 -88 1 -88Q0 -89 0 -90Q0 -91 1 -91Q2 -92 4 -92Q7 -92 12 -91Q16 -91 20 -91Q24 -91 27 -91Q29 -92 32 -92Q34 -92 35 -91Q36 -91 36 -90Q36 -89 35 -88Q34 -88 31 -87Q29 -87 28 -86Q27 -85 27 -84Q27 -82 29 -79L41 -55Q44 -49 45 -49Q46 -49 47 -51Q48 -52 50 -55Q53 -60 56 -64Q58 -69 62 -75Q63 -77 64 -79Q64 -81 64 -82Q64 -85 62 -86Q61 -87 59 -87Q57 -87 56 -88Q54 -89 54 -90Q54 -91 55 -91Q56 -91 58 -91Q61 -91 63 -91Q65 -91 69 -91Q73 -91 77 -91Q81 -92 83 -92Q85 -92 86 -91Q87 -91 87 -90Q87 -89 85 -88Q83 -87 80 -87Q76 -86 74 -83Q71 -80 67 -74Q65 -69 63 -67Q61 -64 59 -61Q58 -59 56 -56Q54 -53 52 -49Q50 -46 49 -44Q49 -43 48 -41Q48 -39 48 -37V-15Q48 -10 51 -7Q54 -4 59 -3Q62 -3 63 -2Q64 -2 64 -1Q64 0 63 0Q62 1 60 1Q56 1 54 0Q51 0 49 0Q47 0 44 0Q40 0 37 0Q35 0 32 0Q29 1 26 1ZM114 2Q106 2 100 -2Q94 -5 90 -12Q86 -18 86 -26Q86 -32 88 -38Q91 -43 95 -48Q99 -53 105 -55Q110 -58 117 -58Q125 -58 131 -54Q138 -50 142 -44Q146 -37 146 -30Q146 -22 142 -14Q139 -7 132 -3Q125 2 114 2ZM117 -2Q122 -2 126 -4Q129 -6 131 -10Q133 -13 134 -18Q134 -22 134 -27Q134 -33 132 -40Q129 -46 125 -50Q120 -54 114 -54Q111 -54 108 -53Q105 -51 102 -48Q99 -45 98 -40Q98 -35 98 -29Q98 -23 100 -16Q103 -10 107 -6Q111 -2 117 -2ZM202 3Q201 3 201 2Q201 0 201 -3Q202 -5 202 -7Q202 -7 202 -8Q202 -8 202 -8Q196 -3 191 0Q185 2 179 2Q174 2 170 0Q167 -2 165 -6Q163 -9 163 -15V-43Q163 -46 161 -48Q160 -50 157 -51Q156 -52 155 -52Q155 -52 155 -53Q155 -55 155 -55Q156 -56 157 -56Q162 -56 164 -57Q167 -57 171 -58Q171 -58 171 -58Q172 -58 172 -58Q173 -58 173 -56Q173 -53 173 -51Q172 -49 172 -45V-18Q172 -15 174 -12Q176 -9 179 -7Q181 -5 184 -5Q188 -5 191 -6Q193 -6 196 -8Q198 -9 200 -12Q202 -14 202 -19V-44Q202 -47 201 -49Q199 -50 197 -51Q194 -51 193 -51Q192 -51 191 -52Q190 -52 190 -54Q190 -55 191 -55Q192 -56 193 -56Q197 -56 200 -56Q203 -56 205 -57Q208 -57 210 -58Q210 -58 211 -58Q211 -58 212 -58Q213 -58 213 -57Q213 -57 213 -56Q213 -56 213 -55Q213 -55 213 -53Q213 -51 212 -49Q212 -47 212 -46V-13Q212 -10 213 -8Q214 -6 215 -6Q216 -6 218 -7Q220 -7 221 -7Q222 -7 223 -6Q223 -6 223 -5Q223 -4 223 -3Q222 -3 221 -3Q216 -2 212 -1Q208 1 205 2Q204 2 204 2Q203 3 202 3ZM232 0Q230 0 229 0Q229 0 229 -1Q229 -2 230 -3Q230 -3 232 -3Q235 -4 236 -5Q237 -7 237 -9V-39Q237 -43 236 -45Q235 -48 232 -49Q231 -49 231 -50Q230 -50 230 -51Q230 -52 231 -53Q235 -54 239 -56Q243 -58 245 -59Q246 -60 247 -60Q247 -60 247 -60Q248 -60 248 -59Q248 -59 248 -57Q248 -56 248 -53Q248 -51 248 -49Q248 -49 248 -49Q250 -51 253 -53Q256 -56 259 -57Q261 -58 264 -58Q267 -58 269 -57Q271 -56 271 -54Q271 -52 270 -51Q269 -49 268 -48Q267 -46 265 -46Q265 -46 264 -47Q263 -47 261 -48Q260 -48 259 -48Q258 -49 257 -49Q254 -49 250 -46Q247 -44 247 -37V-9Q247 -7 249 -6Q251 -4 255 -3Q256 -3 257 -3Q258 -2 258 -1Q258 0 255 0Q251 0 249 0Q247 0 243 0Q241 0 239 0Q238 0 236 0Q234 0 232 0ZM292 2Q287 2 284 1Q280 -1 277 -3Q276 -5 276 -8Q276 -12 276 -14Q276 -16 277 -16Q278 -16 278 -15Q279 -15 279 -15Q281 -8 285 -5Q289 -2 293 -2Q297 -2 300 -5Q303 -7 303 -11Q303 -15 300 -18Q298 -21 291 -25Q287 -28 284 -30Q281 -33 279 -36Q278 -38 278 -42Q278 -46 280 -50Q282 -54 287 -56Q291 -58 297 -58Q301 -58 304 -57Q307 -56 308 -55Q309 -54 310 -51Q311 -47 311 -44Q311 -43 310 -43Q309 -43 308 -44Q307 -44 307 -45Q305 -49 302 -52Q300 -54 296 -54Q292 -54 289 -52Q287 -50 287 -46Q287 -43 289 -40Q291 -38 296 -34Q304 -30 308 -26Q312 -22 312 -15Q312 -8 307 -3Q301 2 292 2Z"],
    ["cormorant", "Cormorant", "우아하고 가늘게", 331, "M44 -41 65 -73Q69 -80 68 -84Q67 -88 60 -88Q60 -88 60 -89Q60 -90 60 -90Q64 -90 68 -90Q72 -90 78 -90Q81 -90 83 -90Q86 -90 89 -90Q89 -90 89 -89Q89 -88 89 -88Q86 -88 82 -86Q78 -84 75 -81Q71 -77 68 -72L47 -39ZM40 -39 16 -76Q11 -83 8 -86Q4 -88 0 -88Q0 -88 0 -89Q0 -90 0 -90Q2 -90 5 -90Q8 -90 10 -90Q14 -90 18 -90Q22 -90 25 -90Q29 -90 31 -90Q32 -90 32 -89Q32 -88 31 -88Q26 -88 25 -86Q24 -84 26 -81L50 -46ZM39 -45 50 -46V-12Q50 -7 51 -5Q52 -3 54 -2Q57 -2 62 -2Q62 -2 62 -1Q62 0 62 0Q58 0 54 0Q50 0 44 0Q39 0 35 0Q30 0 27 0Q26 0 26 -1Q26 -2 27 -2Q32 -2 34 -2Q37 -3 38 -5Q39 -7 39 -12ZM122 2Q113 2 106 -2Q100 -6 97 -13Q93 -20 93 -29Q93 -36 96 -41Q99 -47 103 -50Q108 -54 113 -56Q119 -57 124 -57Q133 -57 140 -53Q146 -49 149 -42Q153 -35 153 -28Q153 -19 148 -12Q144 -5 137 -2Q130 2 122 2ZM126 -1Q133 -1 137 -6Q141 -12 141 -23Q141 -33 138 -40Q135 -47 130 -51Q125 -55 119 -55Q112 -55 109 -49Q105 -44 105 -33Q105 -24 107 -17Q110 -9 115 -5Q120 -1 126 -1ZM184 1Q177 1 173 -3Q168 -8 168 -16V-38Q168 -44 167 -46Q166 -49 164 -49Q162 -49 160 -47Q159 -47 159 -48Q158 -49 159 -49L176 -57Q176 -57 176 -57Q177 -57 178 -56Q178 -56 178 -55V-22Q178 -14 181 -10Q184 -6 190 -6Q195 -6 200 -9Q205 -12 209 -17L210 -15Q204 -7 197 -3Q191 1 184 1ZM216 -55V-16Q216 -11 217 -9Q218 -7 221 -7Q222 -7 224 -7Q226 -8 228 -9Q229 -9 229 -8Q229 -7 229 -7L211 1Q211 2 210 2Q209 2 208 -2Q206 -5 206 -11V-38Q206 -44 205 -46Q204 -49 202 -49Q200 -49 197 -47Q197 -47 197 -48Q196 -49 197 -49L214 -57Q214 -57 214 -57Q215 -57 215 -56Q216 -56 216 -55ZM251 -39 250 -41Q255 -47 259 -51Q262 -54 265 -56Q268 -57 270 -57Q273 -57 276 -55Q279 -53 279 -50Q279 -48 277 -47Q276 -45 274 -45Q271 -45 270 -46Q269 -48 267 -49Q266 -50 264 -50Q262 -50 261 -49Q259 -49 257 -46Q255 -44 251 -39ZM235 0Q235 0 235 -1Q235 -2 235 -2Q240 -2 242 -4Q244 -6 244 -12V-40Q244 -44 243 -47Q242 -49 239 -49Q238 -49 236 -48Q234 -48 231 -47Q231 -46 231 -47Q230 -48 231 -48L248 -57Q249 -57 249 -57Q251 -57 252 -54Q254 -51 254 -45V-12Q254 -8 255 -5Q256 -3 259 -3Q262 -2 267 -2Q268 -2 268 -1Q268 0 267 0Q264 0 259 0Q254 0 249 0Q245 0 241 0Q238 0 235 0ZM298 -47Q298 -44 299 -41Q301 -39 304 -37Q307 -35 310 -33Q314 -31 317 -29Q321 -27 323 -24Q325 -21 325 -16Q325 -12 323 -8Q320 -3 316 -1Q311 2 304 2Q301 2 297 1Q294 0 290 -3Q290 -3 289 -3Q289 -4 289 -4L289 -16Q289 -17 290 -17Q290 -17 291 -17Q292 -12 295 -8Q298 -5 301 -3Q304 -1 308 -1Q312 -1 315 -3Q317 -5 317 -10Q317 -14 315 -16Q313 -19 310 -21Q307 -23 304 -24Q301 -26 297 -28Q294 -30 292 -33Q290 -36 290 -41Q290 -47 293 -50Q296 -54 300 -56Q305 -57 310 -57Q313 -57 315 -57Q318 -56 321 -55Q322 -55 322 -54Q322 -51 322 -48Q322 -46 322 -42Q322 -42 321 -42Q320 -42 320 -42Q320 -45 318 -48Q315 -51 312 -53Q308 -54 305 -54Q302 -54 300 -53Q298 -51 298 -47Z"],
    ["crimson", "Crimson Pro", "또렷한 책 본문", 309, "M65 -70 38 -29 41 -38V-25Q41 -20 41 -17Q41 -13 41 -11Q41 -9 41 -8Q41 -7 41 -7L51 -5L50 0H20L20 -5L29 -7Q29 -7 29 -8Q30 -9 30 -11Q30 -13 30 -17Q30 -20 30 -25V-38L33 -29L7 -70L0 -72L0 -77H27L28 -72L20 -70L39 -39H37L56 -70L47 -72L47 -77H71L71 -72ZM105 1Q96 1 90 -3Q83 -6 80 -13Q76 -20 76 -28Q76 -37 80 -44Q84 -50 91 -54Q97 -57 105 -57Q113 -57 120 -54Q126 -50 129 -44Q132 -37 132 -29Q132 -20 129 -14Q125 -7 119 -3Q112 1 105 1ZM106 -5Q111 -5 114 -8Q117 -10 119 -15Q121 -20 121 -26Q121 -38 116 -45Q111 -52 104 -52Q97 -52 92 -46Q88 -40 88 -30Q88 -23 90 -17Q93 -11 97 -8Q101 -5 106 -5ZM197 -9 206 -7V-3L189 1L187 0L187 -9L186 -9Q183 -3 179 -1Q175 1 170 1Q161 1 155 -4Q149 -10 149 -21V-32Q149 -36 149 -39Q149 -43 149 -46L140 -48V-52L158 -57L160 -55Q160 -51 160 -46Q159 -42 159 -37L159 -22Q159 -14 163 -11Q167 -7 173 -7Q176 -7 180 -9Q184 -11 187 -15V-31Q187 -34 186 -36Q186 -39 186 -42Q186 -44 186 -46L176 -48V-52L195 -57L197 -55Q197 -52 197 -49Q196 -46 196 -43Q196 -40 196 -37V-27Q196 -20 197 -16Q197 -11 197 -9ZM213 0 213 -5 221 -7Q221 -7 221 -9Q221 -11 221 -14Q222 -17 222 -21L222 -31Q222 -35 221 -40Q221 -44 221 -46L212 -48V-52L230 -57L232 -55L231 -44L232 -44Q235 -52 240 -55Q244 -57 247 -57Q250 -57 252 -56Q254 -54 254 -51Q254 -48 252 -46Q250 -45 247 -45Q244 -45 242 -46Q240 -47 238 -49L240 -48Q238 -46 236 -44Q233 -41 232 -36L232 -24Q232 -21 232 -17Q232 -14 232 -11Q232 -8 232 -7L244 -5L244 0ZM282 1Q278 1 273 0Q268 -1 264 -3L264 -17H270L273 -8Q277 -4 283 -4Q288 -4 291 -7Q293 -9 293 -12Q293 -16 291 -18Q288 -21 281 -24Q272 -28 268 -32Q264 -36 264 -41Q264 -46 267 -50Q270 -53 275 -55Q280 -57 286 -57Q290 -57 294 -57Q298 -56 300 -55L302 -41H295L292 -50Q291 -51 289 -52Q287 -52 285 -52Q281 -52 278 -50Q275 -48 275 -44Q275 -40 278 -38Q281 -36 289 -32Q297 -28 301 -24Q304 -20 304 -15Q304 -8 298 -3Q292 1 282 1Z"],
    ["baskerville", "Libre Baskerville", "넓고 단정함", 323, "M22 0V-4Q27 -4 30 -5Q32 -6 33 -10Q34 -13 34 -20V-33L12 -70Q10 -74 8 -76Q6 -78 4 -78Q2 -79 -1 -79V-83H33V-79Q28 -79 26 -78Q24 -77 24 -75Q24 -74 24 -73Q25 -71 26 -69L43 -40H43L56 -61Q59 -67 60 -70Q62 -73 62 -75Q62 -77 60 -78Q59 -79 55 -79V-83H80V-79Q77 -79 75 -78Q74 -78 72 -76Q70 -74 68 -70Q65 -67 62 -61L45 -33V-20Q45 -13 46 -10Q47 -6 49 -5Q52 -4 57 -4V0ZM114 -58Q120 -58 126 -56Q131 -54 136 -50Q140 -46 142 -41Q145 -35 145 -29Q145 -22 142 -17Q140 -11 136 -7Q131 -3 126 -1Q120 1 114 1Q108 1 103 -1Q97 -3 93 -7Q89 -11 87 -17Q84 -22 84 -29Q84 -38 88 -44Q93 -51 99 -55Q106 -58 114 -58ZM114 -53Q109 -53 105 -50Q101 -47 99 -42Q97 -36 97 -29Q97 -18 101 -11Q106 -4 114 -4Q123 -4 127 -11Q132 -18 132 -29Q132 -36 130 -42Q128 -47 124 -50Q120 -53 114 -53ZM200 -29V-40Q200 -46 199 -49Q199 -51 197 -52Q195 -53 191 -53V-57H210V-24Q210 -18 211 -14Q211 -10 211 -8Q212 -6 213 -5Q215 -4 220 -4V0L202 1L201 -12H200Q196 -5 191 -2Q186 1 180 1Q175 1 171 -1Q167 -2 164 -5Q161 -10 161 -23V-40Q161 -44 161 -47Q160 -50 160 -51Q159 -52 157 -53Q155 -53 152 -53V-57H172V-28Q172 -16 174 -11Q177 -5 183 -5Q193 -5 198 -18Q199 -20 199 -23Q200 -25 200 -29ZM246 -21V-17Q246 -11 247 -8Q247 -6 249 -5Q251 -4 255 -4V0H226V-4Q230 -4 232 -5Q234 -6 235 -8Q236 -11 236 -16V-29Q236 -36 235 -41Q235 -45 234 -47Q233 -48 231 -49Q230 -49 226 -49V-53L245 -57L246 -44H247Q250 -50 255 -54Q260 -58 266 -58Q269 -58 271 -57Q273 -55 273 -52Q273 -50 272 -48Q270 -47 267 -47Q265 -47 263 -47Q262 -48 261 -49Q260 -49 258 -49Q255 -49 253 -46Q250 -42 248 -36Q247 -33 247 -29Q246 -25 246 -21ZM285 -4 283 0H281V-19H283Q285 -11 289 -7Q293 -3 299 -3Q303 -3 305 -5Q308 -8 308 -12Q308 -14 307 -15Q306 -17 303 -19Q301 -21 295 -24Q291 -27 287 -30Q284 -32 283 -35Q281 -38 281 -42Q281 -47 283 -50Q285 -54 289 -56Q292 -58 297 -58Q300 -58 303 -57Q306 -56 309 -55L311 -57H313V-42H310Q308 -48 305 -51Q302 -54 298 -54Q294 -54 292 -52Q290 -50 290 -47Q290 -43 292 -41Q295 -38 300 -35Q307 -31 310 -28Q314 -25 316 -22Q318 -19 318 -15Q318 -8 313 -3Q308 1 300 1Q295 1 292 0Q288 -1 285 -4Z"],
    ["playfair", "Playfair Display", "화려한 굵기 대비", 288, "M65 -78V-76Q63 -76 61 -73Q59 -71 56 -66L34 -22H32L6 -70Q4 -74 2 -75Q1 -76 0 -76V-78Q2 -78 4 -78Q7 -78 9 -78Q13 -78 17 -78Q21 -78 25 -78V-76Q22 -76 20 -75Q18 -75 17 -73Q17 -71 18 -68L37 -32L36 -31L51 -61Q54 -67 54 -70Q54 -73 51 -75Q49 -76 44 -76V-78Q47 -78 50 -78Q54 -78 57 -78Q60 -78 61 -78Q63 -78 65 -78ZM39 -34V-12Q39 -8 39 -6Q40 -4 42 -3Q44 -2 48 -2V0Q45 0 41 0Q38 0 34 0Q29 0 26 0Q22 0 20 0V-2Q23 -2 25 -3Q27 -4 28 -6Q28 -8 28 -12V-34L34 -27ZM95 -58Q103 -58 108 -55Q114 -52 117 -46Q121 -39 121 -28Q121 -18 117 -11Q114 -5 108 -2Q103 2 95 2Q89 2 83 -2Q77 -5 74 -11Q70 -18 70 -28Q70 -39 74 -46Q77 -52 83 -55Q89 -58 95 -58ZM95 -56Q89 -56 85 -50Q81 -43 81 -28Q81 -14 85 -7Q89 -1 95 -1Q102 -1 106 -7Q110 -14 110 -28Q110 -43 106 -50Q102 -56 95 -56ZM179 -58V-12Q179 -7 181 -5Q183 -2 187 -2V0Q184 0 181 0Q177 0 174 0Q172 0 169 1V-12Q166 -5 161 -1Q156 2 151 2Q147 2 144 0Q141 -1 140 -3Q137 -5 137 -8Q136 -12 136 -17V-45Q136 -50 134 -52Q132 -55 128 -55V-57Q131 -57 134 -57Q138 -57 140 -57Q143 -57 146 -58V-15Q146 -11 146 -8Q147 -6 148 -4Q150 -2 154 -2Q159 -2 162 -5Q165 -7 167 -12Q169 -16 169 -22V-45Q169 -50 167 -52Q166 -55 161 -55V-57Q164 -57 168 -57Q171 -57 174 -57Q177 -57 179 -58ZM227 -58Q230 -58 233 -57Q235 -56 236 -54Q237 -52 237 -50Q237 -47 236 -45Q234 -43 231 -43Q229 -43 227 -44Q225 -46 225 -48Q225 -51 226 -52Q228 -54 229 -54Q228 -56 227 -56Q223 -56 220 -53Q218 -51 216 -48Q214 -45 213 -41Q211 -38 211 -35V-11Q211 -6 215 -4Q218 -2 223 -2V0Q221 0 216 0Q211 0 206 0Q202 0 199 0Q195 0 193 0V-2Q198 -2 200 -4Q201 -6 201 -10V-45Q201 -50 200 -52Q198 -55 193 -55V-57Q197 -57 200 -57Q203 -57 206 -57Q209 -57 211 -58V-44Q213 -47 215 -51Q217 -54 220 -56Q224 -58 227 -58ZM262 -58Q266 -58 269 -57Q273 -56 274 -54Q278 -51 278 -58H281Q281 -55 281 -51Q281 -47 281 -40H278Q277 -44 276 -47Q274 -51 271 -54Q268 -56 263 -56Q259 -56 257 -54Q254 -52 254 -48Q254 -44 256 -42Q258 -40 261 -38Q264 -36 268 -33Q272 -31 276 -28Q279 -25 281 -22Q283 -18 283 -14Q283 -9 281 -5Q278 -2 274 0Q269 2 264 2Q262 2 260 1Q258 1 256 0Q254 -1 253 -1Q252 -2 251 -3Q250 -4 249 -3Q248 -2 248 1H245Q245 -3 246 -8Q246 -13 246 -21H248Q249 -15 250 -10Q252 -6 255 -3Q258 -1 264 -1Q266 -1 268 -2Q270 -3 272 -5Q273 -7 273 -11Q273 -16 270 -19Q266 -22 261 -26Q257 -28 253 -31Q250 -33 248 -36Q246 -40 246 -44Q246 -49 248 -52Q250 -55 254 -57Q258 -58 262 -58Z"]
  ];
  const HIGHLIGHT_COLORS = [
    ["노랑", "#F0C648"], ["보라", "#B595E6"], ["산호", "#EC8079"], ["청록", "#58C2A9"], ["회색", "#AEB4BF"],
    ["분홍", "#EE93B8"], ["살구", "#F0A36B"], ["파랑", "#7DA9EE"], ["연두", "#A3CC6B"], ["하늘", "#6CC3E0"]
  ];
  // Background, gradient end and lettering that read well together.
  const COLOR_PAIRS = [
    ["먹색", "#1F2328", "#323941", "#F1F1EE"], ["남색", "#1E2A44", "#33456B", "#EEF2FA"], ["포도", "#2F2440", "#4A3B63", "#F4EEFA"],
    ["숲", "#1F3A33", "#2F574D", "#EEF6F1"], ["와인", "#43202E", "#653546", "#FBEFF2"], ["밤색", "#3A2C22", "#574435", "#F8F0E6"],
    ["종이", "#F5F0E4", "#E8DFCB", "#2E2A24"], ["안개", "#EDF0F3", "#DCE1E7", "#262B33"], ["벚꽃", "#F9ECEE", "#F1DADE", "#3B262C"],
    ["라벤더", "#F0ECF8", "#E0D9F0", "#2E2740"], ["민트", "#E8F3EE", "#D3E7DE", "#21332C"], ["물빛", "#E7F0F8", "#D2E2F0", "#21303F"]
  ];
  const MAX_SPEAKERS = 20;
  const normalizeSpeakerName = (value) => Array.from(String(value ?? "").replace(/[:：\n*\[\]|]/gu, "").trim().replace(/\s+/gu, " ")).slice(0, 30).join("");
  function normalizeSpeakers(value) {
    const raw = value && typeof value === "object" ? value : {};
    const list = [];
    for (const candidate of Array.isArray(raw.list) ? raw.list : []) {
      const name = normalizeSpeakerName(candidate?.name);
      if (list.length >= MAX_SPEAKERS || name && list.some((item) => item.name === name)) continue;
      list.push({ name, color: color(candidate?.color, HIGHLIGHT_COLORS[list.length % HIGHLIGHT_COLORS.length][1]) });
    }
    return { highlight: raw.highlight !== false, legend: raw.legend !== false, list };
  }
  // How [[word|note]] is drawn. It belongs to the text, so style presets never change it.
  const NOTE_STYLE_KEYS = ["footnote", "inline", "box", "hidden"];
  function normalizeNoteStyle(value) {
    return NOTE_STYLE_KEYS.includes(value) ? value : "footnote";
  }
  // How a Korean line and its English original are drawn: the Korean leads, the English leads, or as typed.
  const BILINGUAL_KEYS = ["under", "first", "off"];
  // Works saved before pairing existed keep their look: pairing starts on only where it changes nothing.
  function normalizeBilingual(value, text, speakers) {
    if (BILINGUAL_KEYS.includes(value)) return value;
    const names = speakers.list.map((item) => item.name).filter(Boolean);
    return findPairs(text.replace(/\r\n?/g, "\n").split("\n"), names).units.size ? "off" : "under";
  }
  const PHOTO_PLACEMENTS = ["cover", "top", "top-fade"];
  // Works saved before photo placement existed always covered the whole image.
  function normalizePhotoLayout(photo) {
    return {
      placement: PHOTO_PLACEMENTS.includes(photo?.placement) ? photo.placement : "cover",
      fadeSteps: Number(photo?.fadeSteps) === PHOTO_FADE_STEPS ? PHOTO_FADE_STEPS : 0
    };
  }
  let workspaceDbPromise = null;
  function openWorkspaceDb() {
    if (workspaceDbPromise) return workspaceDbPromise;
    workspaceDbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
        reject(new Error("이 브라우저는 작업물 저장함을 지원하지 않습니다."));
        return;
      }
      const request = indexedDB.open(WORKSPACE_DB_NAME, WORKSPACE_DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(PROJECT_STORE)) {
          const store = db.createObjectStore(PROJECT_STORE, { keyPath: "id" });
          store.createIndex("updatedAt", "updatedAt");
        }
        if (!db.objectStoreNames.contains(DRAFT_STORE)) db.createObjectStore(DRAFT_STORE, { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("작업물 저장소를 열지 못했습니다."));
      request.onblocked = () => reject(new Error("다른 탭에서 저장소 업데이트를 막고 있습니다."));
    });
    return workspaceDbPromise;
  }
  async function idbRequest(storeName, mode, operation) {
    const db = await openWorkspaceDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      let request;
      try {
        request = operation(store);
      } catch (error) {
        reject(error);
        return;
      }
      const failed = () => reject(transaction.error ?? request.error ?? new Error("브라우저 저장소 작업에 실패했습니다."));
      // A write can still fail after its request succeeds, for example when the disk quota runs out.
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = failed;
      transaction.onerror = failed;
    });
  }
  const workspaceGet = (storeName, key) => idbRequest(storeName, "readonly", (store) => store.get(key));
  const workspaceGetAll = (storeName) => idbRequest(storeName, "readonly", (store) => store.getAll());
  const workspacePut = (storeName, value) => idbRequest(storeName, "readwrite", (store) => store.put(value));
  const workspaceDelete = (storeName, key) => idbRequest(storeName, "readwrite", (store) => store.delete(key));
  function createWorkspaceId() {
    try {
      return `work-${crypto.randomUUID()}`;
    } catch {
      return `work-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }
  }
  function normalizeWorkspaceMetadata(value) {
    const fallback = cloneMetadata();
    if (!value || typeof value !== "object") return fallback;
    const result = {
      enabled: value.enabled !== false,
      divider: value.divider !== false,
      bot: { ...fallback.bot },
      model: { ...fallback.model },
      preset: { ...fallback.preset }
    };
    for (const key of ["bot", "model", "preset"]) {
      const candidate = value[key];
      if (!candidate || typeof candidate !== "object") continue;
      result[key] = {
        value: String(candidate.value ?? "").slice(0, key === "bot" ? 120 : 160),
        visible: candidate.visible !== false
      };
    }
    return result;
  }
  function normalizeWorkspaceRules(value) {
    if (!Array.isArray(value)) return [newRule()];
    const rules = value.slice(0, 100).map((candidate) => ({
      id: typeof candidate?.id === "string" && candidate.id ? candidate.id : newRule().id,
      find: String(candidate?.find ?? "").slice(0, 500),
      replace: String(candidate?.replace ?? "").slice(0, 500),
      caseSensitive: Boolean(candidate?.caseSensitive)
    }));
    return rules.length ? rules : [newRule()];
  }
  function plainWorkspaceSnapshot(snapshot) {
    const text = String(snapshot?.text ?? "");
    const speakers = normalizeSpeakers(snapshot?.speakers);
    return {
      version: WORKSPACE_SNAPSHOT_VERSION,
      text,
      metadata: normalizeWorkspaceMetadata(snapshot?.metadata),
      rules: normalizeWorkspaceRules(snapshot?.rules),
      style: normalizeStyle(snapshot?.style),
      noteStyle: normalizeNoteStyle(snapshot?.noteStyle),
      bilingual: normalizeBilingual(snapshot?.bilingual, text, speakers),
      speakers,
      // Version 1 kept the undo text even after manual edits, so it is not safe to restore.
      previousText: snapshot?.version >= 2 && typeof snapshot.previousText === "string" ? snapshot.previousText : null,
      lastRuleCounts: Array.isArray(snapshot?.lastRuleCounts) ? snapshot.lastRuleCounts.slice(0, 100).map((value) => Math.max(0, Number(value) || 0)) : [],
      usePhoto: Boolean(snapshot?.usePhoto),
      photo: snapshot?.photo ?? null
    };
  }
  // What the user would call "the work". Two equal signatures mean that nothing is left to save.
  function workSignature(snapshot) {
    const { text, metadata, rules, style, noteStyle, bilingual, speakers, usePhoto, photo } = plainWorkspaceSnapshot(snapshot);
    return JSON.stringify([
      text, metadata, style, noteStyle, bilingual, speakers, usePhoto,
      rules.map((rule) => [rule.find, rule.replace, rule.caseSensitive]),
      photo && [photo.name, photo.blob?.size, normalizePhotoLayout(photo)]
    ]);
  }
  // Tells an edited log from another log pasted over it, by the short passages they share.
  function isDifferentText(before, after) {
    const passages = (value) => {
      const text = value.replace(/\s+/gu, "");
      const result = new Set();
      for (let index = 0; index + 6 <= text.length; index += 1) result.add(text.slice(index, index + 6));
      return result;
    };
    const a = passages(before);
    const b = passages(after);
    if (!before.trim() || !after.trim()) return false;
    if (a.size < 4 || b.size < 4) return !after.includes(before.trim()) && !before.includes(after.trim());
    const [small, large] = a.size < b.size ? [a, b] : [b, a];
    let shared = 0;
    for (const passage of small) if (large.has(passage)) shared += 1;
    return shared / small.size < 0.15;
  }
  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error ?? new Error("사진 데이터를 읽지 못했습니다."));
      reader.readAsDataURL(blob);
    });
  }
  function dataUrlToBlob(dataUrl) {
    const match = /^data:([^;,]+)?(?:;base64)?,(.*)$/s.exec(dataUrl);
    if (!match) throw new Error("백업의 사진 데이터가 올바르지 않습니다.");
    const mime = match[1] || "application/octet-stream";
    const payload = match[2];
    const binary = atob(payload);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return new Blob([bytes], { type: mime });
  }
  async function snapshotToPortable(snapshot) {
    const normalized = plainWorkspaceSnapshot(snapshot);
    let photo = null;
    if (normalized.photo?.blob instanceof Blob) {
      photo = {
        name: String(normalized.photo.name ?? "background-image"),
        type: normalized.photo.blob.type || "application/octet-stream",
        ...normalizePhotoLayout(normalized.photo),
        dataUrl: await blobToDataUrl(normalized.photo.blob)
      };
    }
    return { ...normalized, photo };
  }
  async function portableToSnapshot(value) {
    const normalized = plainWorkspaceSnapshot({ ...value, photo: null });
    let photo = null;
    if (value?.photo?.dataUrl && typeof value.photo.dataUrl === "string") {
      const blob = dataUrlToBlob(value.photo.dataUrl);
      if (!PHOTO_TYPES.has(blob.type)) throw new Error("백업에 지원하지 않는 배경 사진 형식이 있습니다.");
      if (blob.size > MAX_PHOTO_BYTES) throw new Error("백업의 배경 사진이 20MB를 초과합니다.");
      photo = { name: String(value.photo.name ?? "background-image"), blob, ...normalizePhotoLayout(value.photo) };
    }
    return { ...normalized, photo, usePhoto: Boolean(normalized.usePhoto && photo) };
  }
  const CANVAS_WIDTH = 720;
  const MIN_CANVAS_HEIGHT = 240;
  const MAX_CANVAS_HEIGHT = 12e3;
  const BOTTOM_PADDING_RATIO = 0.85;
  const MIN_METADATA_FONT_SIZE = 12;
  const DIVIDER_LEAD = 31;
  const DIVIDER_TRAIL = 37;
  const BARE_METADATA_GAP = 20;
  class LayoutTooTallError extends Error {
    height;
    constructor(height) {
      super(`이미지 높이가 안전 제한(${MAX_CANVAS_HEIGHT.toLocaleString()}px)을 초과합니다.`);
      this.name = "LayoutTooTallError";
      this.height = height;
    }
  }
  function graphemes(value) {
    try {
      const Segmenter = Intl.Segmenter;
      if (Segmenter) {
        return Array.from(new Segmenter("ko", { granularity: "grapheme" }).segment(value), (part) => part.segment);
      }
    } catch {
    }
    return Array.from(value);
  }
  // `note` picks the small lettering of an annotation; `under` dots the annotated word.
  function appendRun(runs, text, bold = false, italic = false, strike = false, note = null, under = false, mark = null) {
    if (!text) return;
    const previous = runs.at(-1);
    if (previous && previous.bold === bold && previous.italic === italic && previous.strike === strike && previous.note === note && previous.under === under && previous.mark === mark) previous.text += text;
    else runs.push({ text, bold, italic, strike, note, under, mark });
  }
  // [[word|note]] stays on one line. The word may be empty, to annotate the spot itself.
  const NOTE_SOURCE = "\\[\\[([^\\[\\]|\\n]*)\\|(.*?)\\]\\]";
  // "// text" on its own line. The space is required, so "//////" and links stay plain text.
  const COMMENT_LINE = /^\s*\/\/\s+(\S.*)$/u;
  function stripNotes(value) {
    return value.replace(new RegExp(NOTE_SOURCE, "gu"), "$1");
  }
  const noteSpans = (value) => Array.from(value.matchAll(new RegExp(NOTE_SOURCE, "gu")), (match) => ({ start: match.index, end: match.index + match[0].length, word: match[1], text: match[2] }));
  // A marker inside a note must not close a span that was opened outside it.
  const closingFinder = (value, spans) => (marker, from) => {
    let found = value.indexOf(marker, from);
    for (const span of spans) {
      if (found > span.start && found < span.end) found = value.indexOf(marker, span.end);
    }
    return found;
  };
  // ==text== takes the first recommended colour, ==text|colour== a named one.
  // Rows of "=" and "== title ==" stay plain text.
  function readHighlight(value, start, findClosing) {
    if (!value.startsWith("==", start) || value[start - 1] === "=" || /[=\s]/u.test(value[start + 2] ?? " ")) return null;
    const close = findClosing("==", start + 2);
    if (close < 0 || /\s/u.test(value[close - 1]) || value[close + 2] === "=") return null;
    const inner = value.slice(start + 2, close);
    const bar = inner.lastIndexOf("|");
    const named = bar > 0 ? HIGHLIGHT_COLORS.find(([label]) => label === inner.slice(bar + 1).trim()) : null;
    return { start, end: close + 2, text: named ? inner.slice(0, bar) : inner, color: (named ?? HIGHLIGHT_COLORS[0])[1] };
  }
  function highlightSpans(line) {
    const notes = noteSpans(line);
    const findClosing = closingFinder(line, notes);
    const spans = [];
    let index = 0;
    while (index < line.length) {
      const note = notes.find((item) => item.start === index);
      const span = note ?? readHighlight(line, index, findClosing);
      if (span && !note) spans.push(span);
      if (span) index = span.end;
      else if (line[index] === "=") while (line[index] === "=") index += 1;
      else index += 1;
    }
    return spans;
  }
  const writeHighlight = (text, value) => {
    const at = HIGHLIGHT_COLORS.findIndex(([, hex]) => hex === value);
    return `==${text}${at > 0 ? `|${HIGHLIGHT_COLORS[at][0]}` : ""}==`;
  };
  function stripHighlights(line) {
    let result = line;
    for (const span of highlightSpans(line).reverse()) result = result.slice(0, span.start) + span.text + result.slice(span.end);
    return result;
  }
  function appendNote(runs, word, text, bold, italic, strike, notes) {
    const body = text.trim();
    const wordRuns = parseInlineMarkdown(word, [], bold, italic, strike, null, notes.paint);
    const under = Boolean(body) && notes.style === "box";
    for (const run of wordRuns) appendRun(runs, run.text, run.bold, run.italic, run.strike, null, under);
    if (!body || notes.style === "hidden") return;
    const noteRuns = parseInlineMarkdown(body);
    if (notes.style === "box") {
      notes.box.push({ label: wordRuns.map((run) => run.text).join("").trim(), paragraphs: [noteRuns] });
    } else if (notes.style === "inline") {
      appendRun(runs, "(", false, false, false, "inline");
      for (const run of noteRuns) appendRun(runs, run.text, run.bold, run.italic, run.strike, "inline");
      appendRun(runs, ")", false, false, false, "inline");
    } else {
      notes.footnotes.push(noteRuns);
      appendRun(runs, `${notes.footnotes.length})`, false, false, false, "mark");
    }
  }
  // `paint` turns a highlighter colour into its wash on this page. Without it the marks are dropped.
  function parseInlineMarkdown(value, runs = [], bold = false, italic = false, strike = false, notes = null, paint = notes?.paint ?? null) {
    const spans = notes ? noteSpans(value) : [];
    const findClosing = closingFinder(value, spans);
    let plainStart = 0;
    let index = 0;
    while (index < value.length) {
      const span = spans.length && value[index] === "[" ? spans.find((item) => item.start === index) : null;
      if (span) {
        appendRun(runs, value.slice(plainStart, index), bold, italic, strike);
        appendNote(runs, span.word, span.text, bold, italic, strike, notes);
        index = span.end;
        plainStart = index;
        continue;
      }
      if (value[index] === "=") {
        const highlight = readHighlight(value, index, findClosing);
        if (highlight) {
          appendRun(runs, value.slice(plainStart, index), bold, italic, strike);
          for (const run of parseInlineMarkdown(highlight.text, [], bold, italic, strike, notes, paint)) {
            appendRun(runs, run.text, run.bold, run.italic, run.strike, run.note, run.under, run.mark ?? (paint ? paint(highlight.color) : null));
          }
          index = highlight.end;
          plainStart = index;
        } else while (value[index] === "=") index += 1;
        continue;
      }
      let marker = null;
      if (!strike && value.startsWith("~~", index)) marker = "~~";
      else if (!bold && !italic && value[index] === "*") {
        marker = value.startsWith("***", index) ? "***" : value.startsWith("**", index) ? "**" : "*";
      }
      if (!marker) {
        index += 1;
        continue;
      }
      const closing = findClosing(marker, index + marker.length);
      if (closing <= index + marker.length) {
        index += marker.length;
        continue;
      }
      appendRun(runs, value.slice(plainStart, index), bold, italic, strike);
      let inner = value.slice(index + marker.length, closing);
      if (marker === "~~") {
        if (inner.length > 2 && inner.startsWith("`") && inner.endsWith("`")) inner = inner.slice(1, -1);
        parseInlineMarkdown(inner, runs, bold, italic, true, notes, paint);
      } else {
        const strong = marker.length >= 2;
        const emphasis = marker.length !== 2;
        if (!strike && inner.includes("~~") || notes && inner.includes("[[") || inner.includes("==")) parseInlineMarkdown(inner, runs, strong, emphasis, strike, notes, paint);
        else appendRun(runs, inner, strong, emphasis, strike);
      }
      index = closing + marker.length;
      plainStart = index;
    }
    appendRun(runs, value.slice(plainStart), bold, italic, strike);
    return runs;
  }
  const SPEECH = /[“"「『][^“”"「」『』]*[”"」』]/gu;
  // Finds "name:" at the start of a line, for registered names only.
  function findSpeaker(line, names) {
    const known = names.filter(Boolean).sort((a, b) => b.length - a.length).map(escapeRegExp).join("|");
    const match = known && line.match(new RegExp(`^(\\s*(?:>{1,2}\\s*)?)(?:\\*\\*)?(${known})(?:\\*\\*)?\\s*[:：](?:\\*\\*)?[^\\S\\n]*(?=\\S)`, "u"));
    return match ? { lead: match[1], name: match[2], length: match[0].length } : null;
  }
  // "ko" or "en" for a line of prose. Anything else, such as a divider or a bare "...", has no language.
  function lineLanguage(line, names) {
    if (COMMENT_LINE.test(line)) return null;
    let text = stripHighlights(stripNotes(line.trim()));
    const speaker = findSpeaker(text, names);
    if (speaker) text = text.slice(speaker.length);
    const letters = (text.match(/\p{L}/gu) ?? []).length;
    const hangul = (text.match(/\p{Script=Hangul}/gu) ?? []).length;
    const latin = (text.match(/\p{Script=Latin}/gu) ?? []).length;
    if (!hangul) return latin >= 2 && latin / letters > 0.7 ? "en" : null;
    // English prose may quote a Korean word: one syllable weighs about two letters.
    const words = (text.match(/\p{Script=Latin}[\p{Script=Latin}’'-]*/gu) ?? []).length;
    return words >= 4 && latin / (latin + hangul * 2) > 0.8 ? "en" : "ko";
  }
  /**
   * Finds each Korean line whose original stands next to it, in either order. Comments never count as text.
   * `units` maps the first line of a pair to its members; `used` holds the lines that are drawn with it.
   */
  function findPairs(lines, names) {
    const groups = [];
    let position = 0;
    lines.forEach((line, index) => {
      if (COMMENT_LINE.test(line)) return;
      position += 1;
      if (!line.trim()) return;
      const language = lineLanguage(line, names);
      const last = groups.at(-1);
      if (language && last?.language === language && last.to === position - 1) {
        last.lines.push(index);
        last.to = position;
      } else groups.push({ language, lines: [index], from: position, to: position });
    });
    const opposite = (a, b) => a?.language && b?.language && a.language !== b.language;
    const found = [];
    const taken = new Set();
    const take = (a, b) => {
      found.push([a, b]);
      taken.add(a).add(b);
    };
    for (let i = 0; i + 1 < groups.length; i += 1) {
      const [a, b] = [groups[i], groups[i + 1]];
      if (opposite(a, b) && !taken.has(a) && b.from === a.to + 1) take(a, b);
    }
    // Across a blank line the pair is a guess. English runs at about two letters for each Hangul syllable,
    // so compare lengths, settle on one order for the whole text, and ask that most of the text pairs up.
    const letters = (group, script) => (group.lines.map((index) => stripHighlights(stripNotes(lines[index]))).join(" ").match(script) ?? []).length;
    const guess = (order) => {
      const pairs = [];
      let score = 0;
      for (let i = 0; i + 1 < groups.length; i += 1) {
        const [a, b] = [groups[i], groups[i + 1]];
        if (a.language !== order || !opposite(a, b) || taken.has(a) || taken.has(b)) continue;
        const [ko, en] = order === "ko" ? [a, b] : [b, a];
        const ratio = letters(en, /\p{Script=Latin}/gu) / letters(ko, /\p{Script=Hangul}/gu);
        const sentence = /[.!?…,;:—–-][^\p{Script=Latin}]*$/u.test(lines[en.lines.at(-1)].trimEnd());
        pairs.push({ a, b, likely: sentence && ratio >= 0.7 && ratio <= 8 });
        score += 1 - Math.min(1, Math.abs(Math.log(ratio / 2.2)) / Math.log(4));
        i += 1;
      }
      return { pairs, score };
    };
    const spoken = groups.filter((group) => group.language).length;
    // The text's first language leads, unless the other order fits clearly better, as below a Korean title.
    const order = groups.find((group) => group.language)?.language === "en" ? ["en", "ko"] : ["ko", "en"];
    const [natural, reverse] = order.map(guess);
    const { pairs } = reverse.score > natural.score + 0.5 ? reverse : natural;
    const covers = (list, share) => (found.length + list.length) * 2 >= spoken * share;
    const likely = pairs.filter((pair) => pair.likely);
    const accepted = covers(pairs, 0.8) ? pairs : covers(likely, 0.6) ? likely : [];
    for (const pair of accepted) take(pair.a, pair.b);
    const units = new Map();
    const used = new Set();
    for (const [a, b] of found) {
      const [ko, en] = a.language === "ko" ? [a.lines, b.lines] : [b.lines, a.lines];
      const count = Math.min(ko.length, en.length);
      // Extra Korean lines stay in the text. Extra English lines belong to the last Korean line.
      const korean = a.lines === ko ? ko.slice(-count) : ko.slice(0, count);
      for (let k = 0; k < count; k += 1) {
        const unit = { ko: [korean[k]], en: k < count - 1 ? [en[k]] : en.slice(k) };
        const members = [...unit.ko, ...unit.en];
        units.set(Math.min(...members), unit);
        for (const index of members) used.add(index);
      }
      // A comment between the two is drawn after the pair.
      for (let index = a.lines.at(-1) + 1; index < b.lines[0]; index += 1) if (!lines[index].trim()) used.add(index);
    }
    return { units, used };
  }
  // Colours what is said, not the narration around it. A line without quotes is all speech.
  function markSpeech(runs, fill) {
    const text = runs.map((run) => run.note ? "\uFFFC".repeat(run.text.length) : run.text).join("");
    let ranges = Array.from(text.matchAll(SPEECH), (match) => [match.index, match.index + match[0].length]);
    if (!ranges.length) ranges = [[0, text.trimEnd().length]];
    const result = [];
    let offset = 0;
    for (const run of runs) {
      let start = 0;
      while (start < run.text.length) {
        const at = offset + start;
        const inside = ranges.find(([from, to]) => at >= from && at < to);
        const next = inside ? inside[1] : Math.min(...ranges.map(([from]) => from).filter((from) => from > at), Infinity);
        const end = Math.min(run.text.length, next - offset);
        appendRun(result, run.text.slice(start, end), run.bold, run.italic, run.strike, run.note, run.under, run.mark ?? (inside ? fill : null));
        start = end;
      }
      offset += run.text.length;
    }
    return result;
  }
  function parseLine(content, notes) {
    const speakers = notes?.speakers;
    const speaker = speakers ? findSpeaker(content, speakers.names) : null;
    const runs = parseInlineMarkdown((speaker ? content.slice(speaker.length) : content).replace(/\t/g, "    "), [], false, false, false, notes);
    if (!speaker) return runs;
    speakers.used.add(speaker.name);
    const fill = speakers.fills.get(speaker.name);
    return fill ? markSpeech(runs, fill) : runs;
  }
  function parseMarkdownParagraph(paragraph, notes = null) {
    const trimmed = paragraph.trim();
    if (trimmed === "---") return { kind: "solid-divider", runs: [], quote: false };
    if (trimmed === "+++") return { kind: "dot-divider", runs: [], quote: false };
    const small = paragraph.match(/^\s*>>\s+(.*)$/u);
    if (small) return { kind: "text", runs: parseLine(small[1], notes), quote: false, small: true };
    const quote = paragraph.match(/^\s*>\s?(.*)$/u);
    if (!quote) return { kind: "text", runs: parseLine(paragraph, notes), quote: false };
    return { kind: "text", runs: parseLine(quote[1], notes), quote: true };
  }
  function runsToUnits(runs) {
    return runs.flatMap((run) => graphemes(run.text).map((text) => ({ text, bold: run.bold, italic: run.italic, strike: run.strike, note: run.note, under: run.under, mark: run.mark })));
  }
  function unitsToRuns(units) {
    const runs = [];
    for (const unit of units) appendRun(runs, unit.text, unit.bold, unit.italic, unit.strike, unit.note, unit.under, unit.mark);
    return runs;
  }
  function measureRuns(runs, measure, fontSize) {
    return runs.reduce((sum, run) => sum + measure(run.text, run.bold, run.italic, fontSize, run.note), 0);
  }
  function trimTrailingWhitespace(units) {
    let end = units.length;
    while (end > 0 && /^\s$/u.test(units[end - 1].text)) end -= 1;
    return units.slice(0, end);
  }
  // Inspect graphemes across Markdown runs so emphasis cannot separate a closing mark.
  const NO_LINE_START = /^[\p{Pe}\p{Pf}.,!?:;%…。．，、！？：；％‥⋯‼⁇⁈⁉]/u;
  const NO_LINE_END = /^[\p{Ps}\p{Pi}]/u;
  function canBreakBefore(units, index) {
    const left = units[index - 1].text;
    const right = units[index].text;
    // A note stays attached to the word it explains.
    if (units[index].note && !units[index - 1].note) return false;
    if (NO_LINE_START.test(right) || NO_LINE_END.test(left)) return false;
    // Wrapping drops leading spaces. Check the first visible character after them.
    if (/^\s$/u.test(right)) {
      if (/^\s$/u.test(left)) return false;
      let next = index + 1;
      while (next < units.length && /^\s$/u.test(units[next].text)) next++;
      if (next < units.length && NO_LINE_START.test(units[next].text)) return false;
    }
    // Straight quotes can open or close. Treat them as opening after whitespace.
    if (/^["']$/u.test(right) && !/^\s$/u.test(left)) return false;
    if (/^["']$/u.test(left) && (index === 1 || /^\s$/u.test(units[index - 2].text))) return false;
    return true;
  }
  function wrapRuns(runs, maxWidth, measure, firstLineIndent = 0, wordBreak = "character") {
    const units = runsToUnits(runs);
    if (!units.length) return [[]];
    const lines = [];
    let start = 0;
    while (start < units.length) {
      const availableWidth = maxWidth - (lines.length === 0 ? firstLineIndent : 0);
      const candidate = [];
      let lastBreak = -1;
      let lastSpace = -1;
      let end = start;
      while (end < units.length) {
        const unit = units[end];
        if (end > start && canBreakBefore(units, end)) {
          lastBreak = end;
          if (/^\s$/u.test(unit.text)) lastSpace = end;
        }
        appendRun(candidate, unit.text, unit.bold, unit.italic, unit.strike, unit.note, unit.under, unit.mark);
        if (measureRuns(candidate, measure) > availableWidth) {
          // Prefer a word boundary, then a legal character boundary. A sequence
          // wider than the whole line still needs to advance without clipping.
          if (wordBreak === "word" && lastSpace > start) end = lastSpace;
          else if (lastBreak > start) end = lastBreak;
          else if (end === start) end++;
          break;
        }
        end++;
      }
      lines.push(unitsToRuns(trimTrailingWhitespace(units.slice(start, end))));
      start = end;
      while (start < units.length && /^\s$/u.test(units[start].text)) start++;
    }
    return lines;
  }
  function wrapMarkdownText(text, maxWidth, measure, firstLineIndent = 0, wordBreak = "character", quoteInset = 0, bodySize = DEFAULT_STYLE.fontSize, notes = null) {
    const normalized = text.replace(/\r\n?/g, "\n");
    const isBlank = (line) => line.kind === "text" && !line.runs.length;
    const lines = [];
    // Notes that follow each other share one box, which hugs the paragraph above it.
    const addBox = (entries) => {
      while (lines.length && isBlank(lines.at(-1))) lines.pop();
      if (lines.at(-1)?.kind !== "comment") lines.push({ kind: "comment", runs: [], indent: 0, quote: false, fontSize: bodySize, entries: [] });
      const box = lines.at(-1).entries;
      for (const entry of entries) {
        if (!entry.label && box.length && !box.at(-1).label) box.at(-1).paragraphs.push(...entry.paragraphs);
        else box.push({ label: entry.label, paragraphs: [...entry.paragraphs] });
      }
    };
    const source = normalized.split("\n");
    const names = notes?.speakers?.names ?? [];
    const pairs = notes?.bilingual ? findPairs(source, names) : null;
    let afterPair = false;
    // Without a blank line after it, a pair still needs air before the next text.
    const push = (next, paired = false) => {
      if (afterPair && next.length && !isBlank(next[0])) next[0].gap = (next[0].gap ?? 0) + Math.round(bodySize * 1.15);
      afterPair = paired;
      lines.push(...next);
    };
    for (const [index, paragraph] of source.entries()) {
      if (pairs?.used.has(index)) {
        const unit = pairs.units.get(index);
        if (unit) push(wrapPair(unit), true);
        if (notes.box.length) {
          addBox(notes.box.splice(0));
          afterPair = false;
        }
        continue;
      }
      const comment = notes && paragraph.match(COMMENT_LINE);
      if (comment) {
        if (notes.style !== "hidden") addBox([{ label: "", paragraphs: [parseInlineMarkdown(comment[1])] }]);
        else while (lines.length && isBlank(lines.at(-1))) lines.pop();
        if (notes.style !== "hidden") afterPair = false;
        continue;
      }
      push(wrapParagraph(paragraph));
      if (notes?.box.length) addBox(notes.box.splice(0));
    }
    // A hidden comment can leave blank lines behind at the end.
    if (notes) while (lines.length > 1 && isBlank(lines.at(-1))) lines.pop();
    return lines;
    // The leading language at body size, then the other one smaller and quieter right below it.
    function wrapPair({ ko, en }) {
      const { mode, font } = notes.bilingual;
      const spoken = [...ko, ...en].some((index) => findSpeaker(source[index], names));
      const parse = (list) => list.map((index) => {
        let line = source[index].trimStart();
        // The name was typed in both languages, but only the registered one is known. Drop its twin.
        if (spoken && !findSpeaker(line, names)) line = line.replace(/^((?:>{1,2}\s*)?)(?:\*\*)?\p{L}[\p{L} .’'-]{0,29}(?:\*\*)?\s*[:：]\s*(?:\*\*)?(?=[“"‘'])/u, "$1");
        return parseMarkdownParagraph(line, notes);
      });
      // Parsed in drawing order, so footnote numbers run down the page.
      const [leading, following] = mode === "first" ? [en, ko] : [ko, en];
      const lead = parse(leading);
      // A person's colour goes to the leading language only, also when the name stands on the other line.
      const { speakers } = notes;
      const fills = speakers?.fills;
      if (speakers) speakers.fills = new Map();
      const follow = parse(following);
      if (speakers) speakers.fills = fills;
      const speakerOf = (list) => list.map((index) => findSpeaker(source[index], names)).find(Boolean);
      const fill = !speakerOf(leading) && fills?.get(speakerOf(following)?.name);
      if (fill) for (const item of lead) item.runs = markSpeech(item.runs, fill);
      const quote = [...lead, ...follow].some((item) => item.quote);
      const quoteIndent = quote ? quoteInset : 0;
      const leadSize = lead.every((item) => item.small) ? Math.round(bodySize * SMALL_TEXT_RATIO) : bodySize;
      const followSize = Math.max(13, Math.round(leadSize * NOTE_TEXT_RATIO));
      const indent = Math.round(firstLineIndent * leadSize / bodySize);
      const wrap = (item, english, size, follows) => {
        const face = english ? font : undefined;
        const measureLine = (value, bold, italic, _size, note) => measure(value, bold, italic, size, note, face);
        const wrapped = wrapRuns(item.runs, maxWidth - quoteIndent, measureLine, indent, english ? "word" : wordBreak);
        return wrapped.map((lineRuns, index) => ({
          kind: "text",
          runs: lineRuns,
          fontSize: size,
          font: face,
          follows,
          continues: index < wrapped.length - 1,
          indent: quoteIndent + (index === 0 ? indent : 0),
          quote
        }));
      };
      const below = follow.flatMap((item) => wrap(item, mode !== "first", followSize, true));
      below[0].pairTop = leadSize;
      return [...lead.flatMap((item) => wrap(item, mode === "first", leadSize, false)), ...below];
    }
    function wrapParagraph(paragraph) {
      // Block dividers are recognized before inline Markdown, so +++ never collides with emphasis.
      const parsed = parseMarkdownParagraph(paragraph.trimStart(), notes);
      if (parsed.kind !== "text") return [{ kind: parsed.kind, runs: [], indent: 0, quote: false, fontSize: bodySize }];
      const fontSize = parsed.small ? Math.round(bodySize * SMALL_TEXT_RATIO) : bodySize;
      const measureLine = (value, bold, italic, _size, note) => measure(value, bold, italic, fontSize, note);
      // Source indentation is replaced by the toggle; wrapped continuation lines stay flush.
      const quoteIndent = parsed.quote ? quoteInset : 0;
      const indent = parsed.runs.length ? Math.round(firstLineIndent * fontSize / bodySize) : 0;
      const wrapped = wrapRuns(parsed.runs, maxWidth - quoteIndent, measureLine, indent, wordBreak);
      return wrapped.map((lineRuns, index) => ({
        kind: "text",
        runs: lineRuns,
        fontSize,
        continues: index < wrapped.length - 1,
        indent: quoteIndent + (index === 0 ? indent : 0),
        quote: parsed.quote
      }));
    }
  }
  const NOTE_TEXT_RATIO = 0.71;
  // Center small lettering inside its line box instead of hanging it from the top.
  const noteBaseline = (size, lineHeight) => Math.round(lineHeight / 2 + size * 0.36);
  function layoutCommentBox(entries, width, bodySize, measure, wordBreak) {
    const size = Math.max(13, Math.round(bodySize * NOTE_TEXT_RATIO));
    const lineHeight = Math.round(size * 1.65);
    const labelSize = Math.max(11, Math.round(size * 0.82));
    const labelHeight = Math.round(labelSize * 1.45);
    const padX = Math.round(bodySize * 0.92);
    const padY = Math.round(bodySize * 0.68);
    const innerWidth = width - padX * 2;
    const asBox = (runs) => runs.map((run) => ({ ...run, note: "box" }));
    const boxLines = [];
    let height = padY;
    entries.forEach((entry, index) => {
      if (index) height += Math.round(size * 0.65);
      // Only a note names the word it explains. A comment is just its text.
      if (entry.label) {
        const label = [{ text: entry.label, bold: true, italic: false, strike: false, note: "box", under: false }];
        boxLines.push({ runs: fitRunsToWidth(label, innerWidth, measure, labelSize, "box"), fontSize: labelSize, dy: height + noteBaseline(labelSize, labelHeight), label: true });
        height += labelHeight + Math.round(size * 0.2);
      }
      for (const paragraph of entry.paragraphs) {
        for (const runs of wrapRuns(asBox(paragraph), innerWidth, (text, bold, italic) => measure(text, bold, italic, size, "box"), 0, wordBreak)) {
          boxLines.push({ runs, fontSize: size, dy: height + noteBaseline(size, lineHeight), label: false });
          height += lineHeight;
        }
      }
    });
    return { boxLines, boxHeight: height + padY, padX };
  }
  function layoutLegend(items, width, size, measure, centered) {
    const pad = Math.round(size * 0.45);
    const gap = Math.round(size * 0.6);
    const lineHeight = Math.round(size * 1.9);
    const lines = [];
    let x = Infinity;
    for (const { name, fill } of items) {
      const chip = measure(name, false, false, size, "number") + pad * 2;
      if (x + chip > width) {
        lines.push({ items: [], y: lines.length * lineHeight + noteBaseline(size, lineHeight), width: 0 });
        x = 0;
      }
      lines.at(-1).items.push({ name, fill, x, width: chip });
      lines.at(-1).width = x + chip;
      x += chip + gap;
    }
    if (centered) for (const line of lines) for (const item of line.items) item.x += (width - line.width) / 2;
    return { size, pad, lines, height: lines.length * lineHeight };
  }
  function layoutFootnotes(footnotes, width, bodySize, measure, wordBreak) {
    const size = Math.max(13, Math.round(bodySize * NOTE_TEXT_RATIO));
    const numberSize = Math.max(12, Math.round(bodySize * 0.62));
    const lineHeight = Math.round(size * 1.65);
    const indent = Math.ceil(measure(`${footnotes.length})`, false, false, numberSize, "number")) + Math.round(size * 0.6);
    const lines = [];
    const ruleY = Math.round(bodySize * 1.3);
    let height = ruleY + Math.round(bodySize * 0.8);
    footnotes.forEach((runs, index) => {
      if (index) height += Math.round(size * 0.35);
      wrapRuns(runs, width - indent, (text, bold, italic) => measure(text, bold, italic, size), 0, wordBreak).forEach((lineRuns, line) => {
        lines.push({ number: line ? "" : `${index + 1})`, runs: lineRuns, y: height + noteBaseline(size, lineHeight) });
        height += lineHeight;
      });
    });
    return { size, numberSize, indent, ruleY, lines, height };
  }
  function visibleMetadataRuns(metadata) {
    if (!metadata.enabled) return [];
    const visible = [
      { field: metadata.bot, bold: false },
      { field: metadata.model, bold: false },
      { field: metadata.preset, bold: false }
    ].filter(({ field }) => field.visible && field.value.trim());
    const runs = [];
    visible.forEach(({ field, bold }, index) => {
      if (index) appendRun(runs, "  ·  ");
      appendRun(runs, field.value.trim(), bold);
    });
    return runs;
  }
  function fitRunsToWidth(runs, maxWidth, measure, fontSize, note = null) {
    if (measureRuns(runs, measure, fontSize) <= maxWidth) return runs;
    const units = runsToUnits(runs);
    const ellipsis = { text: "…", bold: false, italic: false, note };
    while (units.length && measureRuns(unitsToRuns([...trimTrailingWhitespace(units), ellipsis]), measure, fontSize) > maxWidth) {
      units.pop();
    }
    return unitsToRuns([...trimTrailingWhitespace(units), ellipsis]);
  }
  function topPhotoHeight(photo, width) {
    if (photo?.placement !== "top" && photo?.placement !== "top-fade") return 0;
    const { image } = photo;
    return Math.max(1, Math.round(width * (image.naturalHeight || image.height) / (image.naturalWidth || image.width)));
  }
  function buildQuoteLayout(text, metadata, style, measureBody, measureMetadata, photo = null, noteStyle = "footnote", speakers = null, bilingual = null) {
    const contentLeft = style.padding;
    const contentRight = CANVAS_WIDTH - style.padding;
    const contentWidth = contentRight - contentLeft;
    const bodyFontSize = style.fontSize;
    const bodyLineHeight = Math.round(style.fontSize * style.lineHeight);
    const firstLineIndent = style.indent && style.align !== "center" ? bodyFontSize : 0;
    const quoteInset = Math.max(18, Math.round(bodyFontSize * 0.78));
    const cast = (speakers?.list ?? []).filter((item) => item.name);
    const notes = {
      style: noteStyle,
      footnotes: [],
      box: [],
      bilingual,
      paint: (value) => highlightFill(value, style, photo),
      speakers: cast.length ? {
        names: cast.map((item) => item.name),
        fills: new Map(speakers.highlight ? cast.map((item) => [item.name, highlightFill(item.color, style, photo)]) : []),
        used: new Set()
      } : null
    };
    const bodyRuns = wrapMarkdownText(text.trim(), contentWidth, measureBody, firstLineIndent, style.wordBreak, quoteInset, bodyFontSize, notes);
    const rawMetadataRuns = visibleMetadataRuns(metadata);
    const baseMetadataFontSize = Math.max(16, Math.round(style.fontSize * 0.5));
    const naturalMetadataWidth = measureRuns(rawMetadataRuns, measureMetadata, baseMetadataFontSize);
    const metadataFontSize = rawMetadataRuns.length && naturalMetadataWidth > contentWidth ? Math.max(MIN_METADATA_FONT_SIZE, Math.floor(baseMetadataFontSize * contentWidth / naturalMetadataWidth)) : baseMetadataFontSize;
    const metadataRuns = rawMetadataRuns.length ? fitRunsToWidth(rawMetadataRuns, contentWidth, measureMetadata, metadataFontSize) : [];
    const metadataLineHeight = Math.round(metadataFontSize * 1.55);
    let bodyHeight = 0;
    const bodyLines = bodyRuns.map(({ kind, runs, indent, quote, fontSize, continues, entries, font, follows, gap, pairTop }, index) => {
      if (kind === "comment") {
        const box = layoutCommentBox(entries, contentWidth, bodyFontSize, measureBody, style.wordBreak);
        const next = bodyRuns[index + 1];
        const y = bodyHeight + (index ? Math.round(bodyFontSize * 0.92) : 0);
        bodyHeight = y + box.boxHeight;
        // A blank line below already separates the box from the text.
        if (next && !(next.kind === "text" && !next.runs.length)) bodyHeight += Math.round(bodyFontSize * 0.75);
        return { kind, runs, quote, fontSize, y, text: "", contentLeft, contentWidth, tail: index > 0, ...box };
      }
      if (gap) bodyHeight += gap;
      // However loose the lines are set, a translation stays closer to its own line than to the next one.
      if (pairTop) bodyHeight += Math.round(pairTop * Math.min(0, 1.65 - style.lineHeight) + bodyFontSize * 0.3);
      const y = bodyHeight + fontSize;
      bodyHeight += Math.round(fontSize * (follows ? clamp(style.lineHeight, 1.45, 1.65) : style.lineHeight));
      return {
        kind, runs, quote, fontSize, y, font, follows,
        text: runs.map((run) => run.text).join(""),
        justify: style.align === "justify" && continues,
        contentLeft: contentLeft + indent,
        contentWidth: contentWidth - indent
      };
    });
    const footnotes = notes.footnotes.length ? layoutFootnotes(notes.footnotes, contentWidth, bodyFontSize, measureBody, style.wordBreak) : null;
    const footnotesTop = bodyHeight;
    if (footnotes) bodyHeight += footnotes.height;
    // Name only the people who speak on this page.
    const speaking = speakers?.highlight && speakers.legend ? cast.filter((item) => notes.speakers.used.has(item.name)) : [];
    const legend = speaking.length ? layoutLegend(speaking.map((item) => ({ name: item.name, fill: notes.speakers.fills.get(item.name) })), contentWidth, baseMetadataFontSize, measureBody, style.align === "center") : null;
    const legendHeight = legend ? legend.height + (metadataRuns.length ? 8 : 0) : 0;
    const hasFooter = metadataRuns.length > 0 || Boolean(legend);
    // The footnote rule already divides the page; a second short one below it is noise.
    const showDivider = hasFooter && metadata.divider && !footnotes;
    const metadataGap = hasFooter ? showDivider ? DIVIDER_LEAD + DIVIDER_TRAIL : footnotes ? 32 : BARE_METADATA_GAP : 0;
    const metadataHeight = metadataRuns.length ? metadataLineHeight : 0;
    const blockHeight = bodyHeight + metadataGap + legendHeight + metadataHeight;
    const bottomPadding = Math.round(style.padding * BOTTOM_PADDING_RATIO);
    const bottomReduction = style.padding - bottomPadding;
    const balancedHeight = Math.max(MIN_CANVAS_HEIGHT, Math.ceil(style.padding * 2 + blockHeight));
    // Keep the text panel's padding and minimum height independent of the photo.
    const photoHeight = topPhotoHeight(photo, CANVAS_WIDTH);
    const height = photoHeight + balancedHeight - bottomReduction;
    if (height > MAX_CANVAS_HEIGHT) throw new LayoutTooTallError(height);
    const topPadding = balancedHeight === MIN_CANVAS_HEIGHT ? Math.max(style.padding, Math.round((balancedHeight - blockHeight) / 2)) : style.padding;
    const startY = photoHeight + topPadding;
    for (const line of bodyLines) line.y += startY;
    if (footnotes) {
      footnotes.ruleY += startY + footnotesTop;
      for (const line of footnotes.lines) line.y += startY + footnotesTop;
    }
    const dividerY = showDivider ? startY + bodyHeight + DIVIDER_LEAD : null;
    if (legend) for (const line of legend.lines) line.y += startY + bodyHeight + metadataGap;
    const metadataStartY = startY + bodyHeight + metadataGap + legendHeight + metadataFontSize;
    const metadataLines = metadataRuns.length ? [{ text: metadataRuns.map((run) => run.text).join(""), runs: metadataRuns, y: metadataStartY }] : [];
    return {
      width: CANVAS_WIDTH,
      height,
      photoHeight,
      bodyLines,
      footnotes,
      legend,
      metadataLines,
      bodyFontSize,
      bodyLineHeight,
      metadataFontSize,
      metadataLineHeight,
      contentLeft,
      contentRight,
      contentWidth,
      dividerY
    };
  }
  const alignCenter = '<svg\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n  class="icon icon-tabler icons-tabler-outline icon-tabler-align-center"\n>\n  <path stroke="none" d="M0 0h24v24H0z" fill="none" />\n  <path d="M4 6l16 0" />\n  <path d="M8 12l8 0" />\n  <path d="M6 18l12 0" />\n</svg>';
  const alignLeft = '<svg\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n  class="icon icon-tabler icons-tabler-outline icon-tabler-align-left"\n>\n  <path stroke="none" d="M0 0h24v24H0z" fill="none" />\n  <path d="M4 6l16 0" />\n  <path d="M4 12l10 0" />\n  <path d="M4 18l14 0" />\n</svg>';
  const arrowDown = '<svg\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n  class="icon icon-tabler icons-tabler-outline icon-tabler-arrow-down"\n>\n  <path stroke="none" d="M0 0h24v24H0z" fill="none" />\n  <path d="M12 5l0 14" />\n  <path d="M18 13l-6 6" />\n  <path d="M6 13l6 6" />\n</svg>';
  const arrowLeft = '<svg\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n  class="icon icon-tabler icons-tabler-outline icon-tabler-arrow-left"\n>\n  <path stroke="none" d="M0 0h24v24H0z" fill="none" />\n  <path d="M5 12l14 0" />\n  <path d="M5 12l6 6" />\n  <path d="M5 12l6 -6" />\n</svg>';
  const arrowUp = '<svg\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n  class="icon icon-tabler icons-tabler-outline icon-tabler-arrow-up"\n>\n  <path stroke="none" d="M0 0h24v24H0z" fill="none" />\n  <path d="M12 5l0 14" />\n  <path d="M18 11l-6 -6" />\n  <path d="M6 11l6 -6" />\n</svg>';
  const arrowsMaximize = '<svg\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n  class="icon icon-tabler icons-tabler-outline icon-tabler-arrows-maximize"\n>\n  <path stroke="none" d="M0 0h24v24H0z" fill="none" />\n  <path d="M16 4l4 0l0 4" />\n  <path d="M14 10l6 -6" />\n  <path d="M8 20l-4 0l0 -4" />\n  <path d="M4 20l6 -6" />\n  <path d="M16 20l4 0l0 -4" />\n  <path d="M14 14l6 6" />\n  <path d="M8 4l-4 0l0 4" />\n  <path d="M4 4l6 6" />\n</svg>';
  const chevronDown = '<svg\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n  class="icon icon-tabler icons-tabler-outline icon-tabler-chevron-down"\n>\n  <path stroke="none" d="M0 0h24v24H0z" fill="none" />\n  <path d="M6 9l6 6l6 -6" />\n</svg>';
  const chevronUp = '<svg\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n  class="icon icon-tabler icons-tabler-outline icon-tabler-chevron-up"\n>\n  <path stroke="none" d="M0 0h24v24H0z" fill="none" />\n  <path d="M6 15l6 -6l6 6" />\n</svg>';
  const settings = '<svg\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n  class="icon icon-tabler icons-tabler-outline icon-tabler-settings"\n>\n  <path stroke="none" d="M0 0h24v24H0z" fill="none" />\n  <path d="M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065" />\n  <path d="M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" />\n</svg>';
  const x = '<svg\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n  class="icon icon-tabler icons-tabler-outline icon-tabler-x"\n>\n  <path stroke="none" d="M0 0h24v24H0z" fill="none" />\n  <path d="M18 6l-12 12" />\n  <path d="M6 6l12 12" />\n</svg>';
  function prepareIcon(svg) {
    return svg.replace('width="24"', 'width="20" aria-hidden="true" focusable="false"').replace('height="24"', 'height="20"').replace('stroke-width="2"', 'stroke-width="1.5"');
  }
  // Only fixed path data from the editor is used here. The Korean label supplies the accessible name.
  function settingIcon(path) {
    return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;
  }
  const ICONS = {
    quote: settingIcon("M5 5v14M10 8h9M10 12h9M10 16h6"),
    line: settingIcon("M3 12h18"),
    dots: settingIcon("M5 12h.1M12 12h.1M19 12h.1"),
    latin: settingIcon("M3 18 8.5 5 14 18M5 13.5h7M21 11v7M21 14.5a3 3.5 0 1 1-6 0 3 3.5 0 0 1 6 0"),
    marker: settingIcon("M4 20h7M14 4l6 6-9 9H6v-5zM11 7l6 6"),
    people: settingIcon("M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8"),
    note: settingIcon("M4 6h9M4 12h7M4 18h16M17 5l2-1.5V11m-2 0h4"),
    comment: settingIcon("M4 5h16v11h-9l-4 4v-4H4zM8 9h8M8 12h5"),
    wrap: settingIcon("M3 5h18M3 11h14a4 4 0 0 1 0 8h-5m3-3-3 3 3 3M3 18h4"),
    indent: settingIcon("M3 5h18M3 19h18M12 10h9m-9 4h9M3 9l4 3-4 3"),
    layers: settingIcon("M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"),
    fade: settingIcon("M3 4h18M3 9h8m2 0h8M3 14h3m3 0h3m3 0h3m3 0h.1M3 19h.1m6 0h.1m6 0h.1m6 0h.1"),
    base: settingIcon("M3 4h18v16H3zM3 14h18M8 14l-5 5m11-5-6 6m12-6-6 6"),
    direction: settingIcon("M5 19 19 5M8 5h11v11"),
    texture: settingIcon("M4 4h1m6 0h1m6 0h1M7 8h1m6 0h1M4 12h1m6 0h1m6 0h1M7 16h1m6 0h1M4 20h1m6 0h1m6 0h1"),
    overlay: settingIcon("M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zm0 0v18m3-17v16m3-14v12"),
    corner: settingIcon("M4 20V11a7 7 0 0 1 7-7h9M4 4h.1M9 20h.1M14 20h.1M20 20h.1M20 15h.1M20 10h.1"),
    typeSize: settingIcon("M3 19 9 5l6 14M5 14h8M19 5v14m-2-2 2 2 2-2M17 7l2-2 2 2"),
    lineHeight: settingIcon("M5 4v16M2 7l3-3 3 3M2 17l3 3 3-3M11 5h10m-10 7h10m-10 7h10"),
    ink: settingIcon("M5 16 12 3l7 13M8 11h8M3 20h18"),
    margin: settingIcon("M3 4v16M21 4v16M7 7h10M7 12h10M7 17h10"),
    link: settingIcon("M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2"),
    type: prepareIcon('<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V4h18v3M12 4v16m-4 0h8"/></svg>'),
    sliders: prepareIcon('<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7h18M8 4v6M3 17h18m-5-3v6"/></svg>'),
    sun: prepareIcon('<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>'),
    moon: prepareIcon('<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M21.5 14.8A10 10 0 0 1 9.2 2.5a9.95 9.95 0 1 0 12.3 12.3Z"/></svg>'),
    photo: prepareIcon('<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="M3 18l5-5 4 3 5-6 5 5"/></svg>'),
    alignCenter: prepareIcon(alignCenter),
    alignLeft: prepareIcon(alignLeft),
    alignJustify: prepareIcon('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" class="icon icon-tabler icon-tabler-align-justified"><path d="M4 6h16M4 12h16M4 18h16"/></svg>'),
    arrowDown: prepareIcon(arrowDown),
    arrowLeft: prepareIcon(arrowLeft),
    arrowUp: prepareIcon(arrowUp),
    arrowsMaximize: prepareIcon(arrowsMaximize),
    chevronDown: prepareIcon(chevronDown),
    chevronUp: prepareIcon(chevronUp),
    settings: prepareIcon(settings),
    x: prepareIcon(x)
  };
  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  function applyReplacementRules(text, rules) {
    let next = text;
    let count = 0;
    const perRule = [];
    for (const rule of rules) {
      if (!rule.find) {
        perRule.push(0);
        continue;
      }
      const expression = new RegExp(escapeRegExp(rule.find), rule.caseSensitive ? "gu" : "giu");
      let ruleCount = 0;
      next = next.replace(expression, () => {
        ruleCount += 1;
        return rule.replace;
      });
      perRule.push(ruleCount);
      count += ruleCount;
    }
    return { text: next, count, perRule };
  }
  const BUNDLED_FONT_FAMILIES = {
    serif: "Log Capture Serif",
    ridi: "Log Capture RIDI Batang",
    maru: "Log Capture Maru Buri",
    gowun: "Log Capture Gowun Batang",
    nanum: "Log Capture Nanum Myeongjo",
    iropke: "Log Capture Iropke Batang",
    sans: "Log Capture Sans",
    rounded: "Log Capture Rounded",
    mono: "Log Capture Mono"
  };
  const FONT_STACKS = {
    serif: `"${BUNDLED_FONT_FAMILIES.serif}", "Noto Serif KR", "AppleMyungjo", "Songti KR", serif`,
    ridi: `"${BUNDLED_FONT_FAMILIES.ridi}", "RIDIBatang", "Noto Serif KR", "AppleMyungjo", serif`,
    maru: `"${BUNDLED_FONT_FAMILIES.maru}", "MaruBuri", "Noto Serif KR", "AppleMyungjo", serif`,
    gowun: `"${BUNDLED_FONT_FAMILIES.gowun}", "Gowun Batang", "Noto Serif KR", "AppleMyungjo", serif`,
    nanum: `"${BUNDLED_FONT_FAMILIES.nanum}", "Nanum Myeongjo", "NanumMyeongjo", "Noto Serif KR", "AppleMyungjo", serif`,
    iropke: `"${BUNDLED_FONT_FAMILIES.iropke}", "Iropke Batang", "Noto Serif KR", "AppleMyungjo", serif`,
    sans: `"${BUNDLED_FONT_FAMILIES.sans}", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", sans-serif`,
    rounded: `"${BUNDLED_FONT_FAMILIES.rounded}", ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", sans-serif`,
    mono: `"${BUNDLED_FONT_FAMILIES.mono}", ui-monospace, "SFMono-Regular", "SF Mono", Menlo, monospace`
  };
  const CDN_ROOT = "https://cdn.jsdelivr.net/fontsource/fonts";
  // Exact npm versions, so a font can never change under a saved work.
  const NPM_ROOT = "https://cdn.jsdelivr.net/npm";
  const koreanFont = (family, pkg, name, bold = "700") => [["400", "400"], ["700", bold]].map(([weight, file]) => ({
    family,
    weight,
    url: `${NPM_ROOT}/${pkg}/files/${name}-korean-${file}-normal.woff2`
  }));
  const FONT_DEFINITIONS = {
    maru: [["400", "Regular"], ["700", "Bold"]].map(([weight, name]) => ({
      family: BUNDLED_FONT_FAMILIES.maru,
      weight,
      url: `${NPM_ROOT}/@kfonts/maruburi@0.1.0/MaruBuri-${name}.woff2`
    })),
    gowun: koreanFont(BUNDLED_FONT_FAMILIES.gowun, "@fontsource/gowun-batang@5.3.1", "gowun-batang"),
    nanum: koreanFont(BUNDLED_FONT_FAMILIES.nanum, "@fontsource/nanum-myeongjo@5.3.1", "nanum-myeongjo", "800"),
    iropke: [{
      family: BUNDLED_FONT_FAMILIES.iropke,
      weight: "400",
      sources: [{ url: `${NPM_ROOT}/@noonnu/iropke-batang@0.1.0/fonts/iropke-batang-400.woff`, format: "woff" }]
    }],
    serif: [
      {
        family: BUNDLED_FONT_FAMILIES.serif,
        weight: "400",
        url: `${CDN_ROOT}/noto-serif-kr@5.3.0/korean-400-normal.woff2`
      },
      {
        family: BUNDLED_FONT_FAMILIES.serif,
        weight: "700",
        url: `${CDN_ROOT}/noto-serif-kr@5.3.0/korean-700-normal.woff2`
      }
    ],
    ridi: [
      {
        family: BUNDLED_FONT_FAMILIES.ridi,
        weight: "400",
        sources: [
          { url: "https://cdn.jsdelivr.net/gh/TetraTheta/RIDIBatang-subset/dist/webfont/RIDIBatang-subset.woff2", format: "woff2" },
          { url: "https://ridicorp.com/wp-content/themes/ridicorp/css/font/RIDIBatang.otf", format: "opentype" }
        ]
      }
    ],
    sans: [
      {
        family: BUNDLED_FONT_FAMILIES.sans,
        weight: "400",
        url: `${CDN_ROOT}/noto-sans-kr@5.3.0/korean-400-normal.woff2`
      },
      {
        family: BUNDLED_FONT_FAMILIES.sans,
        weight: "500",
        url: `${CDN_ROOT}/noto-sans-kr@5.3.0/korean-500-normal.woff2`
      },
      {
        family: BUNDLED_FONT_FAMILIES.sans,
        weight: "700",
        url: `${CDN_ROOT}/noto-sans-kr@5.3.0/korean-700-normal.woff2`
      }
    ],
    rounded: [
      {
        family: BUNDLED_FONT_FAMILIES.rounded,
        weight: "400",
        url: `${CDN_ROOT}/jua@5.3.0/korean-400-normal.woff2`
      }
    ],
    mono: [
      {
        family: BUNDLED_FONT_FAMILIES.mono,
        weight: "400",
        url: `${CDN_ROOT}/nanum-gothic-coding@5.3.0/korean-400-normal.woff2`
      },
      {
        family: BUNDLED_FONT_FAMILIES.mono,
        weight: "700",
        url: `${CDN_ROOT}/nanum-gothic-coding@5.3.0/korean-700-normal.woff2`
      }
    ]
  };
  // Letters only: digits and punctuation stay with the Korean face, so Korean sentences do not change.
  // `scale` brings each design's lowercase to the height of the Hangul beside it.
  const LATIN_FONTS = {
    garamond: { family: "Log Capture Latin Garamond", name: "eb-garamond", regular: 400, scale: 117 },
    cormorant: { family: "Log Capture Latin Cormorant", name: "cormorant-garamond", regular: 500, scale: 120 },
    crimson: { family: "Log Capture Latin Crimson", name: "crimson-pro", regular: 400, scale: 112 },
    baskerville: { family: "Log Capture Latin Baskerville", name: "libre-baskerville", regular: 400, scale: 90 },
    playfair: { family: "Log Capture Latin Playfair", name: "playfair-display", regular: 400, scale: 92 }
  };
  const SERIF_FONTS = ["serif", "ridi", "maru", "gowun", "nanum", "iropke"];
  /**
   * A whole English line takes digits and punctuation from the Latin face too. With no Latin font chosen,
   * a book face gets EB Garamond; other faces keep their own letters.
   */
  function englishFont(style) {
    const key = LATIN_FONTS[style.latinFont] ? style.latinFont : SERIF_FONTS.includes(style.font) ? "garamond" : null;
    return key ? { ...style, english: key } : style;
  }
  const latinSheets = new Set();
  // Declared as CSS because FontFace has no portable size-adjust. The browser fetches a file only when it is used.
  function declareLatinFont(key, whole = false) {
    const font = LATIN_FONTS[key];
    const id = whole ? `${key}:whole` : key;
    if (!font || latinSheets.has(id)) return;
    latinSheets.add(id);
    const family = whole ? `${font.family} Whole` : font.family;
    const range = whole ? "U+0020-007E, U+00A0-00FF, U+2010-2027, U+2030-203A" : "U+0041-005A, U+0061-007A, U+00C0-00D6, U+00D8-00F6, U+00F8-00FF";
    const sheet = document.createElement("style");
    sheet.textContent = [[400, font.regular], [700, 700]].flatMap(([weight, file]) => ["normal", "italic"].map((slant) => `@font-face { font-family: "${family}"; font-weight: ${weight}; font-style: ${slant}; size-adjust: ${font.scale}%; unicode-range: ${range}; src: url("${NPM_ROOT}/@fontsource/${font.name}@5.3.1/files/${font.name}-latin-${file}-${slant}.woff2") format("woff2"); }`)).join("\n");
    document.head.appendChild(sheet);
  }
  const METADATA_FONT = FONT_DEFINITIONS.sans.find((definition) => definition.weight === "500");
  const FONT_LOAD_TIMEOUT_MS = 1e4;
  const customStylesheets = new Map();
  function stripWebFontStyleTag(source) {
    const wrapped = source.trim().match(/^<style\b[^>]*>([\s\S]*?)<\/style\s*>$/i);
    return wrapped ? wrapped[1].trim() : source;
  }
  function parseWebFontUrl(source) {
    const value = stripWebFontStyleTag(source).trim();
    // Accept exactly one stylesheet URL or @import; never insert arbitrary CSS/HTML.
    const imported = value.match(/^@import\s+(?:url\(\s*(?:"([^"\r\n]+)"|'([^'\r\n]+)'|([^\s"'()]+))\s*\)|"([^"\r\n]+)"|'([^'\r\n]+)')\s*;?\s*$/i);
    const address = imported ? imported.slice(1).find((part) => part !== void 0) : value;
    let url;
    try {
      url = new URL(address);
    } catch {
      throw new Error("웹폰트 주소가 올바르지 않습니다.");
    }
    if (url.protocol !== "https:" || url.username || url.password || /\.(?:woff2?|ttf|otf)(?:$|\/)/i.test(url.pathname)) {
      throw new Error("폰트 파일이나 HTML 대신 HTTPS로 시작하는 웹폰트 CSS 주소를 입력해 주세요.");
    }
    return url;
  }
  function unquoteFontFamily(value) {
    return value.trim().replace(/^(["'])(.*)\1$/, "$2");
  }
  function customFontFamily(style) {
    let family = unquoteFontFamily(style.webFontFamily || "");
    if (!family) {
      const url = parseWebFontUrl(style.webFontSource || "");
      if (url.hostname === "fonts.googleapis.com") family = (url.searchParams.get("family") || "").split(/[:|]/)[0].trim();
    }
    if (!family || /[;{},\n\r\x00-\x1f]/.test(family)) {
      throw new Error("적용할 글꼴명 하나를 입력해 주세요. 예: Noto Serif KR");
    }
    return family;
  }
  function loadCustomStylesheet(url) {
    const key = url.href;
    if (customStylesheets.has(key)) return customStylesheets.get(key);
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = key;
    const loaded = new Promise((resolve, reject) => {
      link.onload = () => resolve();
      link.onerror = () => reject(new Error("웹폰트 CSS를 불러오지 못했습니다. 주소와 연결 상태를 확인해 주세요."));
      document.head.appendChild(link);
    });
    const pending = waitWithTimeout(loaded).catch((error) => {
      link.remove();
      customStylesheets.delete(key);
      throw error;
    }).finally(() => {
      link.onload = null;
      link.onerror = null;
    });
    customStylesheets.set(key, pending);
    return pending;
  }
  const fontLoads = /* @__PURE__ */ new Map();
  function loadFont(definition) {
    const key = `${definition.family}:${definition.weight}`;
    const existing = fontLoads.get(key);
    if (existing) return existing;
    if (typeof FontFace === "undefined" || typeof document === "undefined" || !("fonts" in document)) {
      return Promise.resolve();
    }
    const source = Array.isArray(definition.sources)
      ? definition.sources.map((item) => `url(${item.url}) format("${item.format}")`).join(", ")
      : `url(${definition.url}) format("woff2")`;
    const pending = new FontFace(
      definition.family,
      source,
      { style: "normal", weight: definition.weight }
    ).load().then((face) => {
      document.fonts.add(face);
    });
    fontLoads.set(key, pending);
    void pending.catch(() => fontLoads.delete(key));
    return pending;
  }
  async function waitWithTimeout(pending) {
    let timer;
    const timeout = new Promise((_resolve, reject) => {
      timer = window.setTimeout(() => reject(new Error("웹폰트 로딩 시간이 초과되었습니다.")), FONT_LOAD_TIMEOUT_MS);
    });
    try {
      await Promise.race([pending, timeout]);
    } finally {
      if (timer !== void 0) window.clearTimeout(timer);
    }
  }
  async function ensureCanvasFonts(style, bodyText, metadataText, hasNotes = false, english = null) {
    declareLatinFont(style.latinFont);
    if (english?.english) declareLatinFont(english.english, true);
    const custom = style.font === "custom";
    if (custom) {
      const url = parseWebFontUrl(style.webFontSource);
      const family = customFontFamily(style);
      if (typeof document === "undefined" || !("fonts" in document)) {
        throw new Error("현재 환경에서는 사용자 웹폰트를 지원하지 않습니다.");
      }
      await loadCustomStylesheet(url);
      const knownFamily = Array.from(document.fonts).some((face) => unquoteFontFamily(face.family).toLowerCase() === family.toLowerCase());
      if (!knownFamily) throw new Error(`CSS에서 '${family}' 글꼴을 찾지 못했습니다. 글꼴명을 확인해 주세요.`);
    }
    try {
      await waitWithTimeout(Promise.all([
        ...(FONT_DEFINITIONS[style.font] || []).map(loadFont),
        ...(hasNotes ? FONT_DEFINITIONS.sans : []).map(loadFont),
        loadFont(METADATA_FONT)
      ]).then(() => void 0));
    } catch {
    }
    if (typeof document === "undefined" || !("fonts" in document)) return;
    // Google Fonts splits Korean into unicode-range subsets. Load the actual text,
    // including bold+italic, before measuring, so drawing cannot change line widths.
    const sample = Array.from(new Set(Array.from(bodyText + " Aa“”"))).join("");
    try {
      await waitWithTimeout(Promise.all([
        ...[[false, false], [true, false], [false, true], [true, true]].map(([bold, italic]) =>
          document.fonts.load(fontValue(style.fontSize, style, bold, italic), sample)
        ),
        ...(english ? [[false, false], [true, false], [false, true], [true, true]] : []).map(([bold, italic]) =>
          document.fonts.load(fontValue(style.fontSize, english, bold, italic), sample)
        ),
        ...[false, true].map((bold) => document.fonts.load(
          fontValue(Math.max(16, Math.round(style.fontSize * 0.5)), "sans", bold, false, 500),
          metadataText || " Aa"
        ))
      ]));
    } catch (error) {
      if (custom) throw new Error(`웹폰트를 불러오지 못했습니다. ${error instanceof Error ? error.message : "주소와 연결 상태를 확인해 주세요."}`);
    }
  }
  function seededRandom(seed) {
    let state = seed >>> 0;
    return () => {
      state = state * 1664525 + 1013904223 >>> 0;
      return state / 4294967296;
    };
  }
  // Generate seamless tiles once; drawing a pattern keeps long captures inexpensive.
  const textureTiles = /* @__PURE__ */ new Map();
  function sampleTextureField(field, cells, x, y, size) {
    const gx = x * cells / size;
    const gy = y * cells / size;
    const ix = Math.floor(gx);
    const iy = Math.floor(gy);
    const fx = gx - ix;
    const fy = gy - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const nextX = (ix + 1) % cells;
    const nextY = (iy + 1) % cells;
    const top = field[iy * cells + ix] * (1 - sx) + field[iy * cells + nextX] * sx;
    const bottom = field[nextY * cells + ix] * (1 - sx) + field[nextY * cells + nextX] * sx;
    return top * (1 - sy) + bottom * sy;
  }
  function getTextureTile(texture) {
    if (textureTiles.has(texture)) return textureTiles.get(texture);
    const size = 512;
    const tile = document.createElement("canvas");
    tile.width = tile.height = size;
    const context = tile.getContext("2d");
    if (!context) return null;
    const random = seededRandom(texture === "paper" ? 194731 : 837219);
    const paper = texture === "paper";
    const coarse = paper ? Array.from({ length: 64 }, () => random() * 2 - 1) : null;
    const medium = paper ? Array.from({ length: 1024 }, () => random() * 2 - 1) : null;
    const pixels = context.createImageData(size, size);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const value = paper
          ? (random() + random() - 1) * 0.16 + sampleTextureField(coarse, 8, x, y, size) * 0.06 + sampleTextureField(medium, 32, x, y, size) * 0.04
          : (random() * 2 - 1) * 0.3;
        const offset = (y * size + x) * 4;
        const shade = value < 0 ? 0 : 255;
        pixels.data[offset] = pixels.data[offset + 1] = pixels.data[offset + 2] = shade;
        pixels.data[offset + 3] = Math.round(Math.abs(value) * 255);
      }
    }
    // Use putImageData only on the tile, so target clipping and opacity remain intact.
    context.putImageData(pixels, 0, 0);
    if (paper) {
      context.lineCap = "round";
      for (let index = 0; index < 1100; index += 1) {
        const x = random() * size;
        const y = random() * size;
        const length = 2 + random() * 9;
        const angle = random() * Math.PI * 2;
        const dx = Math.cos(angle) * length;
        const dy = Math.sin(angle) * length;
        const bend = (random() - 0.5) * 2;
        context.strokeStyle = random() < 0.5 ? "rgba(0,0,0,0.2)" : "rgba(255,255,255,0.2)";
        context.lineWidth = 0.45 + random() * 0.5;
        const offsetsX = x < length + 2 ? [0, size] : x > size - length - 2 ? [0, -size] : [0];
        const offsetsY = y < length + 2 ? [0, size] : y > size - length - 2 ? [0, -size] : [0];
        for (const ox of offsetsX) {
          for (const oy of offsetsY) {
            context.beginPath();
            context.moveTo(x + ox, y + oy);
            context.quadraticCurveTo(x + ox + dx / 2 + bend, y + oy + dy / 2 - bend, x + ox + dx, y + oy + dy);
            context.stroke();
          }
        }
      }
    }
    textureTiles.set(texture, tile);
    return tile;
  }
  function drawTexture(context, width, height, texture, strength = 0.5) {
    strength = clamp(Number.isFinite(strength) ? strength : 0.5, 0, 1);
    if (texture === "none" || strength === 0) return;
    if (texture === "noise" || texture === "paper") {
      const tile = getTextureTile(texture);
      const pattern = tile && context.createPattern(tile, "repeat");
      if (!pattern) return;
      context.save();
      context.globalAlpha *= strength;
      context.fillStyle = pattern;
      context.fillRect(0, 0, width, height);
      context.restore();
      return;
    }
    if (texture !== "stars") return;
    const random = seededRandom(width * 31 + height * 17);
    // A missing/50% strength preserves the original stars appearance.
    const gain = strength * 2;
    context.save();
    context.fillStyle = `rgba(255,255,255,${0.48 * gain})`;
    const count = Math.min(900, Math.max(100, Math.round(width * height / 6200)));
    for (let index = 0; index < count; index += 1) {
      const radius = random() < 0.92 ? 0.7 : 1.4;
      context.beginPath();
      context.arc(random() * width, random() * height, radius, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }
  function clipRoundedCorners(context, width, height, radius) {
    const limit = Math.min(radius, width / 2, height / 2);
    if (limit <= 0) return;
    context.beginPath();
    context.moveTo(limit, 0);
    context.lineTo(width - limit, 0);
    context.arcTo(width, 0, width, limit, limit);
    context.lineTo(width, height - limit);
    context.arcTo(width, height, width - limit, height, limit);
    context.lineTo(limit, height);
    context.arcTo(0, height, 0, height - limit, limit);
    context.lineTo(0, limit);
    context.arcTo(0, 0, limit, 0, limit);
    context.closePath();
    context.clip();
  }
  function renderStyleThumbnail(canvas, style, swatchOnly = false) {
    const width = swatchOnly ? 98 : 144;
    const height = swatchOnly ? 76 : 144;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return;
    clipRoundedCorners(context, width, height, style.cornerRadius * width / CANVAS_WIDTH);
    drawStyleBackground(context, width, height, style);
    drawOverlay(context, width, height, style.overlay);
    if (swatchOnly) {
      context.fillStyle = style.textColor;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = fontValue(38, style, false, false);
      context.fillText("가", width / 2, height * 0.53);
      return;
    }
    const fontSize = Math.max(18, Math.min(30, Math.round(style.fontSize * 0.55)));
    const inset = Math.max(14, Math.min(30, Math.round(style.padding * 0.24)));
    context.fillStyle = style.textColor;
    context.textBaseline = "middle";
    context.textAlign = style.align === "center" ? "center" : "left";
    context.font = fontValue(fontSize, style, false, false);
    const x2 = style.align === "center" ? width / 2 : inset;
    context.fillText("가 Aa", x2, height * 0.43, width - inset * 2);
    context.globalAlpha = 0.62;
    context.font = fontValue(Math.max(12, Math.round(fontSize * 0.52)), "sans", true, false, 500);
    context.fillText("PRESET", x2, height * 0.7, width - inset * 2);
    context.globalAlpha = 1;
  }
  function drawStyleBackground(context, width, height, style) {
    // When compositing behind the faded photo, paint the texture before the opaque base.
    const behindPhoto = context.globalCompositeOperation === "destination-over";
    if (behindPhoto) drawTexture(context, width, height, style.background.texture, style.background.textureStrength);
    if (style.background.kind === "gradient") {
      const { gradientDirection: direction, color1, color2 } = style.background;
      const gradient = context.createLinearGradient(0, 0, direction === "vertical" ? 0 : width, direction === "horizontal" ? 0 : height);
      gradient.addColorStop(0, color1);
      gradient.addColorStop(1, color2);
      context.fillStyle = gradient;
    } else {
      context.fillStyle = style.background.color1;
    }
    context.fillRect(0, 0, width, height);
    if (!behindPhoto) drawTexture(context, width, height, style.background.texture, style.background.textureStrength);
  }
  function drawPhoto(context, { image, placement, fadeSteps }, { width, height, photoHeight }, fadeOverlay = 0) {
    if (photoHeight) {
      context.drawImage(image, 0, 0, width, photoHeight);
      if (placement === "top-fade") {
        const fade = context.createLinearGradient(0, 0, 0, photoHeight);
        const black = (opacity) => "rgba(0,0,0," + opacity + ")";
        if (fadeSteps === PHOTO_FADE_STEPS) {
          const start = 0.72;
          const bandWidth = (1 - start) / fadeSteps;
          for (let i = 0; i < fadeSteps; i++) {
            const t = i / (fadeSteps - 1);
            const shade = black(t * t * (3 - 2 * t));
            fade.addColorStop(start + i * bandWidth, shade);
            // Keep adjacent stops distinct for renderers that reorder equal offsets.
            fade.addColorStop(start + (i + 1) * bandWidth - 1e-6, shade);
          }
        } else {
          const start = 0.45;
          const end = 0.95;
          for (let i = 0; i < 16; i++) {
            const t = i / 16;
            fade.addColorStop(start + (end - start) * t, black(t * t * (3 - 2 * t)));
          }
          fade.addColorStop(end, "#000");
        }
        fade.addColorStop(1, "#000");
        context.save();
        context.globalCompositeOperation = "destination-out";
        context.fillStyle = fade;
        context.fillRect(0, 0, width, photoHeight);
        if (fadeOverlay > 0) {
          // Reuse the black mask, which stays opaque below the photo. Add only
          // the overlay's share of the removed alpha, preserving the photo RGB.
          // The background will fill the remaining transparency in one fade.
          context.globalCompositeOperation = "lighter";
          context.globalAlpha = fadeOverlay;
          context.fillRect(0, 0, width, height);
        }
        context.restore();
      }
      return;
    }
    const sourceWidth = image.naturalWidth || image.width;
    const sourceHeight = image.naturalHeight || image.height;
    const scale = Math.max(width / sourceWidth, height / sourceHeight);
    const drawnWidth = sourceWidth * scale;
    const drawnHeight = sourceHeight * scale;
    context.drawImage(image, (width - drawnWidth) / 2, (height - drawnHeight) / 2, drawnWidth, drawnHeight);
  }
  function drawOverlay(context, width, height, opacity, top = 0, transition = 0) {
    if (opacity <= 0) return;
    const shade = `rgba(0, 0, 0, ${opacity})`;
    if (transition > 0) {
      // Ramp only inside the text margin. The photo itself must never darken.
      const overlay = context.createLinearGradient(0, top, 0, top + transition);
      overlay.addColorStop(0, "transparent");
      // A shorter margin needs a softer onset to avoid a seam below the photo.
      if (transition < 48) overlay.addColorStop(0.25, `rgba(0, 0, 0, ${opacity * 0.125})`);
      overlay.addColorStop(1, shade);
      context.fillStyle = overlay;
    } else {
      context.fillStyle = shade;
    }
    context.fillRect(0, top, width, height - top);
  }
  function fontValue(fontSize, font, bold, italic, baseWeight = 400) {
    const weight = bold ? 700 : baseWeight;
    const key = typeof font === "string" ? font : font.font;
    let stack = FONT_STACKS[key] || FONT_STACKS.serif;
    if (key === "custom" && typeof font === "object") {
      try {
        stack = `${JSON.stringify(customFontFamily(font))}, "Noto Serif KR", serif`;
      } catch {
        // Incomplete settings must not break preset thumbnails; full renders report the error.
      }
    }
    const latin = typeof font === "object" && LATIN_FONTS[font.english ?? font.latinFont];
    return `${italic ? "italic " : ""}${weight} ${fontSize}px ${latin ? `"${latin.family}${font.english ? " Whole" : ""}", ` : ""}${stack}`;
  }
  // Annotations use the sans face at every body font, so they read as notes and not as the log.
  function runFont(fontSize, font, bold, italic, note, baseWeight = 400) {
    if (!note) return fontValue(fontSize, font, bold, italic, baseWeight);
    if (note === "mark") return fontValue(Math.max(10, Math.round(fontSize * 0.58)), "sans", bold, false, 500);
    if (note === "inline") return fontValue(Math.max(11, Math.round(fontSize * 0.67)), "sans", bold, italic);
    return fontValue(fontSize, "sans", bold, italic, note === "number" ? 500 : 400);
  }
  // One wash behind each stretch of speech, a little shorter than the line so that rows stay apart.
  function drawHighlights(context, parts, x, y, font, fontSize, gapScale) {
    if (!parts.some((part) => part.mark)) return;
    const height = Math.min(fontSize * 1.36, fontSize * (font.lineHeight ?? 1.65) - 3);
    const top = y - fontSize * 0.36 - height / 2;
    const pad = Math.max(2, fontSize * 0.13);
    const ink = context.fillStyle;
    let start = null;
    for (let i = 0; i < parts.length; i++) {
      const { mark, advance, gap } = parts[i];
      if (mark && start === null) start = x;
      x += advance;
      if (mark && parts[i + 1]?.mark !== mark) {
        context.fillStyle = mark;
        fillRounded(context, start - pad, top, x - start + pad * 2, height, 3);
        start = null;
      }
      x += gap * gapScale;
    }
    context.fillStyle = ink;
  }
  function fillRounded(context, left, top, width, height, radius) {
    context.beginPath();
    context.moveTo(left + radius, top);
    context.arcTo(left + width, top, left + width, top + height, radius);
    context.arcTo(left + width, top + height, left, top + height, radius);
    context.arcTo(left, top + height, left, top, radius);
    context.arcTo(left, top, left + width, top, radius);
    context.closePath();
    context.fill();
  }
  function drawLegend(context, layout, style) {
    const { legend, contentLeft } = layout;
    context.save();
    context.font = runFont(legend.size, "sans", false, false, "number");
    for (const line of legend.lines) {
      for (const item of line.items) {
        context.fillStyle = item.fill;
        fillRounded(context, contentLeft + item.x, line.y - legend.size * 1.12, item.width, legend.size * 1.52, 3);
        context.fillStyle = style.textColor;
        context.fillText(item.name, contentLeft + item.x + legend.pad, line.y);
      }
    }
    context.restore();
  }
  function drawLineParts(context, parts, x, y, font, fontSize, baseWeight = 400, gapScale = 0) {
    drawHighlights(context, parts, x, y, font, fontSize, gapScale);
    let strikeStart = null;
    let underStart = null;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      context.font = runFont(fontSize, font, part.bold, part.italic, part.note, baseWeight);
      if (part.note === "mark" || part.note === "inline") {
        const alpha = context.globalAlpha;
        context.globalAlpha = alpha * 0.8;
        context.fillText(part.text, x, part.note === "mark" ? y - Math.round(fontSize * 0.36) : y);
        context.globalAlpha = alpha;
      } else context.fillText(part.text, x, y);
      if (part.under && underStart === null) underStart = x;
      if (part.strike && strikeStart === null) strikeStart = x;
      x += part.advance;
      // Draw one continuous rule across emphasis changes and expanded word spaces.
      if (strikeStart !== null && !parts[i + 1]?.strike) {
        const thickness = Math.max(1, Math.round(fontSize * 0.055));
        context.fillRect(strikeStart, Math.round(y - fontSize * 0.36 - thickness / 2), x - strikeStart, thickness);
        strikeStart = null;
      }
      if (underStart !== null && !parts[i + 1]?.under) {
        const size = Math.max(1.5, fontSize * 0.065);
        const count = Math.max(1, Math.round((x - underStart) / (size * 2.2)));
        context.save();
        context.globalAlpha *= 0.75;
        context.beginPath();
        for (let dot = 0; dot < count; dot += 1) {
          const dotX = underStart + (dot + 0.5) * (x - underStart) / count;
          const dotY = y + fontSize * 0.3;
          context.moveTo(dotX + size / 2, dotY);
          context.arc(dotX, dotY, size / 2, 0, Math.PI * 2);
        }
        context.fill();
        context.restore();
        underStart = null;
      }
      x += part.gap * gapScale;
    }
  }
  function drawRichLine(context, runs, y, contentLeft, contentWidth, align, font, fontSize, baseWeight = 400) {
    const parts = runs.map((run) => {
      context.font = runFont(fontSize, font, run.bold, run.italic, run.note, baseWeight);
      return { ...run, advance: context.measureText(run.text).width, gap: 0 };
    });
    const lineWidth = parts.reduce((sum, part) => sum + part.advance, 0);
    const x = align === "center" ? contentLeft + (contentWidth - lineWidth) / 2 : contentLeft;
    drawLineParts(context, parts, x, y, font, fontSize, baseWeight);
  }
  function drawJustifiedLine(context, line, style) {
    const { runs, fontSize, contentLeft, contentWidth, y } = line;
    const measure = (text, bold, italic, _size, note) => {
      context.font = runFont(fontSize, style, bold, italic, note);
      return context.measureText(text).width;
    };
    const extra = contentWidth - measureRuns(runs, measure);
    if (extra <= 0) return false;
    const units = runsToUnits(runs);
    const spaces = [];
    const letters = [];
    for (let i = 1; i < units.length; i++) {
      if (/^\s$/u.test(units[i].text) || !canBreakBefore(units, i)) continue;
      if (/^\s$/u.test(units[i - 1].text)) spaces.push(i);
      else letters.push(i);
    }
    if (!spaces.length && !letters.length) return false;
    // Expand word spaces first. Share excess across graphemes on dense or unspaced lines.
    const spaceExtra = spaces.length ? Math.min(extra / spaces.length, letters.length ? fontSize * 0.45 : Infinity) : 0;
    const letterExtra = letters.length ? Math.max(0, extra - spaceExtra * spaces.length) / letters.length : 0;
    const gaps = new Map();
    for (const i of spaces) gaps.set(i, spaceExtra);
    if (letterExtra > 0.001) for (const i of letters) gaps.set(i, letterExtra);
    // Keep text shaped together between gaps, including across multi-code-point emoji.
    const parts = [];
    let width = 0;
    let start = 0;
    for (let i = 1; i <= units.length; i++) {
      const first = units[start];
      if (i < units.length && !gaps.has(i) && first.bold === units[i].bold && first.italic === units[i].italic && first.strike === units[i].strike && first.note === units[i].note && first.under === units[i].under && first.mark === units[i].mark) continue;
      const text = units.slice(start, i).map((unit) => unit.text).join("");
      const advance = measure(text, first.bold, first.italic, fontSize, first.note);
      parts.push({ text, bold: first.bold, italic: first.italic, strike: first.strike, note: first.note, under: first.under, mark: first.mark, advance, gap: gaps.get(i) || 0 });
      width += advance;
      start = i;
    }
    if (width > contentWidth) return false;
    // Splitting a shaped run can change its width slightly due to kerning.
    const scale = (contentWidth - width) / extra;
    drawLineParts(context, parts, contentLeft, y, style, fontSize, 400, scale);
    return true;
  }
  // Center the visible block, including the footer, rather than the line boxes.
  // Only the first and last lines need measuring, even for a long capture.
  function balancePhotoPanel(context, layout, { photo, style }) {
    const { bodyLines, metadataLines, photoHeight, height } = layout;
    if (!photoHeight || !bodyLines.length) return;
    const first = bodyLines[0];
    const footer = metadataLines[0];
    const last = footer || bodyLines[bodyLines.length - 1];
    context.textBaseline = "alphabetic";
    context.font = fontValue(first.fontSize, first.font ?? style);
    const ascent = context.measureText(first.text).actualBoundingBoxAscent;
    const top = first.kind === "comment" ? first.y : first.y - (first.quote ? first.fontSize : ascent || first.fontSize);
    context.font = footer ? fontValue(layout.metadataFontSize, "sans", false, false, 500) : fontValue(last.fontSize, last.font ?? style);
    const descent = context.measureText(last.text).actualBoundingBoxDescent || 0;
    const bottom = !footer && layout.legend ? layout.legend.lines.at(-1).y + layout.legend.size * 0.4
      : !footer && layout.footnotes ? layout.footnotes.lines.at(-1).y + layout.footnotes.size * 0.25
      : last.kind === "comment" ? last.y + last.boxHeight
        : last.y + (last.quote ? layout.bodyLineHeight - layout.bodyFontSize : descent);
    // The fade already reads as background at about 90% opacity, near 93%
    // of the photo for 12 bands and 85% for the smooth curve.
    const fadeTail = photo.placement === "top-fade" ? photoHeight * (photo.fadeSteps === PHOTO_FADE_STEPS ? 0.07 : 0.15) : 0;
    const topGap = top - photoHeight + fadeTail;
    const bottomGap = height - bottom;
    // Leave room around the text even for portrait photos or very loose line spacing.
    const limit = Math.floor(style.padding / 2);
    const shift = clamp(Math.round((bottomGap - topGap) / 2), -limit, limit);
    for (const line of bodyLines) line.y += shift;
    if (layout.legend) for (const line of layout.legend.lines) line.y += shift;
    if (layout.footnotes) {
      layout.footnotes.ruleY += shift;
      for (const line of layout.footnotes.lines) line.y += shift;
    }
    if (layout.dividerY !== null) layout.dividerY += shift;
    if (footer) footer.y += shift;
  }
  function luminance(hex) {
    const [r, g, b] = [1, 3, 5].map((at) => {
      const value = parseInt(hex.slice(at, at + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const channels = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  const toHex = (rgb) => `#${rgb.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;
  const mix = (from, to, amount) => toHex(channels(from).map((value, index) => value + (channels(to)[index] - value) * amount));
  function contrastRatio(a, b) {
    const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (high + 0.05) / (low + 0.05);
  }
  /**
   * The strongest wash of a highlighter colour that keeps the lettering readable on this page.
   * A photo behind the text has no single colour, so there the wash itself carries the contrast.
   */
  function highlightFill(pigment, style, photo) {
    const light = luminance(style.textColor) > 0.4;
    const wash = (hex, alpha) => `rgba(${channels(hex).join(",")},${alpha.toFixed(2)})`;
    if (photo?.placement === "cover") return light ? wash(mix(pigment, "#000000", 0.62), 0.72) : wash(mix(pigment, "#FFFFFF", 0.45), 0.78);
    const { kind, color1, color2 } = style.background;
    const pages = (kind === "gradient" ? [color1, color2, mix(color1, color2, 0.5)] : [color1]).map((page) => mix(page, "#000000", style.overlay));
    const plain = Math.min(...pages.map((page) => contrastRatio(style.textColor, page)));
    const enough = Math.min(5.5, plain * 0.8);
    let alpha = light ? 0.33 : 0.5;
    while (alpha > 0.1 && pages.some((page) => contrastRatio(style.textColor, mix(page, pigment, alpha)) < enough)) alpha -= 0.02;
    return wash(pigment, alpha);
  }
  // Light lettering gets a light card with dark ink. Dark lettering keeps its ink on a soft tint,
  // or on a milky card when a photo lies behind the text.
  function commentColors(style, photo) {
    const text = luminance(style.textColor);
    if (text <= 0.4) {
      return { fill: photo?.placement === "cover" ? "rgba(255,255,255,0.82)" : style.textColor, fillAlpha: photo?.placement === "cover" ? 1 : 0.09, ink: style.textColor };
    }
    const base = luminance(style.background.color1);
    const contrast = (Math.max(text, base) + 0.05) / (Math.min(text, base) + 0.05);
    return { fill: style.textColor, fillAlpha: 0.93, ink: contrast >= 6 ? style.background.color1 : "#1C1B1F" };
  }
  function drawCommentBox(context, line, style, photo) {
    const { contentLeft: left, contentWidth: width, y: top, boxHeight: height, padX } = line;
    const { fill, fillAlpha, ink } = commentColors(style, photo);
    const centered = style.align === "center";
    const radius = Math.min(Math.round(line.fontSize * 0.55), height / 2);
    const tail = Math.round(line.fontSize * 0.46);
    const tailX = centered ? left + width / 2 : left + padX + tail;
    context.save();
    context.fillStyle = fill;
    context.globalAlpha = fillAlpha;
    // One outline for card and tail, so a translucent fill never overlaps itself.
    context.beginPath();
    context.moveTo(left + radius, top);
    if (line.tail) {
      context.lineTo(tailX - tail, top);
      context.lineTo(tailX, top - tail);
      context.lineTo(tailX + tail, top);
    }
    context.arcTo(left + width, top, left + width, top + height, radius);
    context.arcTo(left + width, top + height, left, top + height, radius);
    context.arcTo(left, top + height, left, top, radius);
    context.arcTo(left, top, left + width, top, radius);
    context.closePath();
    context.fill();
    context.fillStyle = ink;
    for (const item of line.boxLines) {
      context.globalAlpha = item.label ? 0.72 : 1;
      drawRichLine(context, item.runs, top + item.dy, left + padX, width - padX * 2, centered ? "center" : "left", "sans", item.fontSize);
    }
    context.restore();
  }
  function drawFootnotes(context, layout, style) {
    const { footnotes, contentLeft, contentWidth } = layout;
    context.save();
    context.fillStyle = style.textColor;
    context.globalAlpha = 0.38;
    context.fillRect(contentLeft, footnotes.ruleY, contentWidth, 1);
    context.globalAlpha = 0.86;
    for (const line of footnotes.lines) {
      if (line.number) {
        context.font = runFont(footnotes.numberSize, "sans", false, false, "number");
        context.fillText(line.number, contentLeft, line.y);
      }
      drawRichLine(context, line.runs, line.y, contentLeft + footnotes.indent, contentWidth - footnotes.indent, "left", style, footnotes.size);
    }
    context.restore();
  }
  function drawText(context, layout, input) {
    context.textAlign = "left";
    context.textBaseline = "alphabetic";
    context.fillStyle = input.style.textColor;
    // Draw one continuous Markdown-style bar for each adjacent blockquote group.
    context.save();
    context.globalAlpha = 0.52;
    context.fillStyle = input.style.textColor;
    for (let index = 0; index < layout.bodyLines.length; index += 1) {
      if (!layout.bodyLines[index].quote) continue;
      const first = index;
      while (index + 1 < layout.bodyLines.length && layout.bodyLines[index + 1].quote) index += 1;
      const top = layout.bodyLines[first].y - layout.bodyFontSize;
      const height = layout.bodyLines[index].y - layout.bodyLines[first].y + layout.bodyLineHeight;
      context.fillRect(layout.contentLeft, top, 2, height);
    }
    context.restore();
    for (const line of layout.bodyLines) {
      if (line.kind === "solid-divider") {
        context.save();
        context.fillStyle = input.style.textColor;
        const y = line.y - layout.bodyFontSize * 0.45;
        context.fillRect(layout.contentLeft, y, layout.contentWidth, 0.5);
        context.restore();
        continue;
      }
      if (line.kind === "dot-divider") {
        context.save();
        context.globalAlpha = 0.4;
        context.fillStyle = input.style.textColor;
        const radius = clamp(layout.bodyFontSize * 0.055, 1.2, 2.2);
        const spacing = clamp(layout.bodyFontSize * 0.65, 14, 28);
        const totalWidth = radius * 2 + spacing * 6;
        const startX = layout.contentLeft + (layout.contentWidth - totalWidth) / 2 + radius;
        const y = line.y - layout.bodyFontSize * 0.45;
        context.beginPath();
        for (let index = 0; index < 7; index += 1) {
          context.moveTo(startX + index * spacing + radius, y);
          context.arc(startX + index * spacing, y, radius, 0, Math.PI * 2);
        }
        context.fill();
        context.restore();
        continue;
      }
      if (line.kind === "comment") {
        drawCommentBox(context, line, input.style, input.photo);
        continue;
      }
      const face = line.font ?? input.style;
      context.globalAlpha = line.follows ? 0.8 : 1;
      if (!line.justify || !drawJustifiedLine(context, line, face)) drawRichLine(
        context,
        line.runs,
        line.y,
        line.contentLeft,
        line.contentWidth,
        input.style.align,
        face,
        line.fontSize
      );
      context.globalAlpha = 1;
    }
    if (layout.footnotes) drawFootnotes(context, layout, input.style);
    if (layout.legend) drawLegend(context, layout, input.style);
    if (layout.metadataLines.length || layout.legend) {
      context.fillStyle = input.style.textColor;
      if (layout.dividerY !== null) {
        context.globalAlpha = 0.48;
        const dividerWidth = input.style.align === "center" ? Math.min(180, layout.contentWidth * 0.36) : 80;
        const dividerX = input.style.align === "center" ? layout.contentLeft + (layout.contentWidth - dividerWidth) / 2 : layout.contentLeft;
        context.fillRect(dividerX, layout.dividerY, dividerWidth, 1.5);
      }
      context.globalAlpha = 0.82;
      for (const line of layout.metadataLines) {
        drawRichLine(
          context,
          line.runs,
          line.y,
          layout.contentLeft,
          layout.contentWidth,
          input.style.align,
          "sans",
          layout.metadataFontSize,
          500
        );
      }
      context.globalAlpha = 1;
    }
  }
  function hasNotes(text, noteStyle) {
    if (noteStyle === "hidden") return false;
    return new RegExp(NOTE_SOURCE, "u").test(text) || text.split("\n").some((line) => COMMENT_LINE.test(line));
  }
  async function renderQuoteToCanvas(canvas, input, isCurrent = () => true) {
    // Selecting the custom option before entering a URL is an unfinished setting,
    // not an error. Keep the preview usable with the default font until configured.
    if (input.style.font === "custom" && !stripWebFontStyleTag(input.style.webFontSource).trim()) {
      input = { ...input, style: { ...input.style, font: DEFAULT_STYLE.font } };
    }
    const names = (input.speakers?.list ?? []).map((item) => item.name).filter(Boolean);
    const paired = (input.bilingual ?? "off") !== "off" && findPairs(input.text.trim().replace(/\r\n?/g, "\n").split("\n"), names).units.size > 0;
    const bilingual = paired ? { mode: input.bilingual, font: englishFont(input.style) } : null;
    await ensureCanvasFonts(input.style, input.text, visibleMetadataRuns(input.metadata).map((run) => run.text).join(""), hasNotes(input.text, input.noteStyle), bilingual?.font);
    // After font loading the rest of the render is synchronous. Never paint stale work.
    if (!isCurrent()) return null;
    const measureContext = canvas.getContext("2d");
    if (!measureContext) throw new Error("Canvas 2D를 사용할 수 없습니다.");
    const metadataFontSize = Math.max(16, Math.round(input.style.fontSize * 0.5));
    const bodyMeasure = (text, bold = false, italic = false, fontSize = input.style.fontSize, note = null, font = input.style) => {
      measureContext.font = runFont(fontSize, font, bold, italic, note);
      return measureContext.measureText(text).width;
    };
    const metadataMeasure = (text, bold = false, italic = false, fontSize = metadataFontSize) => {
      measureContext.font = fontValue(fontSize, "sans", bold, italic, 500);
      const width = measureContext.measureText(text).width;
      return width;
    };
    const layout = buildQuoteLayout(input.text, input.metadata, input.style, bodyMeasure, metadataMeasure, input.photo, input.noteStyle, input.speakers, bilingual);
    balancePhotoPanel(measureContext, layout, input);
    if (canvas.width !== layout.width) canvas.width = layout.width;
    if (canvas.height !== layout.height || typeof measureContext.reset !== "function") canvas.height = layout.height;
    else measureContext.reset();
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D를 사용할 수 없습니다.");
    clipRoundedCorners(context, layout.width, layout.height, input.style.cornerRadius);
    const fadePhoto = input.photo?.placement === "top-fade";
    const smoothFade = fadePhoto && input.photo.fadeSteps !== PHOTO_FADE_STEPS;
    if (fadePhoto) {
      // Mask the photo in place, then fill behind it without a second photo-sized canvas.
      drawPhoto(context, input.photo, layout, smoothFade ? input.style.overlay : 0);
      context.save();
      context.globalCompositeOperation = "destination-over";
      drawStyleBackground(context, layout.width, layout.height, input.style);
      context.restore();
    } else {
      drawStyleBackground(context, layout.width, layout.height, input.style);
      if (input.photo) drawPhoto(context, input.photo, layout);
    }
    if (!smoothFade) {
      const first = layout.bodyLines[0];
      const fadeMargin = fadePhoto && first ? first.y - (first.kind === "comment" ? 0 : first.fontSize) - layout.photoHeight : 0;
      drawOverlay(context, layout.width, layout.height, input.style.overlay, layout.photoHeight, Math.min(48, fadeMargin));
    }
    drawText(context, layout, input);
    return layout;
  }
  function canvasToPngBlob(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("PNG 파일을 만들지 못했습니다."));
      }, "image/png");
    });
  }
  function createExportFilename(date = /* @__PURE__ */ new Date()) {
    const pad = (value) => String(value).padStart(2, "0");
    return `log-capture-${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}.png`;
  }
  const APP_STYLES = `
:root {
  color-scheme: only light;
  --rc-paper: #fff;
  --rc-paper-sunk: #f1f1f1;
  --rc-editor-bg: var(--rc-paper-sunk);
  --rc-card: var(--rc-paper);
  --rc-checker: #e4e4e4;
  --rc-preview-fade: rgba(255,255,255,.94);
  --rc-rule: #dadada;
  --rc-rule-soft: #e9e9e9;
  --rc-item-line: 1px solid var(--rc-rule-soft);
  --rc-muted: #585858;
  --rc-label: var(--rc-muted);
  --rc-ink: #151515;
  --rc-hairline: rgba(0,0,0,.15);
  --rc-scrim: rgba(0,0,0,.6);
  --rc-accent: #244eb9;
  --rc-accent-ink: #1d3e94;
  --rc-on-accent: #fff;
  --rc-focus: var(--rc-accent);
  --rc-danger: #b52829;
  --rc-danger-deep: #871f22;
  --rc-theme-track: #f4f7fb;
  --rc-theme-active: #e0e6ef;
  --rc-theme-icon: #617289;

  --rc-sp-2xs: 4px;
  --rc-sp-xs: 8px;
  --rc-sp-sm: 12px;
  --rc-sp-md: 16px;
  --rc-sp-lg: 24px;
  --rc-sp-xl: 32px;
  --rc-sp-2xl: 48px;
  --rc-sp-3xl: 64px;
  --rc-r-xs: 4px;
  --rc-r-sm: 4px;
  --rc-r-md: 8px;
  --rc-r-pill: 999px;
  --rc-z-base: 1;
  --rc-z-raised: 10;
  --rc-z-sticky: 200;
  --rc-z-modal: 400;
  --rc-z-toast: 500;
  --rc-font-ui: -apple-system, BlinkMacSystemFont, "SF Pro Text", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif;
  --rc-font-num: ui-monospace, "SF Mono", "Cascadia Mono", Consolas, monospace;
  /* Labels and option values share one size. Headings and edit areas scale separately. */
  --rc-text-sm: 13px;
  --rc-text-setting: 14px;
  --rc-text-md: 15px;
  --rc-text-lg: 18px;
  --rc-text-xl: 22px;
  --rc-dur: 140ms;
  --rc-ease: cubic-bezier(.2, .8, .2, 1);
  --rc-topbar-h: 60px;
  --rc-pane-x: var(--rc-sp-lg);
  font-family: var(--rc-font-ui);
}

@media (min-resolution: 2dppx) {
  :root { --rc-item-line: .5px solid var(--rc-rule-soft); }
}
:root[data-rc-theme="dark"] {
  color-scheme: only dark;
  --rc-paper: #101010;
  --rc-paper-sunk: #1e1e1e;
  --rc-editor-bg: var(--rc-paper);
  --rc-card: var(--rc-paper-sunk);
  --rc-checker: #303030;
  --rc-preview-fade: rgba(16,16,16,.94);
  --rc-rule: #383838;
  --rc-rule-soft: #343434;
  --rc-muted: #aeaeae;
  --rc-ink: #fafafa;
  --rc-hairline: rgba(255,255,255,.22);
  --rc-scrim: rgba(0,0,0,.75);
  --rc-accent: #9ebbff;
  --rc-accent-ink: #bed1ff;
  --rc-on-accent: #0d1b3c;
  --rc-theme-track: #060916;
  --rc-theme-active: #303a57;
  --rc-theme-icon: #a0aac0;
  --rc-danger: #ff9d97;
  --rc-danger-deep: #8b302f;
}
:root[data-rc-theme="dark"] ::placeholder { color: var(--rc-muted); opacity: 1; }

* { box-sizing: border-box; }
/* Reserved always, so collapsing an accordion or switching tabs cannot resize the layout by a
   scrollbar width when the content stops overflowing. */
html { scrollbar-gutter: stable; }
html, body { margin: 0; min-height: 100%; background: var(--rc-paper); color: var(--rc-ink); }
button, input, textarea, select { font: inherit; }
button { cursor: pointer; }
button:disabled { cursor: not-allowed; opacity: .45; }
button, summary, input, textarea, select { -webkit-tap-highlight-color: transparent; }
.icon-tabler { display: block; flex: 0 0 auto; }

#risu-capture-root {
  min-height: 100dvh;
  background: var(--rc-editor-bg);
}

.rc-topbar {
  height: var(--rc-topbar-h);
  padding: 0 var(--rc-sp-md);
  background: var(--rc-paper);
  border-bottom: 1px solid var(--rc-rule);
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  position: sticky;
  top: 0;
  z-index: var(--rc-z-sticky);
}
.rc-topbar h1 { margin: 0 var(--rc-sp-xs) 0 0; overflow: hidden; font-size: var(--rc-text-lg); font-weight: 700; letter-spacing: -.02em; text-overflow: ellipsis; white-space: nowrap; }
.rc-topbar__left, .rc-topbar__right { display: flex; min-width: 0; align-items: center; gap: var(--rc-sp-xs); }
.rc-topbar__right { justify-content: flex-end; }
.rc-theme-switch {
  display: flex;
  flex: none;
  padding: 3px;
  border-radius: var(--rc-r-pill);
  background: var(--rc-theme-track);
}
.rc-theme-switch label { position: relative; display: grid; cursor: pointer; }
.rc-theme-switch input {
  position: absolute;
  inset: -3px 0;
  width: 100%;
  height: calc(100% + 6px);
  margin: 0;
  opacity: 0;
  cursor: pointer;
}
.rc-theme-switch span {
  display: grid;
  place-items: center;
  width: 44px;
  height: 36px;
  border-radius: var(--rc-r-pill);
  color: var(--rc-theme-icon);
  pointer-events: none;
}
.rc-theme-switch input:checked + span { color: var(--rc-ink); background: var(--rc-theme-active); }
.rc-theme-switch input:focus-visible + span { outline: 2px solid var(--rc-focus); outline-offset: 1px; }
.rc-topbar .rc-button:not(.rc-button--primary) { border-color: transparent; }
#rc-reset { color: var(--rc-muted); font-weight: 400; }
.rc-topbar__right { white-space: nowrap; }
/* Host-app controls that have nothing to do on the web. */
#rc-close, #rc-detect { display: none; }

.rc-button {
  min-height: 38px;
  border: 1px solid var(--rc-rule);
  border-radius: var(--rc-r-sm);
  padding: var(--rc-sp-xs) var(--rc-sp-sm);
  background: var(--rc-paper);
  color: var(--rc-ink);
  font-size: var(--rc-text-md);
  font-weight: 600;
  transition: background var(--rc-dur) var(--rc-ease), color var(--rc-dur) var(--rc-ease), transform var(--rc-dur) var(--rc-ease);
}
.rc-button:hover:not(:disabled) { background: var(--rc-paper-sunk); }
.rc-button:active:not(:disabled) { transform: translateY(1px); }
.rc-button--primary { background: var(--rc-accent); border-color: var(--rc-accent); color: var(--rc-on-accent); }
.rc-button--primary:hover:not(:disabled) { background: var(--rc-accent-ink); border-color: var(--rc-accent-ink); }
.rc-button--danger { color: var(--rc-danger); }
.rc-button--quiet { border-color: transparent; background: transparent; }
.rc-icon-button { display: inline-grid; width: 40px; padding: 0; place-items: center; }
.rc-button[data-saved="true"] { background: var(--rc-paper); color: var(--rc-accent-ink); box-shadow: inset 0 0 0 1.5px var(--rc-accent); }
.rc-editor-pane .rc-button { min-height: 34px; padding: var(--rc-sp-2xs) var(--rc-sp-sm); }
.rc-editor-pane .rc-icon-button { width: 34px; padding: 0; }

.rc-button:focus-visible,
.rc-tab:focus-visible,
.rc-preview-tool:focus-visible,
.rc-preset:focus-visible,
.rc-preset-menu__button:focus-visible,
.rc-checkbox:focus-visible,
.rc-range:focus-visible,
.rc-color-picker:focus-visible,
.rc-segment input:focus-visible + span,
.rc-section summary:focus-visible,
.rc-group__title:focus-visible {
  outline: 2px solid var(--rc-focus);
  outline-offset: 2px;
}

.rc-workspace {
  height: calc(100dvh - var(--rc-topbar-h));
  display: grid;
  grid-template-columns: minmax(360px, 1fr) minmax(420px, 520px);
}
.rc-preview-pane {
  position: relative;
  min-width: 0;
  overflow: auto;
  padding: var(--rc-sp-xl);
  background: var(--rc-paper);
}
.rc-preview-shell { width: min(100%, 560px); margin: 0 auto; }
.rc-preview-card {
  overflow: hidden;
  padding: 0;
  /* No radius of its own: the canvas already paints the corner radius the export will have, so a
     CSS radius on top shaves it again at 0 and exposes the checkerboard at 120. */
  border-radius: 0;
  background: var(--rc-paper);
  box-shadow: 0 0 0 1px var(--rc-hairline);
}
/* Checkerboard, not a solid fill, so corners rounded away read as transparent instead of dark. */
#rc-preview {
  display: block;
  width: 100%;
  height: auto;
  background-color: var(--rc-paper);
  background-image:
    linear-gradient(45deg, var(--rc-checker) 25%, transparent 25%, transparent 75%, var(--rc-checker) 75%),
    linear-gradient(45deg, var(--rc-checker) 25%, transparent 25%, transparent 75%, var(--rc-checker) 75%);
  background-size: 16px 16px;
  background-position: 0 0, 8px 8px;
}
.rc-preview-meta { display: flex; align-items: center; justify-content: space-between; gap: var(--rc-sp-xs); margin-top: var(--rc-sp-sm); color: var(--rc-muted); font-size: var(--rc-text-sm); }
#rc-preview-message { font-weight: 700; overflow-wrap: anywhere; }
#rc-preview-message:not(.rc-preview-error) { color: var(--rc-ink); }
.rc-preview-error + #rc-size { display: none; }
#rc-size { font-variant-numeric: tabular-nums; white-space: nowrap; }
.rc-preview-error { color: var(--rc-danger); font-weight: 600; }
.rc-preview-close { display: none; }
/* Only the stacked mobile layout scrolls the preview out of reach, so the tools live there. */
.rc-preview-tools { display: none; flex: none; align-items: center; gap: var(--rc-sp-2xs); margin-left: auto; font-family: var(--rc-font-ui); }
.rc-preview-tool {
  min-height: 40px;
  display: inline-flex;
  align-items: center;
  gap: var(--rc-sp-2xs);
  padding: 0 var(--rc-sp-xs);
  border: 0;
  border-radius: var(--rc-r-sm);
  background: var(--rc-paper);
  color: var(--rc-ink);
  font-size: var(--rc-text-sm);
  font-weight: 600;
  white-space: nowrap;
}
.rc-preview-tool--icon { display: inline-grid; width: 32px; padding: 0; place-items: center; }
.rc-preview-collapsed .rc-preview-tool--icon > span { display: block; transform: rotate(180deg); }

.rc-editor-pane {
  /* Keep the editor gutters independent of the inset image preview. */
  --rc-pane-x: 16px;
  --rc-card-pad: 16px;
  min-width: 0;
  overflow-y: auto;
  scrollbar-gutter: stable;
  padding: 0 var(--rc-pane-x) var(--rc-sp-lg);
  background: var(--rc-editor-bg);
  border-left: 1px solid var(--rc-rule);
}
.rc-tabbar {
  position: sticky;
  top: 0;
  z-index: var(--rc-z-raised);
  margin-inline: calc(var(--rc-pane-x) * -1);
  background: var(--rc-card);
  border-block: 1px solid var(--rc-rule);
}
.rc-tabs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.rc-tab {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 46px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--rc-muted);
  font-size: var(--rc-text-md);
  font-weight: 400;
}
.rc-tab:focus-visible { outline-offset: -3px; }
.rc-tab[aria-selected="true"] { box-shadow: inset 0 -2px var(--rc-ink); color: var(--rc-ink); font-weight: 700; }
.rc-tabpanel[hidden] { display: none; }
.rc-tabpanel:not([hidden]) {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: 14px;
  padding-top: 14px;
}
.rc-preset-bar { min-width: 0; }
/* The details element owns the surface so its heading stays inside when collapsed. */
.rc-group, .rc-section {
  min-width: 0;
  margin: 0;
  padding-inline: var(--rc-card-pad);
  border-radius: 16px;
  background: var(--rc-card);
  --rc-paper: var(--rc-card);
  --rc-paper-sunk: var(--rc-editor-bg);
}
.rc-group__title, .rc-section > summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--rc-sp-sm);
  margin: 0;
  min-height: 60px;
  padding: 12px 0;
  list-style: none;
  color: var(--rc-ink);
  font-size: 19px;
  line-height: 1.35;
  font-weight: 700;
  letter-spacing: 0;
  cursor: pointer;
  user-select: none;
}
.rc-group__title::-webkit-details-marker, .rc-section > summary::-webkit-details-marker { display: none; }
.rc-group[open] .rc-summary-icon, .rc-section[open] .rc-summary-icon { transform: rotate(180deg); }
.rc-group__body, .rc-section__body { padding-bottom: 12px; }
.rc-group__body {
  container-type: inline-size;
  --rc-label-width: clamp(122px, 32%, 126px);
  --rc-setting-gap: 10px;
}
.rc-more > summary { display: flex; align-items: center; justify-content: space-between; min-height: 52px; list-style: none; cursor: pointer; color: var(--rc-muted); font-size: var(--rc-text-setting); font-weight: 600; }
.rc-more > summary::-webkit-details-marker { display: none; }
.rc-more > summary:focus-visible { outline: 2px solid var(--rc-focus); outline-offset: 2px; }
.rc-more[open] > summary svg { transform: rotate(180deg); }
.rc-more > :last-child { border-bottom: 0 !important; }
.rc-summary-icon { margin-left: auto; color: var(--rc-muted); transition: transform var(--rc-dur) var(--rc-ease); }
.rc-summary-heading { display: inline-flex; min-width: 0; align-items: center; gap: var(--rc-sp-2xs); }
.rc-summary-settings {
  display: inline-grid;
  width: 30px;
  height: 30px;
  border: 0;
  border-radius: var(--rc-r-sm);
  padding: 0;
  place-items: center;
  background: transparent;
  color: var(--rc-muted);
}
.rc-summary-settings:hover { background: var(--rc-paper-sunk); color: var(--rc-ink); }
.rc-summary-settings:focus-visible { outline: 2px solid var(--rc-focus); outline-offset: 2px; }
.rc-model-preset-buttons { display: flex; flex-wrap: wrap; gap: var(--rc-sp-xs); margin: var(--rc-sp-sm) 0 var(--rc-sp-2xs); }
.rc-model-preset-buttons[hidden] { display: none; }
.rc-model-preset-button {
  max-width: 100%;
  min-height: 32px;
  overflow: hidden;
  border: 1px solid var(--rc-rule);
  border-radius: var(--rc-r-pill);
  padding: var(--rc-sp-2xs) var(--rc-sp-sm);
  background: var(--rc-paper);
  color: var(--rc-ink);
  font-family: var(--rc-font-ui);
  font-size: var(--rc-text-sm);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rc-model-preset-button:hover:not(:disabled) { background: var(--rc-paper-sunk); border-color: var(--rc-accent); }
.rc-model-preset-button:disabled { color: var(--rc-muted); cursor: not-allowed; }

.rc-label { display: block; margin: var(--rc-sp-md) 0 var(--rc-sp-xs); color: var(--rc-label); font-size: var(--rc-text-md); font-weight: 600; }
.rc-help { margin: var(--rc-sp-xs) 0 0; color: var(--rc-muted); font-size: var(--rc-text-sm); line-height: 1.55; }
.rc-field, .rc-textarea, .rc-select {
  width: 100%;
  border: 1px solid var(--rc-rule);
  border-radius: var(--rc-r-sm);
  padding: var(--rc-sp-sm);
  color: var(--rc-ink);
  background: var(--rc-paper-sunk);
  font-size: var(--rc-text-md);
  outline: none;
}
.rc-field:focus-visible, .rc-textarea:focus-visible { border-color: var(--rc-accent); outline: 2px solid var(--rc-focus); outline-offset: 2px; }
.rc-textarea { min-height: 130px; padding: 14px; resize: vertical; line-height: 1.7; background: var(--rc-paper); }
.rc-format { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); border: 1px solid var(--rc-rule); border-bottom: 0; border-radius: var(--rc-r-md) var(--rc-r-md) 0 0; background: var(--rc-paper-sunk); }
.rc-format button { display: grid; place-items: center; height: 44px; padding: 0; border: 0; background: transparent; color: var(--rc-ink); font-size: 16px; }
.rc-format button:hover { background: var(--rc-rule-soft); }
.rc-format button:focus-visible { outline: 2px solid var(--rc-focus); outline-offset: -2px; }
.rc-format small { font-size: 12px; }
.rc-format svg { width: 20px; height: 20px; }
.rc-format [data-format="dots"] svg { stroke-width: 3; }
.rc-format ~ .rc-textarea { border-radius: 0 0 var(--rc-r-md) var(--rc-r-md); }
.rc-format [aria-expanded="true"] { background: var(--rc-paper); box-shadow: inset 0 -2px 0 var(--rc-ink); }
.rc-marker:not([hidden]) { display: grid; gap: 10px; padding: 12px; border: 1px solid var(--rc-rule); border-bottom: 0; background: var(--rc-paper-sunk); }
.rc-marker p { margin: 0; color: var(--rc-muted); font-size: var(--rc-text-sm); }
.rc-marker__colors { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 6px; }
.rc-marker .rc-swatch > span { height: 38px; font-size: 16px; }
.rc-marker .rc-swatch mark { padding: 3px 5px; }
.rc-marker .rc-swatch[aria-pressed="true"] > span { box-shadow: 0 0 0 2px var(--rc-paper-sunk), 0 0 0 4px var(--rc-ink); }
.rc-marker__actions { display: flex; flex-wrap: wrap; gap: 6px; }
.rc-marker__actions .rc-button { min-height: 36px; padding-block: 0; font-size: var(--rc-text-setting); }
#rc-cast-hint svg { flex: none; width: 16px; height: 16px; color: var(--rc-muted); }
#rc-cast-hint button { max-width: 100%; }
/* The field grows with the text, so the whole log can be read without a second scrollbar. */
#rc-text { display: block; min-height: 180px; max-height: 70vh; resize: none; }
.rc-font-toggle { display: inline-flex; align-items: center; justify-content: flex-end; gap: 8px; flex: 1; min-width: 0; min-height: 44px; padding: 0; border: 0; background: none; color: var(--rc-muted); font-size: var(--rc-text-setting); }
.rc-font-toggle > .icon-tabler { width: 16px; height: 16px; stroke-width: 2; }
.rc-font-toggle[aria-expanded="true"] > .icon-tabler { transform: rotate(180deg); }
.rc-font-sample { display: block; height: 30px; max-width: 100%; fill: currentColor; color: var(--rc-ink); }
.rc-font-toggle .rc-font-sample { height: 24px; }
.rc-font-list:not([hidden]) { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; padding-block: 12px; border-bottom: var(--rc-item-line); }
.rc-font-choice { display: grid; align-content: space-between; justify-items: start; gap: 6px; min-width: 0; min-height: 76px; padding: 10px 12px; border: 1px solid var(--rc-rule); border-radius: var(--rc-r-md); background: var(--rc-paper); color: var(--rc-ink); text-align: left; }
.rc-font-choice:hover { background: var(--rc-paper-sunk); }
.rc-font-choice[aria-pressed="true"] { border-color: var(--rc-ink); box-shadow: inset 0 0 0 1px var(--rc-ink); }
.rc-font-choice b { display: block; font-size: var(--rc-text-sm); font-weight: 700; }
.rc-font-choice small { color: var(--rc-muted); font-size: 12px; }
.rc-font-choice span { min-width: 0; line-height: 1.35; }
.rc-font-choice:focus-visible, .rc-font-toggle:focus-visible { outline: 2px solid var(--rc-focus); outline-offset: 2px; }
.rc-cast { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: var(--rc-sp-xs); font-size: var(--rc-text-sm); color: var(--rc-muted); }
.rc-cast[hidden] { display: none; }
.rc-cast button { display: inline-flex; align-items: center; gap: 6px; max-width: 160px; min-height: 34px; padding: 0 12px; border: 1px solid var(--rc-rule); border-radius: var(--rc-r-pill); background: var(--rc-paper); color: var(--rc-ink); font-size: var(--rc-text-setting); font-weight: 600; }
.rc-cast button:hover { background: var(--rc-paper-sunk); }
.rc-cast button > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rc-cast i { flex: none; width: 12px; height: 12px; border-radius: 3px; }
.rc-speaker-list:not(:empty) { margin-bottom: var(--rc-sp-sm); }
.rc-speaker { display: grid; grid-template-columns: auto minmax(0, 1fr) 36px; align-items: center; gap: var(--rc-sp-xs); padding: 6px 0; }
.rc-speaker__color { display: flex; align-items: center; gap: 6px; min-height: 42px; padding: 0 10px; border: 1px solid var(--rc-rule); border-radius: var(--rc-r-sm); background: var(--rc-paper); color: var(--rc-ink); font-size: var(--rc-text-setting); }
.rc-speaker__color i { width: 22px; height: 22px; border-radius: 4px; }
.rc-speaker__color[aria-expanded="true"] { border-color: var(--rc-ink); }
.rc-speaker__color svg { width: 16px; height: 16px; color: var(--rc-muted); }
.rc-palette { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; padding: 10px; border-radius: var(--rc-r-md); background: var(--rc-paper-sunk); }
.rc-swatch { display: grid; gap: 4px; min-width: 0; padding: 0; border: 0; background: none; color: var(--rc-ink); font-size: 12px; text-align: center; }
.rc-swatch > span { display: grid; place-items: center; height: 44px; border-radius: 6px; box-shadow: inset 0 0 0 1px var(--rc-hairline); font: 18px/1 "Log Capture Serif", "Noto Serif KR", serif; }
.rc-swatch mark { padding: 5px 6px; border-radius: 3px; color: inherit; }
.rc-swatch:hover > span { box-shadow: 0 0 0 2px var(--rc-rule); }
.rc-swatch[aria-pressed="true"] > span { box-shadow: 0 0 0 2px var(--rc-paper), 0 0 0 4px var(--rc-ink); }
.rc-swatch[aria-pressed="true"] { font-weight: 700; }
.rc-palette__custom { grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; color: var(--rc-muted); font-size: var(--rc-text-sm); cursor: pointer; }
.rc-palette__custom input { width: 52px; height: 32px; padding: 0; border: 0; background: none; cursor: pointer; }
.rc-color-pairs:not([hidden]) { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px 8px; padding-block: 14px; border-bottom: var(--rc-item-line); }
.rc-color-pairs p { grid-column: 1 / -1; margin: 0; color: var(--rc-muted); font-size: var(--rc-text-sm); }
.rc-swatch:focus-visible, .rc-cast button:focus-visible, .rc-speaker__color:focus-visible { outline: 2px solid var(--rc-focus); outline-offset: 2px; }
.rc-note-actions { display: grid; grid-template-columns: 1fr 1fr; gap: var(--rc-sp-xs); margin-top: var(--rc-sp-xs); }
.rc-note-actions .rc-button { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 42px; background: var(--rc-paper-sunk); border-color: transparent; font-size: var(--rc-text-setting); }
.rc-note-actions .rc-button:hover { border-color: var(--rc-rule); }
.rc-note-actions svg { color: var(--rc-muted); flex: none; }
.rc-help code { padding: 1px 4px; border-radius: 3px; background: var(--rc-paper-sunk); font-family: var(--rc-font-num); font-size: .92em; white-space: nowrap; }
.rc-text-link { padding: 0; border: 0; background: none; color: var(--rc-ink); font-size: inherit; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
.rc-preset-dialog.rc-guide { display: flex; flex-direction: column; width: min(100%, 760px); padding: 0; overflow: hidden; }
.rc-guide-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; padding: var(--rc-sp-sm) var(--rc-sp-sm) var(--rc-sp-sm) var(--rc-sp-lg); border-bottom: 1px solid var(--rc-rule); }
.rc-guide-head h2 { margin: 0; }
.rc-guide-tabs { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 6px; margin-top: var(--rc-sp-2xs); }
.rc-guide-tabs button { min-height: 36px; padding: 0 14px; border: 1px solid var(--rc-rule); border-radius: var(--rc-r-pill); background: var(--rc-paper); color: var(--rc-ink); font-size: var(--rc-text-setting); font-weight: 600; }
.rc-guide-tabs button:hover { background: var(--rc-paper-sunk); }
.rc-guide-tabs button:focus-visible, .rc-text-link:focus-visible { outline: 2px solid var(--rc-focus); outline-offset: 2px; }
.rc-guide-body { position: relative; overflow: auto; padding: 0 var(--rc-sp-lg) var(--rc-sp-lg); color: var(--rc-ink); font-size: var(--rc-text-setting); line-height: 1.65; word-break: keep-all; overflow-wrap: anywhere; }
.rc-guide-body:focus-visible { outline: 2px solid var(--rc-focus); outline-offset: -2px; }
.rc-guide-body section { padding-top: var(--rc-sp-lg); }
.rc-guide-body h3 { margin: 0 0 var(--rc-sp-2xs); font-size: var(--rc-text-lg); font-weight: 700; outline: none; }
.rc-guide-body p, .rc-guide-body ol { margin: 0 0 var(--rc-sp-sm); }
.rc-guide-body ol { padding-left: 1.4em; }
.rc-guide-body li + li { margin-top: 4px; }
.rc-guide-body code { padding: 1px 5px; border-radius: 3px; background: var(--rc-paper-sunk); font-family: var(--rc-font-num); font-size: .95em; white-space: nowrap; }
.rc-guide-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--rc-sp-md); align-items: center; padding: 10px 0; border-top: 1px solid var(--rc-rule); }
.rc-guide-row:last-of-type { margin-bottom: var(--rc-sp-sm); }
.rc-guide-row--head { padding: 6px 0; border-top: 0; color: var(--rc-muted); font-size: var(--rc-text-sm); }
.rc-guide-row pre { margin: 0; font-family: var(--rc-font-ui); font-size: 15px; font-weight: 600; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
.rc-guide-row p { margin: 2px 0 0; color: var(--rc-muted); font-size: var(--rc-text-sm); }
.rc-guide-page { padding: 12px 16px; border-radius: 6px; background: linear-gradient(135deg, #211B2D, #48415F); color: #fff; font: 17px/1.65 "Log Capture Serif", "Noto Serif KR", "AppleMyungjo", "Batang", serif; word-break: keep-all; }
.rc-guide-page small { font-size: 13px; }
.rc-guide-page sup { font: 500 10px/1 var(--rc-font-ui); vertical-align: 6px; opacity: .85; }
.rc-guide-page mark { padding: 2px 4px; border-radius: 3px; background: rgba(240,198,72,.33); color: inherit; }
.rc-guide-page mark.rc-guide-pink { background: rgba(238,147,184,.33); }
.rc-guide-body li svg { width: 17px; height: 17px; vertical-align: -3px; }
.rc-guide-quote { padding-left: 12px; border-left: 2px solid rgba(255,255,255,.52); }
.rc-guide-line { display: block; height: 1px; margin: 13px 0; background: rgba(255,255,255,.7); }
.rc-guide-dots { display: block; text-align: center; opacity: .6; }
.rc-guide-foot { display: block; margin-top: 8px; padding-top: 6px; border-top: 1px solid rgba(255,255,255,.38); font-size: 12.5px; }
.rc-guide-inline { font: 12px/1 var(--rc-font-ui); opacity: .85; }
.rc-guide-dotted { text-decoration: underline dotted 2px; text-underline-offset: 5px; }
.rc-guide-box { display: block; margin-top: 8px; padding: 8px 12px; border-radius: 6px; background: #f3f1f7; color: #211b2d; font: 13px/1.6 var(--rc-font-ui); }
.rc-guide-box b { display: block; font-size: 11px; opacity: .72; }
.rc-guide-en { font-family: "EB Garamond", "Log Capture Latin Garamond Whole", Georgia, serif; }
.rc-guide-sub { display: block; font-size: 13px; opacity: .82; }
.rc-guide-body dl { margin: 0; }
.rc-guide-body dl > div { display: grid; grid-template-columns: 128px minmax(0, 1fr); gap: var(--rc-sp-md); padding: 10px 0; border-top: 1px solid var(--rc-rule); }
.rc-guide-body dt { font-weight: 700; }
.rc-guide-body dd { margin: 0; }
.rc-setting:not([hidden]) {
  display: flex;
  align-items: center;
  min-height: 64px;
  padding-block: 10px;
  gap: 8px;
  border-bottom: var(--rc-item-line);
  color: var(--rc-ink);
  font-size: var(--rc-text-setting);
}
/* Keep the item icon and name together, independent of the input or selected value. */
.rc-item-label {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  font-size: var(--rc-text-setting);
  font-weight: 700;
  line-height: 1.4;
  color: var(--rc-ink);
  word-break: keep-all;
}
.rc-item-label > svg { flex: none; width: 18px; height: 18px; color: var(--rc-muted); }
.rc-setting > .rc-item-label { flex: none; margin: 0; }
.rc-section__body .rc-fieldline:not(:last-child) { padding-bottom: 16px; border-bottom: var(--rc-item-line); }
.rc-section__body .rc-switch-row { padding-block: 10px 16px; border-bottom: var(--rc-item-line); }
.rc-section__body .rc-switch { font-weight: 700; }
.rc-section__body .rc-switch,
.rc-setting .rc-select,
.rc-setting option,
.rc-number-entry input,
.rc-color-control .rc-color-code,
.rc-fieldline .rc-field,
#rc-webfont-controls .rc-field { font-size: var(--rc-text-setting); }
/* Keep the whole value column tappable. Only the selected text and arrow get a ring. */
.rc-select-wrap {
  --rc-arrow-space: 22px;
  position: relative;
  flex: 1;
  min-width: 0;
}
.rc-select-ring {
  display: none;
  position: absolute;
  inset: 0 0 0 auto;
  width: max-content;
  max-width: 100%;
  padding: 0 var(--rc-arrow-space) 0 8px;
  overflow: hidden;
  white-space: pre;
  font-size: var(--rc-text-setting);
  font-weight: 400;
  color: transparent;
  border-radius: var(--rc-r-sm);
  outline: 2px solid var(--rc-focus);
  outline-offset: 2px;
  pointer-events: none;
  user-select: none;
}
.rc-select:focus + .rc-select-ring { display: block; }
.rc-setting .rc-select {
  display: block;
  min-width: 0;
  min-height: 44px;
  padding: 0 var(--rc-arrow-space) 0 0;
  border: 0;
  background: transparent url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E%3Cpath fill='none' stroke='%23858585' stroke-width='1.5' d='M4 6l4 4 4-4'/%3E%3C/svg%3E") no-repeat right center;
  color: var(--rc-muted);
  font-weight: 400;
  text-align: right;
  text-align-last: right;
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
}
.rc-setting option { color: var(--rc-ink); background: var(--rc-paper); }
.rc-indent-switch {
  margin-left: auto;
  width: 34px;
  height: 20px;
  padding: 3px;
  background: #808080;
  border-radius: 12px;
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
}
.rc-indent-switch::before { content: ""; display: block; width: 14px; height: 14px; background: #fff; border-radius: 50%; }
.rc-indent-switch:checked { background: var(--rc-ink); }
.rc-indent-switch:checked::before { transform: translateX(14px); background: var(--rc-paper); }
.rc-indent-switch:disabled { opacity: .45; cursor: not-allowed; }
.rc-indent-switch:focus-visible { outline: 2px solid var(--rc-focus); outline-offset: 2px; }
#rc-swap-colors { padding: 0; font-size: 20px; width: 36px; min-height: 40px; }

.rc-row { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr); gap: var(--rc-sp-sm); }
/* One slot hidden (solid background, or a photo covering the colours) would otherwise leave the
   remaining field at 55% width with dead space beside it. */
.rc-row:has(> [hidden]) { grid-template-columns: minmax(0, 1fr); }
.rc-row[hidden] { display: none; }
.rc-fieldline { display: flex; align-items: center; gap: var(--rc-sp-xs); }
.rc-fieldline .rc-field { flex: 1; }
.rc-checkbox { width: 18px; height: 18px; accent-color: var(--rc-accent); }
.rc-checkbox:disabled { cursor: not-allowed; }
.rc-switch-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--rc-sp-xs) var(--rc-sp-md); margin-bottom: var(--rc-sp-2xs); }
.rc-switch { display: flex; align-items: center; gap: var(--rc-sp-xs); font-size: var(--rc-text-md); font-weight: 600; cursor: pointer; }
.rc-switch:has(.rc-checkbox:disabled) { color: var(--rc-muted); cursor: not-allowed; }
.rc-field:disabled, .rc-select:disabled { background: var(--rc-paper-sunk); color: var(--rc-muted); cursor: not-allowed; }
.rc-inline-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--rc-sp-xs); margin-top: var(--rc-sp-sm); }

#rc-add-rule, #rc-add-speaker, #rc-undo-rules {
  flex: none;
  padding-inline: 4px;
  color: var(--rc-accent);
  font-size: var(--rc-text-setting);
  white-space: nowrap;
}
#rc-add-rule, #rc-add-speaker { margin-left: auto; }
#rc-add-rule + .rc-summary-icon, #rc-add-speaker + .rc-summary-icon { margin-left: 0; }
.rc-replacement-list { display: grid; row-gap: var(--rc-sp-xs); }
.rc-replacement-actions {
  display: grid;
  grid-template-columns: 2fr 3fr;
  gap: 10px;
  padding-top: 16px;
  margin-top: 8px;
  border-top: var(--rc-item-line);
}
.rc-replacement-actions .rc-button { min-height: 42px; padding-inline: 4px; }
.rc-replacement-actions #rc-normalize-quotes { background: var(--rc-paper-sunk); border-color: transparent; }
.rc-replacement-actions #rc-normalize-quotes:hover { border-color: var(--rc-rule); }
.rc-replacement-feedback { display: flex; align-items: center; gap: 8px; }
#rc-replacement-result { margin: 0; flex: 1; word-break: keep-all; }
#rc-replacement-result:not(:empty), #rc-undo-rules { margin-top: 10px; }
.rc-replacement {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 28px minmax(0, 1fr) auto 36px;
  grid-template-areas:
    "find arrow replace case remove"
    "count count count count count";
  align-items: center;
  gap: var(--rc-sp-xs);
  padding: var(--rc-sp-xs) 0;
  border: 0;
  background: transparent;
}
.rc-replacement .rc-field { min-width: 0; padding: var(--rc-sp-xs); }
.rc-replacement__find { grid-area: find; }
.rc-replacement__arrow { grid-area: arrow; text-align: center; color: var(--rc-muted); }
.rc-replacement__replace { grid-area: replace; }
.rc-replacement__case { grid-area: case; display: flex; gap: var(--rc-sp-2xs); align-items: center; color: var(--rc-muted); font-size: var(--rc-text-sm); white-space: nowrap; }
.rc-replacement__remove { grid-area: remove; }
.rc-count { grid-area: count; min-width: 24px; justify-self: end; text-align: center; color: var(--rc-accent-ink); font-family: var(--rc-font-num); font-size: var(--rc-text-sm); font-weight: 600; }

.rc-preset-grid {
  display: flex;
  gap: 0;
  margin: 0;
  padding: var(--rc-sp-2xs) 2px;
  overflow-x: auto;
  overscroll-behavior-inline: contain;
  scroll-snap-type: inline proximity;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  touch-action: pan-x pan-y;
  cursor: grab;
  user-select: none;
}
.rc-preset-grid::-webkit-scrollbar { display: none; }
.rc-preset-grid[data-dragging="true"] { cursor: grabbing; scroll-snap-type: none; }
.rc-preset {
  flex: 0 0 max(58px, 16.666%);
  min-width: 0;
  padding: 0;
  border: 0;
  border-radius: var(--rc-r-md);
  background: transparent;
  color: var(--rc-ink);
  text-align: center;
  scroll-snap-align: start;
}
.rc-preset:hover .rc-preset__swatch,
.rc-preset:focus-visible .rc-preset__swatch,
.rc-preset:hover .rc-preset__settings-icon,
.rc-preset:focus-visible .rc-preset__settings-icon { box-shadow: 0 0 0 1.5px var(--rc-rule); }
.rc-preset[aria-pressed="true"] .rc-preset__swatch,
.rc-preset--just-created .rc-preset__swatch { box-shadow: 0 0 0 2px var(--rc-paper), 0 0 0 4px var(--rc-ink); }
.rc-preset[aria-pressed="true"] { position: relative; }
.rc-preset[aria-pressed="true"]::after {
  content: none;
  position: absolute;
  top: 10px;
  left: calc(50% - 6px);
  width: 11px;
  height: 6px;
  border-left: 2px solid var(--rc-check-ink);
  border-bottom: 2px solid var(--rc-check-ink);
  transform: rotate(-45deg);
}
.rc-preset--just-created .rc-preset__swatch { animation: rc-preset-flash 400ms var(--rc-ease); }
@keyframes rc-preset-flash { 50% { box-shadow: 0 0 0 4px var(--rc-accent); } }
.rc-preset__swatch,
.rc-preset__settings-icon {
  display: grid;
  width: 49px;
  height: 38px;
  margin: 2px auto var(--rc-sp-xs);
  border-radius: var(--rc-r-sm);
  box-shadow: inset 0 0 0 1px var(--rc-hairline);
}
.rc-preset__swatch { object-fit: cover; }
.rc-preset__settings-icon {
  place-items: center;
  /* Dashed, so the only way into preset management does not sit in the row pretending to be one
     more preset the way a filled tile did. */
  border: 1px dashed var(--rc-rule);
  background: var(--rc-paper);
  color: var(--rc-label);
  box-shadow: none;
}
.rc-preset__name { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--rc-text-sm); font-weight: 400; color: var(--rc-muted); }
.rc-preset[aria-pressed="true"] .rc-preset__name { color: var(--rc-ink); font-weight: 700; }

.rc-confirm-modal {
  position: fixed;
  inset: 0;
  z-index: calc(var(--rc-z-modal) + 1);
  display: grid;
  place-items: center;
  padding: var(--rc-sp-md);
  background: var(--rc-scrim);
}
.rc-confirm-modal[hidden] { display: none; }
.rc-confirm-dialog {
  width: min(100%, 440px);
  padding: var(--rc-sp-lg);
  border-radius: var(--rc-r-md);
  background: var(--rc-paper);
  box-shadow: 0 8px 28px rgba(0,0,0,.18);
}
.rc-confirm-dialog h2 { margin: 0 0 var(--rc-sp-xs); font-size: var(--rc-text-xl); font-weight: 700; }
.rc-confirm-dialog p { margin: 0; color: var(--rc-muted); font-size: var(--rc-text-md); line-height: 1.6; }
.rc-confirm-actions { justify-content: flex-end; margin-top: var(--rc-sp-md); }
.rc-confirm-notice-icon { display: grid; place-items: center; width: 56px; height: 56px; margin: 0 auto var(--rc-sp-md); color: var(--rc-accent); }
.rc-confirm-notice-icon[hidden] { display: none; }
.rc-confirm-dialog--notice p { text-align: center; }
.rc-confirm-dialog--notice .rc-confirm-actions { justify-content: center; margin-top: var(--rc-sp-lg); }
.rc-confirm-dialog--notice #rc-confirm-accept { width: 100%; min-height: 44px; text-align: center; }

.rc-preset-modal {
  position: fixed;
  inset: 0;
  z-index: var(--rc-z-modal);
  display: grid;
  place-items: center;
  padding: var(--rc-sp-md);
  background: var(--rc-scrim);
}
.rc-preset-modal[hidden] { display: none; }
.rc-preset-dialog {
  position: relative;
  width: min(100%, 560px);
  max-height: calc(100dvh - var(--rc-sp-2xl));
  overflow: auto;
  padding: var(--rc-sp-lg);
  border-radius: var(--rc-r-md);
  background: var(--rc-paper);
  box-shadow: 0 8px 28px rgba(0,0,0,.18);
}
.rc-preset-dialog h2 { margin: 0 var(--rc-sp-2xl) var(--rc-sp-2xs) 0; font-size: var(--rc-text-xl); font-weight: 700; }
.rc-preset-dialog__intro { margin: 0 0 var(--rc-sp-md); color: var(--rc-muted); font-size: var(--rc-text-md); }
.rc-preset-dialog__close { position: absolute; top: var(--rc-sp-sm); right: var(--rc-sp-sm); }
.rc-preset-menu { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--rc-sp-xs); }
.rc-preset-menu__button {
  min-height: 64px;
  padding: var(--rc-sp-sm);
  border: 1px solid var(--rc-rule);
  border-radius: var(--rc-r-sm);
  background: var(--rc-paper);
  color: var(--rc-ink);
  font-family: var(--rc-font-ui);
  font-size: var(--rc-text-md);
  font-weight: 600;
  line-height: 1.35;
}
.rc-preset-menu__button:hover { background: var(--rc-paper-sunk); }
.rc-preset-menu__button[aria-selected="true"] { border-color: transparent; color: var(--rc-accent-ink); background: var(--rc-paper); box-shadow: inset 0 0 0 1.5px var(--rc-accent); }
.rc-preset-panel { margin-top: var(--rc-sp-lg); padding: 0; border: 0; background: var(--rc-paper); }
.rc-preset-panel[hidden], #rc-manage-list[hidden], #rc-manage-help[hidden] { display: none; }
.rc-manage-list { margin: 0; padding: 0; list-style: none; display: grid; }
.rc-manage-item {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--rc-sp-xs);
  padding: var(--rc-sp-xs) 0;
  border: 0;
  border-bottom: 1px solid var(--rc-rule-soft);
  background: var(--rc-paper);
}
.rc-manage-item:last-child { border-bottom: 0; }
.rc-manage-item__swatch { width: 40px; height: 40px; border-radius: var(--rc-r-sm); border: 1px solid var(--rc-rule); }
.rc-manage-item__name { min-width: 0; min-height: 36px; }
.rc-manage-item__actions { display: flex; align-items: center; gap: var(--rc-sp-2xs); }
.rc-manage-item__action { min-height: 36px; }
.rc-manage-item__action.rc-icon-button { width: 34px; }
.rc-manage-item__action.rc-button--danger { padding: var(--rc-sp-xs) var(--rc-sp-sm); }
.rc-preset-panel .rc-label:first-child { margin-top: 0; }
.rc-preset-panel__primary { width: 100%; margin-top: var(--rc-sp-sm); }
.rc-preset-transfer-actions { display: grid; grid-template-columns: 1fr 1fr; gap: var(--rc-sp-xs); }
.rc-preset-empty { margin: 0; color: var(--rc-muted); text-align: center; font-size: var(--rc-text-md); }
#rc-model-preset-modal [hidden] { display: none; }
#rc-model-preset-modal .rc-preset-dialog {
  width: min(100%, 420px);
  padding: 0 18px 10px;
  border: 1px solid var(--rc-rule);
  border-radius: 14px;
  overscroll-behavior: contain;
}
.rc-info-head, .rc-info-tools, .rc-model-manage-item {
  display: flex; align-items: center; gap: 8px;
}
.rc-info-head {
  position: sticky; top: 0; z-index: 1;
  min-height: 62px; background: var(--rc-paper);
}
.rc-info-head h2 { flex: 1; margin: 0; font-size: 19px; }
#rc-model-preset-back { margin-left: -10px; }
#rc-model-preset-close { margin-right: -10px; }
.rc-info-tools { padding-bottom: 10px; gap: 6px; }
#rc-model-preset-status { margin: 0 auto 0 0; }
#rc-model-preset-modal .rc-button { font-size: var(--rc-text-setting); min-height: 38px; }
#rc-model-preset-order { padding-inline: 6px; color: var(--rc-muted); }
#rc-model-preset-order[aria-pressed="true"] { color: var(--rc-accent); }
.rc-model-manage-list { padding: 0; margin: 0; list-style: none; }
.rc-model-manage-item { min-height: 68px; border-top: var(--rc-item-line); gap: 4px; }
.rc-info-row {
  flex: 1; display: flex; min-width: 0; align-items: center; gap: 8px;
  min-height: 67px; padding: 9px 0; text-align: left; border: 0; background: none;
  color: var(--rc-ink); font-size: 16px; font-weight: 650;
}
.rc-info-row:focus-visible { outline: 2px solid var(--rc-focus); outline-offset: 1px; }
.rc-info-row > span { flex: 1; min-width: 0; }
.rc-info-row b, .rc-info-row small { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rc-info-row small { margin-top: 3px; font-size: var(--rc-text-sm); font-weight: 400; color: var(--rc-muted); }
.rc-info-row svg { color: var(--rc-muted); transform: rotate(-90deg); }
#rc-model-preset-form .rc-label { color: var(--rc-ink); margin: 12px 0 6px; font-size: var(--rc-text-setting); }
#rc-model-preset-form .rc-field { min-height: 44px; padding: 10px 12px; font-size: 16px; }
.rc-info-hint { margin: 18px 0 0; padding-top: 13px; color: var(--rc-accent); border-top: var(--rc-item-line); font-size: var(--rc-text-sm); }
#rc-model-preset-delete { width: 100%; margin-top: 6px; background: transparent; border-color: transparent; }
#rc-model-preset-modal .rc-info-error { margin: 10px 0 0; color: var(--rc-danger); font-size: var(--rc-text-sm); }

/* Shared label column keeps the first slider and the alignment choices on the same axis. */
.rc-control:not([hidden]), #rc-texture-wrap:not([hidden]) {
  display: grid;
  grid-template-columns: var(--rc-label-width) minmax(0, 1fr);
  gap: var(--rc-setting-gap);
  align-items: center;
  min-height: 64px;
  padding-block: 12px;
  border-bottom: var(--rc-item-line);
  color: var(--rc-ink);
  font-size: var(--rc-text-setting);
}
.rc-control__head { min-width: 0; line-height: 1.35; word-break: keep-all; }
.rc-group__body > :last-child:not([hidden]), .rc-section__body > .rc-setting:last-child:not([hidden]) { border-bottom: 0; }
.rc-number-control:not([hidden]) {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 76px;
  align-items: center;
  gap: 14px;
}
#rc-texture-wrap:has(#rc-texture-strength-wrap:not([hidden])) { grid-template-columns: var(--rc-label-width) minmax(0, 1fr) 72px; }
#rc-texture-strength-wrap:not([hidden]) { grid-template-columns: minmax(0, 1fr) 62px; gap: 8px; }
#rc-texture-strength-wrap .rc-number-entry { background: transparent; padding-inline: 0; }
#rc-webfont-controls:not([hidden]) { padding-bottom: 16px; border-bottom: var(--rc-item-line); }
.rc-setting .rc-color-control { width: 150px; margin-left: auto; }
.rc-range {
  --rc-range-progress: 0%;
  width: 100%;
  min-width: 0;
  height: 40px;
  margin: 0;
  background: linear-gradient(
    to right,
    var(--rc-ink) 0%,
    var(--rc-ink) var(--rc-range-progress),
    var(--rc-rule) var(--rc-range-progress),
    var(--rc-rule) 100%
  ) center / 100% 4px no-repeat;
  appearance: none;
  -webkit-appearance: none;
  outline: none;
}
.rc-range::-webkit-slider-runnable-track { height: 4px; border-radius: var(--rc-r-pill); background: transparent; }
.rc-range::-webkit-slider-thumb { width: 16px; height: 16px; margin-top: -6px; border: 0; border-radius: 50%; background: var(--rc-ink); appearance: none; -webkit-appearance: none; }
.rc-range::-moz-range-track { height: 4px; border: 0; border-radius: var(--rc-r-pill); background: transparent; }
.rc-range::-moz-range-progress { height: 4px; border-radius: var(--rc-r-pill); background: var(--rc-ink); }
.rc-range::-moz-range-thumb { width: 16px; height: 16px; border: 0; border-radius: 50%; background: var(--rc-ink); }
.rc-number-entry { height: 36px; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: var(--rc-sp-2xs); padding: 0 8px 0 2px; border: 1px solid transparent; border-radius: var(--rc-r-sm); background: var(--rc-paper-sunk); color: var(--rc-ink); font-size: var(--rc-text-setting); font-weight: 600; }
.rc-number-entry:focus-within { border-color: var(--rc-accent); outline: 2px solid var(--rc-focus); outline-offset: 2px; }
.rc-number-entry input { width: 100%; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--rc-ink); padding: 0; appearance: textfield; text-align: right; font-variant-numeric: tabular-nums; }
.rc-number-entry input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
#rc-color-row:not([hidden]) { padding-block: 12px; border-bottom: var(--rc-item-line); grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
#rc-color-row:not([hidden]):has(> [hidden]) { grid-template-columns: minmax(0, 1fr); }
.rc-color-control { display: flex; align-items: center; min-width: 0; background: var(--rc-paper-sunk); border-radius: var(--rc-r-sm); }
.rc-color-code { flex: 1; min-width: 0; height: 42px; padding: 0 4px; border-color: transparent; font-family: var(--rc-font-num); font-weight: 600; text-transform: uppercase; }
.rc-color-picker { order: -1; width: 38px; height: 42px; padding: 10px 8px; border: 0; background: transparent; cursor: pointer; }
.rc-color-picker::-webkit-color-swatch-wrapper { padding: 0; }
.rc-color-picker::-webkit-color-swatch { border-radius: 3px; border: 1px solid var(--rc-hairline); }
.rc-segment { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.rc-segment label { position: relative; display: grid; align-items: center; min-height: 40px; cursor: pointer; }
.rc-segment input { position: absolute; opacity: 0; pointer-events: none; }
.rc-segment span {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 36px;
  border-radius: var(--rc-r-sm);
  background: var(--rc-paper-sunk);
  color: var(--rc-ink);
  white-space: nowrap;
  font-size: var(--rc-text-setting);
}
.rc-segment svg { width: 16px; height: 16px; flex: none; }
.rc-segment label:hover span { box-shadow: inset 0 0 0 1px var(--rc-rule); }
.rc-segment input:checked + span { background: var(--rc-ink); color: var(--rc-paper); font-weight: 600; }
@container (max-width: 340px) {
  .rc-control:not([hidden]), #rc-texture-wrap:not([hidden]) { --rc-setting-gap: 6px; --rc-label-width: 118px; }
  .rc-item-label { gap: 5px; }
  .rc-item-label > svg { width: 16px; height: 16px; }
  .rc-number-control:not([hidden]) { gap: 8px; }
  .rc-segment, .rc-segment span { gap: 3px; }
  .rc-segment svg { width: 14px; height: 14px; }
}
@container (max-width: 319px) {
  .rc-control:not([hidden]), #rc-texture-wrap:not([hidden]) { --rc-label-width: 86px; }
}
@container (max-width: 310px) {
  #rc-texture-strength-wrap:not([hidden]) { grid-row: 2; grid-column: 1 / -1; }
  #rc-texture-wrap:has(#rc-texture-strength-wrap:not([hidden])) { grid-template-columns: 1fr 1fr; }
}
@container (max-width: 284px) {
  .rc-control:not([hidden]) { grid-template-columns: minmax(0, 1fr); }
  #rc-color-row:not([hidden]) { grid-template-columns: minmax(0, 1fr); }
}

#rc-photo-choose { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; padding: 0 4px; font-weight: 400; color: var(--rc-muted); font-size: var(--rc-text-sm); }
#rc-photo-choose + .rc-summary-icon { margin-left: 0; }
.rc-photo-box:not([hidden]) { padding-block: 12px; border-bottom: var(--rc-item-line); display: flex; align-items: center; justify-content: space-between; gap: 10px; }
#rc-photo-clear { flex: none; }
.rc-photo-status { color: var(--rc-muted); font-size: var(--rc-text-sm); overflow-wrap: anywhere; }

.rc-photo-save-modal {
  position: fixed;
  inset: 0;
  z-index: var(--rc-z-modal);
  display: grid;
  place-items: center;
  padding: var(--rc-sp-md);
  background: var(--rc-scrim);
}
.rc-photo-save-modal[hidden] { display: none; }
.rc-photo-save-dialog {
  position: relative;
  width: min(100%, 620px);
  max-height: calc(100dvh - var(--rc-sp-2xl));
  overflow: auto;
  padding: var(--rc-sp-lg);
  border-radius: var(--rc-r-md);
  background: var(--rc-paper);
  box-shadow: 0 8px 28px rgba(0,0,0,.18);
}
.rc-photo-save-dialog h2 { margin: 0 var(--rc-sp-2xl) var(--rc-sp-xs) 0; font-size: var(--rc-text-xl); font-weight: 700; }
.rc-photo-save-dialog p { margin: 0 0 var(--rc-sp-md); color: var(--rc-muted); font-size: var(--rc-text-md); line-height: 1.55; }
.rc-photo-save-close { position: absolute; top: var(--rc-sp-sm); right: var(--rc-sp-sm); }
.rc-photo-save-image-wrap { padding: var(--rc-sp-xs); border-radius: var(--rc-r-md); background: var(--rc-paper-sunk); }
.rc-photo-save-image-wrap img { display: block; width: 100%; height: auto; max-height: 62dvh; object-fit: contain; border-radius: var(--rc-r-sm); -webkit-touch-callout: default; user-select: auto; }
.rc-photo-save-actions { justify-content: flex-end; }

.rc-toast {
  position: fixed;
  left: 50%;
  bottom: var(--rc-sp-lg);
  /* Feedback can be emitted while a modal stays open (for example after deleting a preset), so it
     sits above every modal layer rather than behind the scrim. */
  z-index: var(--rc-z-toast);
  max-width: min(440px, calc(100vw - var(--rc-sp-xl)));
  transform: translate(-50%, 18px);
  opacity: 0;
  pointer-events: none;
  border-radius: var(--rc-r-sm);
  padding: var(--rc-sp-sm) var(--rc-sp-md);
  background: var(--rc-ink);
  color: var(--rc-paper);
  font-size: var(--rc-text-md);
  box-shadow: 0 8px 28px rgba(0,0,0,.18);
  transition: opacity var(--rc-dur) var(--rc-ease), transform var(--rc-dur) var(--rc-ease);
}
.rc-toast[data-visible="true"] { opacity: 1; transform: translate(-50%, 0); }
.rc-toast[data-kind="error"] { background: var(--rc-danger-deep); color: #fff; }

@media (max-width: 920px) {
  body { overflow: auto; }
  #risu-capture-root {
    --rc-pane-x: 20px;
    /* Keep long previews bounded as the phone URL bar moves. */
    --rc-preview-h: clamp(150px, 32svh, 320px);
  }
  #risu-capture-root.rc-preview-collapsed { --rc-preview-h: 46px; }
  .rc-topbar { grid-template-columns: minmax(0, 1fr) auto; padding: 0 var(--rc-sp-xs); }
  .rc-workspace { height: auto; display: block; }

  /* Kept in view while the editor scrolls, so a style change is visible without scrolling back. */
  .rc-preview-pane {
    position: sticky;
    top: var(--rc-topbar-h);
    z-index: calc(var(--rc-z-sticky) + 1);
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 16px var(--rc-pane-x) 0;
    overflow: visible;
  }
  .rc-preview-shell { width: 100%; }
  /* Cropped, not scaled down: a long quote keeps its full width and is cut off at the strip's
     height, with a fade marking the cut. The full image stays one tap away under 크게. */
  .rc-preview-card {
    position: relative;
    display: block;
    padding: 0;
    max-height: calc(var(--rc-preview-h) - 58px);
    overflow: hidden;
    border-radius: 0;
    box-shadow: 0 0 0 1px var(--rc-hairline);
  }
  .rc-preview-card[data-clipped="true"]::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 40px;
    background: linear-gradient(transparent, var(--rc-preview-fade));
    pointer-events: none;
  }
  .rc-preview-meta { margin-top: 2px; }
  .rc-preview-tools { display: flex; }
  .rc-preview-collapsed .rc-preview-pane, .rc-typing .rc-preview-pane { padding-top: 6px; }
  .rc-preview-collapsed .rc-preview-card, .rc-typing .rc-preview-card { display: none; }
  .rc-preview-collapsed .rc-preview-meta, .rc-typing .rc-preview-meta { margin-top: 0; }

  .rc-editor-pane { overflow: visible; border-left: 0; }
  .rc-tabbar { top: calc(var(--rc-topbar-h) + var(--rc-preview-offset, var(--rc-preview-h))); }

  .rc-mobile-preview-open .rc-preview-pane {
    position: fixed;
    inset: var(--rc-topbar-h) 0 0;
    z-index: calc(var(--rc-z-sticky) + 2);
    display: block;
    min-height: 0;
    padding: 54px var(--rc-sp-md) var(--rc-sp-lg);
    overflow: auto;
  }
  .rc-mobile-preview-open .rc-preview-shell { width: min(100%, 560px); margin: 0 auto; }
  .rc-mobile-preview-open .rc-preview-card { display: block; padding: 0; max-height: none; overflow: visible; border-radius: 0; }
  .rc-mobile-preview-open .rc-preview-card::after { display: none; }
  .rc-mobile-preview-open .rc-preview-tools { display: none; }
  .rc-mobile-preview-open .rc-preview-close {
    position: fixed;
    top: calc(var(--rc-topbar-h) + var(--rc-sp-xs));
    right: var(--rc-sp-sm);
    z-index: calc(var(--rc-z-sticky) + 3);
    display: block;
    background: var(--rc-paper);
  }
}

@media (min-width: 1400px) {
  .rc-workspace { grid-template-columns: minmax(420px, 1fr) minmax(560px, 700px); }
  #rc-tab-style:not([hidden]) { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: var(--rc-sp-md); }
  #rc-tab-style .rc-preset-bar { grid-column: 1 / -1; }
  #rc-tab-style .rc-row { grid-template-columns: 1fr; }
}

.rc-work-savebar {
  display: flex;
  align-items: center;
  gap: var(--rc-sp-xs);
  /* The strip spans the pane like the tab bar above it. */
  margin-inline: calc(var(--rc-pane-x) * -1);
  padding: 10px var(--rc-pane-x);
  border-bottom: 1px solid var(--rc-rule);
  background: var(--rc-card);
}
.rc-work-savebar .rc-button { flex: 0 0 auto; }
.rc-work-savebar [hidden] { display: none; }
/* An open work gets a line of its own, so its state is never cut off by a long name. */
.rc-work-savebar:has(.rc-autosave-status[data-open="true"]) { flex-wrap: wrap; }
.rc-work-savebar:has(.rc-autosave-status[data-open="true"]) #rc-reset { margin-left: auto; }
.rc-autosave-status[data-open="true"] { order: 1; flex: 1 0 100%; margin-left: 0; }
.rc-autosave-status[data-dirty="true"] { color: var(--rc-accent-ink); font-weight: 600; }
.rc-autosave-status {
  margin-left: auto;
  min-width: 0;
  color: var(--rc-muted);
  font-size: var(--rc-text-sm);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rc-project-dialog { width: min(780px, 100%); }
.rc-project-save-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: var(--rc-sp-xs);
  margin-top: var(--rc-sp-md);
}
.rc-project-transfer {
  display: flex;
  flex-wrap: wrap;
  gap: var(--rc-sp-xs);
  margin-top: var(--rc-sp-sm);
}
.rc-project-list {
  display: grid;
  gap: var(--rc-sp-sm);
  margin-top: var(--rc-sp-lg);
}
.rc-project-card {
  display: grid;
  grid-template-columns: 116px minmax(0, 1fr);
  gap: var(--rc-sp-md);
  padding: var(--rc-sp-sm);
  border: 1px solid var(--rc-rule);
  border-radius: var(--rc-r-md);
  background: var(--rc-paper);
}
.rc-project-thumb {
  width: 116px;
  height: 96px;
  border-radius: var(--rc-r-sm);
  background: var(--rc-paper-sunk);
  object-fit: cover;
}
.rc-project-thumb--empty {
  display: grid;
  place-items: center;
  color: var(--rc-muted);
  font-size: var(--rc-text-sm);
  text-align: center;
}
.rc-project-card__main { min-width: 0; }
.rc-project-card__title {
  margin: 0;
  font-size: var(--rc-text-md);
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rc-project-card__meta,
.rc-project-card__preview {
  margin: 4px 0 0;
  color: var(--rc-muted);
  font-size: var(--rc-text-sm);
}
.rc-project-card__preview {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rc-project-card__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: var(--rc-sp-sm);
}
.rc-project-empty {
  margin: var(--rc-sp-lg) 0 0;
  padding: var(--rc-sp-lg);
  border: 1px dashed var(--rc-rule);
  border-radius: var(--rc-r-md);
  color: var(--rc-muted);
  text-align: center;
}

@media (max-width: 520px) {
  .rc-editor-pane { --rc-pane-x: 12px; --rc-card-pad: 14px; }
  .rc-work-savebar { flex-wrap: wrap; }
  .rc-work-savebar #rc-reset { margin-left: auto; }
  .rc-autosave-status { order: 1; flex: 1 0 100%; margin-left: 0; }
  .rc-topbar h1 { margin-left: var(--rc-sp-2xs); font-size: var(--rc-text-md); }
  .rc-project-save-row { grid-template-columns: 1fr; }
  .rc-project-card { grid-template-columns: 88px minmax(0, 1fr); gap: var(--rc-sp-sm); }
  .rc-project-thumb { width: 88px; height: 78px; }
  .rc-topbar__right { gap: 4px; }
  .rc-topbar { grid-template-columns: minmax(0, 1fr) auto; }
  .rc-theme-switch span { width: 41px; height: 32px; }
  .rc-topbar__right { grid-column: 2; justify-self: end; }
  .rc-topbar .rc-button { min-height: 36px; padding: var(--rc-sp-2xs) var(--rc-sp-xs); font-size: var(--rc-text-sm); }
  .rc-topbar .rc-icon-button { width: 36px; padding: 0; }
  .rc-topbar .rc-button--primary { min-width: 52px; }
  .rc-topbar__right .rc-button { padding-inline: 6px; }
  .rc-field, .rc-textarea { font-size: 16px; }
  .rc-row { grid-template-columns: minmax(0, 1fr); }
  .rc-preset-grid { margin-inline: calc(var(--rc-sp-2xs) * -1); padding-inline: var(--rc-sp-2xs); }
  .rc-preset-dialog { padding: var(--rc-sp-md); border-radius: var(--rc-r-md); }
  .rc-marker__colors { grid-template-columns: repeat(5, minmax(0, 1fr)); }
  .rc-guide-head { padding-left: var(--rc-sp-md); }
  .rc-guide-tabs { flex-wrap: nowrap; margin-right: calc(var(--rc-sp-sm) * -1); padding-bottom: 2px; overflow-x: auto; }
  .rc-guide-tabs button { flex: none; }
  .rc-guide-body { padding-inline: var(--rc-sp-md); }
  .rc-guide-row { grid-template-columns: minmax(0, 1fr); gap: var(--rc-sp-xs); }
  .rc-guide-row--head { display: none; }
  .rc-guide-body dl > div { grid-template-columns: minmax(0, 1fr); gap: 2px; }
  .rc-preset-menu { grid-template-columns: 1fr; }
  .rc-preset-menu__button { min-height: 48px; text-align: left; }
  .rc-preset-transfer-actions { grid-template-columns: 1fr; }
  .rc-manage-item {
    grid-template-columns: 40px minmax(0, 1fr);
    grid-template-areas:
      "swatch name"
      "actions actions";
  }
  .rc-manage-item__swatch { grid-area: swatch; }
  .rc-manage-item__name { grid-area: name; }
  .rc-manage-item__actions { grid-area: actions; justify-content: flex-end; }
  .rc-replacement {
    grid-template-columns: minmax(0, 1fr) 22px minmax(0, 1fr) 36px;
    grid-template-areas:
      "find arrow replace remove"
      "case case count count";
  }
  .rc-replacement__case { margin-top: var(--rc-sp-2xs); }
  .rc-count { display: block; margin-top: var(--rc-sp-2xs); }
  .rc-photo-save-modal { padding: var(--rc-sp-xs); }
  .rc-photo-save-dialog { padding: var(--rc-sp-md); border-radius: var(--rc-r-md); }
  .rc-confirm-modal { padding: var(--rc-sp-xs); }
  .rc-confirm-dialog { padding: var(--rc-sp-md); border-radius: var(--rc-r-md); }
  #rc-model-preset-modal .rc-button--primary { padding-inline: 12px; }
}
@media (max-width: 370px) {
  .rc-editor-pane { --rc-pane-x: 10px; --rc-card-pad: 12px; }
  .rc-topbar__left { gap: 2px; }
  .rc-topbar__right .rc-button { padding-inline: 5px; }
  .rc-theme-switch span { width: 37px; }
}
@media (max-width: 340px) {
  .rc-editor-pane { --rc-pane-x: 8px; --rc-card-pad: 10px; }
  .rc-topbar { padding-inline: 4px; }
  .rc-topbar__right { gap: 0; }
  .rc-topbar__right .rc-button { padding-inline: 4px; }
  .rc-topbar .rc-button--primary { min-width: 44px; }
  .rc-theme-switch span { width: 34px; }
  #risu-capture-root { --rc-pane-x: 14px; }
  .rc-color-picker { width: 32px; padding-inline: 5px; }
  .rc-select-wrap { --rc-arrow-space: 17px; }
}
`;
  const MAX_PHOTO_BYTES = 20 * 1024 * 1024;
  const PHOTO_TYPES = /* @__PURE__ */ new Set(["image/png", "image/jpeg", "image/webp"]);
  const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
  const MAX_PRESET_FILE_BYTES = 1024 * 1024;
  const TAB_NAMES = ["content", "style"];
  const MOBILE_LAYOUT_QUERY = "(max-width: 920px)";
  const METADATA_BINDINGS = [
    ["bot", "rc-bot", "rc-bot-visible"],
    ["model", "rc-model", "rc-model-visible"],
    ["preset", "rc-prompt-preset", "rc-preset-visible"]
  ];
  function element(id) {
    const found = document.getElementById(id);
    if (!found) throw new Error(`필수 UI 요소를 찾을 수 없습니다: ${id}`);
    return found;
  }
  function updateRangeProgress(range) {
    const min = Number(range.min);
    const max = Number(range.max);
    const value = Number(range.value);
    const progress = max > min ? (value - min) / (max - min) * 100 : 0;
    range.style.setProperty("--rc-range-progress", `${Math.min(100, Math.max(0, progress))}%`);
  }
  function newRule() {
    return {
      id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      find: "",
      replace: "",
      caseSensitive: false
    };
  }
  const MODEL_PRESET_STORAGE_KEY = "risu_capture_model_presets_v1";
  const MAX_MODEL_PRESETS = 30;
  const MODEL_PRESET_LABEL_MAX = 40;
  // The existing storage key also accepts older { id, label, model } buttons.
  const PRESET_FIELDS = [
    { key: "bot", name: "봇 이름", max: 120 },
    { key: "model", name: "모델명", max: 160 },
    { key: "preset", name: "프롬프트 프리셋", max: 160 }
  ];
  const QUOTE_REPLACEMENTS = {
    "“": '"',
    "”": '"',
    "„": '"',
    "‟": '"',
    "‘": "'",
    "’": "'",
    "‚": "'",
    "‛": "'"
  };
  function normalizeQuotationMarks(value) {
    let count = 0;
    const text = value.replace(/[“”„‟‘’‚‛]/gu, (character) => {
      count += 1;
      return QUOTE_REPLACEMENTS[character];
    });
    return { text, count };
  }
  function normalizeModelPresetText(value) {
    return String(value ?? "").trim().replace(/\s+/gu, " ");
  }
  function createModelPresetId() {
    try {
      return `model-${crypto.randomUUID()}`;
    } catch {
      return `model-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    }
  }
  function validateModelPreset(candidate, presets, excludeId) {
    const label = normalizeModelPresetText(candidate.label);
    if (!label) return { ok: false, message: "버튼명을 입력해 주세요." };
    if (Array.from(label).length > MODEL_PRESET_LABEL_MAX) {
      return { ok: false, message: `버튼명은 ${MODEL_PRESET_LABEL_MAX}자 이하여야 합니다.` };
    }
    if (presets.some((item) => item.id !== excludeId && item.label.toLocaleLowerCase() === label.toLocaleLowerCase())) {
      return { ok: false, message: "이미 사용 중인 버튼명입니다." };
    }
    const fields = {};
    for (const { key, name, max } of PRESET_FIELDS) {
      if (typeof candidate[key] !== "string") continue;
      const value = normalizeModelPresetText(candidate[key]);
      if (!value) continue;
      if (Array.from(value).length > max) return { ok: false, message: `${name} 입력은 ${max}자 이하여야 합니다.` };
      fields[key] = value;
    }
    if (!Object.keys(fields).length) return { ok: false, message: "적용할 값을 하나 이상 입력해 주세요." };
    return { ok: true, value: { label, ...fields } };
  }
  function parseModelPresets(raw) {
    if (!raw) return [];
    try {
      const value = JSON.parse(raw);
      if (!Array.isArray(value)) return [];
      const presets = [];
      for (const candidate of value.slice(0, MAX_MODEL_PRESETS)) {
        if (!candidate || typeof candidate !== "object") continue;
        const validation = validateModelPreset(candidate, presets);
        if (!validation.ok) continue;
        const id = typeof candidate.id === "string" && candidate.id && !presets.some((p) => p.id === candidate.id)
          ? candidate.id : createModelPresetId();
        presets.push({ id, ...validation.value });
      }
      return presets;
    } catch {
      return [];
    }
  }
  async function loadModelPresets() {
    try {
      return parseModelPresets(await webStorage.getItem(MODEL_PRESET_STORAGE_KEY));
    } catch {
      return [];
    }
  }
  function normalizeHexInput(value) {
    const normalized = value.trim().toUpperCase();
    const withHash = /^[0-9A-F]{6}$/.test(normalized) ? `#${normalized}` : normalized;
    return HEX_COLOR_PATTERN.test(withHash) ? withHash : null;
  }
  function isIosDevice() {
    return /iPad|iPhone|iPod/u.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  }
  function cloneMetadata() {
    return {
      enabled: true,
      divider: true,
      bot: { value: "", visible: true },
      model: { value: "", visible: true },
      preset: { value: "", visible: true }
    };
  }
  // Fixed outlines from FONT_CHOICES only; nothing a user typed ever reaches this markup.
  function fontSample(width, outline) {
    return `<svg class="rc-font-sample" viewBox="0 -112 ${width} 150" aria-hidden="true" focusable="false"><path d="${outline}"/></svg>`;
  }
  // Each row shows what to type and a plain HTML sketch of how the image draws it.
  function guideMarkup() {
    const row = (code, result, note = "") => `<div class="rc-guide-row"><div><pre>${code}</pre>${note ? `<p>${note}</p>` : ""}</div><div class="rc-guide-page">${result}</div></div>`;
    const section = (id, title, lead, body) => `<section id="rc-guide-${id}"><h3 tabindex="-1">${title}</h3>${lead}${body}</section>`;
    const columns = '<div class="rc-guide-row rc-guide-row--head" aria-hidden="true"><span>이렇게 쓰면</span><span>이렇게 나옵니다</span></div>';
    return [
      section("text", "글자 꾸미기", "<p>본문 위의 버튼을 눌러도 똑같이 들어갑니다. 꾸밀 글자를 먼저 선택하세요.</p>", columns + [
        row("**굵게**", "<b>굵게</b>"),
        row("*기울임*", "<i>기울임</i>"),
        row("***굵은 기울임***", "<b><i>굵은 기울임</i></b>"),
        row("~~취소선~~", "<s>취소선</s>"),
        row("==형광펜==", "<mark>형광펜</mark>", "색은 <strong>형광펜</strong>에서 볼 수 있습니다."),
        row("&gt; 인용문", '<span class="rc-guide-quote">인용문</span>', "줄 맨 앞에 씁니다."),
        row("&gt;&gt; 작은 글씨", "<small>작은 글씨</small>", "줄 맨 앞에 씁니다."),
        row("---", '<span class="rc-guide-line"></span>', "한 줄에 이것만 씁니다."),
        row("+++", '<span class="rc-guide-dots">· · · · · · ·</span>', "한 줄에 이것만 씁니다.")
      ].join("")),
      section("note", "주석과 코멘트", `<ol>
          <li>본문에서 주석을 달 단어를 마우스로 선택합니다.</li>
          <li><strong>주석 달기</strong>를 누르면 <code>[[황동|]]</code>처럼 바뀌고, 커서가 <code>|</code> 뒤에서 깜빡입니다.</li>
          <li>그 자리에 설명을 이어서 씁니다. 직접 <code>[[단어|설명]]</code>이라고 써도 됩니다.</li>
        </ol>`, columns + [
        row("[[황동|구리와 아연의 합금]] 손잡이", '황동<sup>1)</sup> 손잡이<span class="rc-guide-foot"><sup>1)</sup> 구리와 아연의 합금</span>', "주석 표시: 각주"),
        row("[[황동|구리와 아연의 합금]] 손잡이", '황동<span class="rc-guide-inline">(구리와 아연의 합금)</span> 손잡이', "주석 표시: 본문 속 괄호"),
        row("[[황동|구리와 아연의 합금]] 손잡이", '<span class="rc-guide-dotted">황동</span> 손잡이<span class="rc-guide-box"><b>황동</b>구리와 아연의 합금</span>', "주석 표시: 코멘트 상자"),
        row("그가 웃었다.\n// 130턴 만에 처음 웃음", '그가 웃었다.<span class="rc-guide-box">130턴 만에 처음 웃음</span>', "감상은 줄 맨 앞에 //를 쓰고 한 칸 띄어 적습니다. <strong>코멘트 넣기</strong>를 눌러도 됩니다.")
      ].join("") + "<p><strong>주석 표시</strong>를 <strong>모두 숨기기</strong>로 바꾸면 본문은 그대로 두고 주석과 코멘트만 이미지에서 뺄 수 있습니다.</p>"),
      section("bilingual", "영문 병기", "<p>한글 줄 바로 아랫줄에 영문을 붙여넣으면 짝을 지어 보여 줍니다. 영문이 위, 한글이 아래여도 됩니다. 한글 문단과 영문 문단이 번갈아 나오는 글은 사이에 빈 줄이 있어도 됩니다.</p>", columns + [
        row("문은 열려 있었다.\nThe door was open.", '문은 열려 있었다.<span class="rc-guide-sub rc-guide-en">The door was open.</span>', "영문 병기: 한글 크게, 영문 작게"),
        row("문은 열려 있었다.\nThe door was open.", '<span class="rc-guide-en">The door was open.</span><span class="rc-guide-sub">문은 열려 있었다.</span>', "영문 병기: 영문 크게, 한글 작게")
      ].join("") + "<p>쓴 그대로 보이게 하려면 <strong>영문 병기</strong>를 <strong>끄기</strong>로 바꿉니다. 영문 글꼴은 <strong>디자인</strong> 탭의 <strong>영문 글꼴</strong>에서 바꿉니다.</p>"),
      section("cast", "형광펜", `<ol>
          <li>본문 위의 형광펜 버튼(${ICONS.marker})을 누르면 색이 나옵니다.</li>
          <li>칠할 글자를 선택하고 색을 누릅니다. 따옴표 대사는 안을 한 번 누르고 색만 눌러도 됩니다.</li>
          <li><strong>따옴표 대사 모두 칠하기</strong>를 누르면 글에 있는 대사가 한꺼번에 칠해집니다.</li>
        </ol>`, columns + [
        row("==“늦었군.”== 그가 말했다.", "<mark>“늦었군.”</mark> 그가 말했다.", "색을 안 적으면 노랑입니다."),
        row("==“늦었군.”|분홍== 그가 말했다.", '<mark class="rc-guide-pink">“늦었군.”</mark> 그가 말했다.', HIGHLIGHT_COLORS.map(([label]) => label).join(" · "))
      ].join("") + "<p><strong>인물마다 색을 정해 두려면</strong> 대사 앞에 이름을 쓰고, 본문 아래에 뜨는 <strong>카일 대사에 형광펜 칠하기</strong> 버튼을 누릅니다. 색은 <strong>등장인물</strong>에서 바꾸고, <strong>형광펜으로 구분</strong>을 끄면 인물 색만 빠집니다.</p>" + columns
        + row("카일: “늦었군.”", "<mark>“늦었군.”</mark>", "앞의 이름은 이미지에서 빠집니다.")),
      section("save", "저장", "", `<dl>
          <div><dt>PNG 저장</dt><dd>완성한 이미지를 파일로 받습니다.</dd></div>
          <div><dt>작업 저장</dt><dd>나중에 다시 고칠 수 있게 <strong>저장함</strong>에 넣습니다. 저장함에서 불러온 작업을 고쳤다면 <strong>수정 저장</strong>은 같은 작업에 덮어쓰고, <strong>새로 저장</strong>은 따로 하나 더 만듭니다.</dd></div>
          <div><dt>임시저장</dt><dd>쓰던 내용은 저절로 남아서, 창을 닫았다 열어도 이어서 쓸 수 있습니다.</dd></div>
          <div><dt>전체 백업 JSON</dt><dd>저장함은 지금 쓰는 브라우저에만 있습니다. 컴퓨터를 바꾸거나 인터넷 사용 기록을 지우기 전에 저장함에서 백업을 받아 두세요.</dd></div>
        </dl>`)
    ].join("");
  }
  const GUIDE_TABS = [["text", "글자 꾸미기"], ["note", "주석·코멘트"], ["bilingual", "영문 병기"], ["cast", "형광펜"], ["save", "저장"]];
  function createMarkup() {
    const photoFadeOptions = `<option value="0">부드럽게</option><option value="${PHOTO_FADE_STEPS}">계단식</option>`;
    return `
    <div id="risu-capture-root" hidden>
      <header class="rc-topbar">
        <div class="rc-topbar__left">
          <button id="rc-close" class="rc-button rc-button--quiet rc-icon-button" type="button" aria-label="닫기">${ICONS.arrowLeft}</button>
          <h1>Log Capture</h1>
          <div class="rc-theme-switch" role="radiogroup" aria-label="화면 모드">
            <label>
              <input id="rc-light-mode" type="radio" name="rc-theme" value="light" aria-label="라이트 모드" checked>
              <span>${ICONS.sun}</span>
            </label>
            <label>
              <input id="rc-dark-mode" type="radio" name="rc-theme" value="dark" aria-label="다크 모드">
              <span>${ICONS.moon}</span>
            </label>
          </div>
        </div>
        <div class="rc-topbar__right">
          <button id="rc-detect" class="rc-button" type="button">정보 불러오기</button>
          <button id="rc-guide" class="rc-button" type="button">사용법</button>
          <button id="rc-save" class="rc-button rc-button--primary" type="button">PNG 저장</button>
        </div>
      </header>

      <main class="rc-workspace">
        <section id="rc-preview-pane" class="rc-preview-pane" aria-label="이미지 미리보기">
          <button id="rc-preview-close" class="rc-button rc-button--quiet rc-icon-button rc-preview-close" type="button" aria-label="미리보기 닫기">${ICONS.x}</button>
          <div class="rc-preview-shell">
            <div id="rc-preview-card" class="rc-preview-card"><canvas id="rc-preview" width="720" height="240"></canvas></div>
            <div class="rc-preview-meta">
              <span id="rc-preview-message" aria-live="polite">PNG</span>
              <span id="rc-size">720 × 240px</span>
              <div class="rc-preview-tools">
                <button id="rc-preview-expand" class="rc-preview-tool" type="button">${ICONS.arrowsMaximize}<span>크게</span></button>
                <button id="rc-preview-collapse" class="rc-preview-tool rc-preview-tool--icon" type="button" aria-expanded="true" aria-label="미리보기 접기"><span aria-hidden="true">${ICONS.chevronUp}</span></button>
              </div>
            </div>
          </div>
        </section>

        <aside id="rc-editor-pane" class="rc-editor-pane">
          <div class="rc-tabbar">
            <div class="rc-tabs" role="tablist" aria-label="편집 영역">
              <button id="rc-tab-btn-content" class="rc-tab" type="button" role="tab" data-tab="content" aria-selected="true" aria-controls="rc-tab-content">${ICONS.type}내용</button>
              <button id="rc-tab-btn-style" class="rc-tab" type="button" role="tab" data-tab="style" aria-selected="false" aria-controls="rc-tab-style">${ICONS.sliders}디자인</button>
            </div>
          </div>

          <div class="rc-work-savebar" aria-label="작업물 저장">
            <button id="rc-work-save" class="rc-button" type="button">작업 저장</button>
            <button id="rc-work-save-new" class="rc-button" type="button" hidden>새로 저장</button>
            <button id="rc-work-library" class="rc-button" type="button">저장함</button>
            <span id="rc-autosave-status" class="rc-autosave-status" aria-live="polite">임시저장 준비 중</span>
            <button id="rc-reset" class="rc-button rc-button--quiet" type="button">초기화</button>
          </div>

          <div id="rc-tab-content" class="rc-tabpanel" role="tabpanel" aria-labelledby="rc-tab-btn-content">
          <details class="rc-section" open>
            <summary><span>본문</span><span class="rc-summary-icon">${ICONS.chevronDown}</span></summary>
            <div class="rc-section__body">
              <div class="rc-format" role="toolbar" aria-label="본문 서식">
                <button type="button" data-format="bold" aria-label="굵게" title="굵게"><b>가</b></button>
                <button type="button" data-format="italic" aria-label="기울임" title="기울임"><i>가</i></button>
                <button type="button" data-format="strike" aria-label="취소선" title="취소선"><s>가</s></button>
                <button id="rc-marker-toggle" type="button" aria-label="형광펜" title="형광펜" aria-expanded="false" aria-controls="rc-marker">${ICONS.marker}</button>
                <button type="button" data-format="quote" aria-label="인용" title="인용">${ICONS.quote}</button>
                <button type="button" data-format="small" aria-label="작은 글씨" title="작은 글씨"><small>가</small></button>
                <button type="button" data-format="line" aria-label="실선" title="실선">${ICONS.line}</button>
                <button type="button" data-format="dots" aria-label="점 장식" title="점 장식">${ICONS.dots}</button>
              </div>
              <div id="rc-marker" class="rc-marker" role="group" aria-label="형광펜" hidden></div>
              <textarea id="rc-text" class="rc-textarea" aria-label="이미지로 만들 내용" placeholder="**굵게**&#10;*기울임*&#10;~~취소선~~&#10;==형광펜==&#10;> 인용&#10;>> 작은 글씨&#10;--- 실선&#10;+++ 점 장식"></textarea>
              <div class="rc-note-actions">
                <button id="rc-add-note" class="rc-button" type="button">${ICONS.note}주석 달기</button>
                <button id="rc-add-comment" class="rc-button" type="button">${ICONS.comment}코멘트 넣기</button>
              </div>
              <div id="rc-cast" class="rc-cast" role="group" aria-label="대사 지정" hidden></div>
              <div class="rc-cast" id="rc-cast-hint" hidden><button id="rc-cast-add" type="button">${ICONS.marker}<span></span></button></div>
              <p class="rc-help">단어를 선택하고 <strong>주석 달기</strong>를 누른 뒤, 커서 자리에 설명을 이어서 쓰세요. 한글 줄 바로 아랫줄에 영문을 붙여넣으면 짝지어 보여 줍니다. <button id="rc-guide-more" class="rc-text-link" type="button">사용법 보기</button></p>
              <div class="rc-setting">
                <label class="rc-item-label" for="rc-note-style">${ICONS.note}주석 표시</label>
                <select id="rc-note-style" class="rc-select"><option value="footnote">각주</option><option value="inline">본문 속 괄호</option><option value="box">코멘트 상자</option><option value="hidden">모두 숨기기</option></select>
              </div>
              <div class="rc-setting">
                <label class="rc-item-label" for="rc-bilingual">${ICONS.latin}영문 병기</label>
                <select id="rc-bilingual" class="rc-select"><option value="under">한글 크게, 영문 작게</option><option value="first">영문 크게, 한글 작게</option><option value="off">끄기</option></select>
              </div>
              <div class="rc-setting">
                <label class="rc-item-label" for="rc-word-break">${ICONS.wrap}개행 기준</label>
                <select id="rc-word-break" class="rc-select"><option value="character">글자 단위</option><option value="word">단어 단위</option></select>
              </div>
              <label class="rc-setting"><span class="rc-item-label">${ICONS.indent}들여쓰기</span><input id="rc-indent" class="rc-indent-switch" type="checkbox" role="switch"></label>
            </div>
          </details>

          <details class="rc-section" id="rc-speakers">
            <summary>
              <span>등장인물</span>
              <button id="rc-add-speaker" class="rc-button rc-button--quiet" type="button">＋ 인물 추가</button>
              <span class="rc-summary-icon">${ICONS.chevronDown}</span>
            </summary>
            <div class="rc-section__body">
              <div id="rc-speaker-list" class="rc-speaker-list"></div>
              <p class="rc-help">여기에 이름을 추가하고 본문에 <code>카일: “대사”</code>처럼 쓰면, 대사가 그 인물의 색으로 칠해지고 앞의 이름은 빠집니다. 이름 없이 칠하려면 본문 위의 형광펜 버튼을 쓰세요.</p>
              <div class="rc-inline-actions"><button id="rc-find-speakers" class="rc-button" type="button">본문에서 이름 찾기</button></div>
              <label class="rc-setting"><span class="rc-item-label">${ICONS.marker}형광펜으로 구분</span><input id="rc-speaker-highlight" class="rc-indent-switch" type="checkbox" role="switch" checked></label>
              <label class="rc-setting"><span class="rc-item-label">${ICONS.people}이미지 아래에 이름 표시</span><input id="rc-speaker-legend" class="rc-indent-switch" type="checkbox" role="switch" checked></label>
            </div>
          </details>

          <details class="rc-section">
            <summary>
              <span>단어 치환</span>
              <button id="rc-add-rule" class="rc-button rc-button--quiet" type="button">＋ 규칙 추가</button>
              <span class="rc-summary-icon">${ICONS.chevronDown}</span>
            </summary>
            <div class="rc-section__body">
              <div id="rc-replacements" class="rc-replacement-list"></div>
              <div class="rc-replacement-actions">
                <button id="rc-normalize-quotes" class="rc-button" type="button">따옴표 통일</button>
                <button id="rc-apply-rules" class="rc-button rc-button--primary" type="button">전체 치환</button>
              </div>
              <div class="rc-replacement-feedback">
                <span id="rc-replacement-result" class="rc-help" aria-live="polite"></span>
                <button id="rc-undo-rules" class="rc-button rc-button--quiet" type="button" hidden>실행 취소</button>
              </div>
            </div>
          </details>

          <details class="rc-section">
            <summary><span class="rc-summary-heading"><span>하단 정보</span><button id="rc-model-preset-settings" class="rc-summary-settings" type="button" aria-label="하단 정보 프리셋 설정" title="하단 정보 프리셋 설정">${ICONS.settings}</button></span><span class="rc-summary-icon">${ICONS.chevronDown}</span></summary>
            <div class="rc-section__body">
              <div class="rc-switch-row">
                <label class="rc-switch"><input id="rc-metadata-visible" class="rc-checkbox" type="checkbox" checked><span>하단 정보 표시</span></label>
                <label class="rc-switch"><input id="rc-divider-visible" class="rc-checkbox" type="checkbox" checked><span>구분선 표시</span></label>
              </div>
              <div id="rc-model-preset-buttons" class="rc-model-preset-buttons" aria-label="하단 정보 빠른 선택" hidden></div>
              <label class="rc-label rc-item-label" for="rc-bot">봇 이름</label>
              <div class="rc-fieldline"><input id="rc-bot-visible" class="rc-checkbox" type="checkbox" checked aria-label="봇 이름 표시"><input id="rc-bot" class="rc-field" type="text" maxlength="120" placeholder="예: 리수"></div>
              <label class="rc-label rc-item-label" for="rc-model">모델명</label>
              <div class="rc-fieldline"><input id="rc-model-visible" class="rc-checkbox" type="checkbox" checked aria-label="모델명 표시"><input id="rc-model" class="rc-field" type="text" maxlength="160" placeholder="예: Claude Sonnet"></div>
              <label class="rc-label rc-item-label" for="rc-prompt-preset">프롬프트 프리셋</label>
              <div class="rc-fieldline"><input id="rc-preset-visible" class="rc-checkbox" type="checkbox" checked aria-label="프롬프트 프리셋 표시"><input id="rc-prompt-preset" class="rc-field" type="text" maxlength="160" placeholder="예: Roleplay v2"></div>
            </div>
          </details>
          </div>

          <div id="rc-tab-style" class="rc-tabpanel" role="tabpanel" aria-labelledby="rc-tab-btn-style" hidden>
          <section class="rc-preset-bar" aria-label="스타일 프리셋">
            <div id="rc-preset-grid" class="rc-preset-grid" role="group" tabindex="0" aria-label="스타일 프리셋 목록, 좌우로 스크롤할 수 있습니다"></div>
          </section>

          <details class="rc-group" id="rc-background" open>
            <summary class="rc-group__title">
              <span>배경</span>
              <button id="rc-photo-choose" class="rc-button rc-button--quiet" type="button" title="PNG · JPEG · WebP, 최대 20MB">${ICONS.photo}사진 가져오기</button>
              <span class="rc-summary-icon">${ICONS.chevronDown}</span>
            </summary>
            <div class="rc-group__body">
              <input id="rc-photo-input" type="file" accept="image/png,image/jpeg,image/webp" hidden>
              <div class="rc-photo-box" id="rc-photo-box" hidden>
                <span id="rc-photo-status" class="rc-photo-status"></span>
                <button id="rc-photo-clear" class="rc-button rc-button--danger" type="button" disabled>사진 제거</button>
              </div>
              <div class="rc-setting">
                <label class="rc-item-label" for="rc-background-kind">${ICONS.layers}배경 유형</label>
                <select id="rc-background-kind" class="rc-select"><option value="solid">단색</option><option value="gradient">그라데이션</option><option value="photo">사진</option></select>
              </div>
              <div id="rc-photo-placement-wrap" hidden>
                <div class="rc-setting">
                  <label class="rc-item-label" for="rc-photo-placement">${ICONS.photo}사진 배치</label>
                  <select id="rc-photo-placement" class="rc-select">
                    <option value="cover">전체에 맞게 확대</option>
                    <option value="top">상단 배치</option>
                    <option value="top-fade">상단 배치 + 그라데이션</option>
                  </select>
                </div>
                <div id="rc-photo-fade-wrap" class="rc-setting" hidden>
                  <label class="rc-item-label" for="rc-photo-fade">${ICONS.fade}사진 그라데이션</label>
                  <select id="rc-photo-fade" class="rc-select">${photoFadeOptions}</select>
                </div>
                <div id="rc-photo-base-wrap" class="rc-setting" hidden>
                  <label class="rc-item-label" for="rc-photo-base">${ICONS.base}사진 아래 배경</label>
                  <select id="rc-photo-base" class="rc-select"><option value="solid">단색</option><option value="gradient">그라데이션</option></select>
                </div>
              </div>
              <div class="rc-row" id="rc-color-row">
                <div><div class="rc-color-control"><input id="rc-color1" aria-label="1색상 HEX 코드" class="rc-field rc-color-code" type="text" inputmode="text" maxlength="7" spellcheck="false" placeholder="#414B4B"><input id="rc-color1-picker" class="rc-color-picker" type="color" aria-label="1색상 선택"></div></div>
                <div id="rc-color2-wrap"><div class="rc-color-control"><input id="rc-color2" aria-label="2색상 HEX 코드" class="rc-field rc-color-code" type="text" inputmode="text" maxlength="7" spellcheck="false" placeholder="#263131"><input id="rc-color2-picker" class="rc-color-picker" type="color" aria-label="2색상 선택"></div></div>
              </div>
              <div id="rc-color-pairs" class="rc-color-pairs" role="group" aria-label="추천 배경색과 글자색"></div>
              <div id="rc-gradient-controls" hidden>
                <div class="rc-setting">
                  <label class="rc-item-label" for="rc-gradient-direction">${ICONS.direction}그라데이션 방향</label>
                  <select id="rc-gradient-direction" class="rc-select"><option value="vertical">상→하</option><option value="horizontal">좌→우</option><option value="diagonal">대각선 ↘</option></select>
                  <button id="rc-swap-colors" class="rc-button rc-button--quiet" type="button" aria-label="1색상과 2색상 교환" title="1색상과 2색상 교환">⇄</button>
                </div>
              </div>
              <details class="rc-more"><summary>질감 · 오버레이 · 모서리${ICONS.chevronDown}</summary>
              <div id="rc-texture-wrap" class="rc-setting">
                <label class="rc-item-label" for="rc-texture">${ICONS.texture}질감</label>
                <div id="rc-texture-strength-wrap" class="rc-number-control">
                  <input id="rc-texture-strength" class="rc-range" type="range" min="0" max="100" step="1" aria-label="질감 강도">
                  <label class="rc-number-entry"><input id="rc-texture-strength-input" type="number" min="0" max="100" step="1" aria-label="질감 강도 직접 입력"><span>%</span></label>
                </div>
                <select id="rc-texture" class="rc-select"><option value="none">없음</option><option value="noise">그레인</option><option value="paper">종이</option><option value="stars">별</option></select>
              </div>
              <div class="rc-control"><div class="rc-control__head"><label class="rc-item-label" for="rc-overlay">${ICONS.overlay}<span id="rc-overlay-label">어두운 오버레이</span></label></div><div class="rc-number-control"><input id="rc-overlay" class="rc-range" type="range" min="0" max="85" step="1"><label class="rc-number-entry"><input id="rc-overlay-input" type="number" min="0" max="85" step="1" aria-label="어두운 오버레이 직접 입력"><span>%</span></label></div></div>
              <div class="rc-control"><div class="rc-control__head"><label class="rc-item-label" for="rc-corner-radius">${ICONS.corner}모서리 둥글기</label></div><div class="rc-number-control"><input id="rc-corner-radius" class="rc-range" type="range" min="0" max="${MAX_CORNER_RADIUS}" step="1"><label class="rc-number-entry"><input id="rc-corner-radius-input" type="number" min="0" max="${MAX_CORNER_RADIUS}" step="1" aria-label="모서리 둥글기 직접 입력"><span>px</span></label></div></div>
              </details>
            </div>
          </details>

          <details class="rc-group" open>
            <summary class="rc-group__title"><span>글자</span><span class="rc-summary-icon">${ICONS.chevronDown}</span></summary>
            <div class="rc-group__body">
              <div class="rc-setting">
                <span class="rc-item-label">${ICONS.type}글꼴</span>
                <button id="rc-font-toggle" class="rc-font-toggle" type="button" aria-expanded="false" aria-controls="rc-font-list"></button>
              </div>
              <div id="rc-font-list" class="rc-font-list" role="group" aria-label="글꼴 고르기" hidden></div>
              <select id="rc-font" hidden aria-hidden="true">${FONT_KEYS.map((key) => `<option value="${key}"></option>`).join("")}</select>
              <div class="rc-setting">
                <span class="rc-item-label">${ICONS.latin}영문 글꼴</span>
                <button id="rc-latin-font-toggle" class="rc-font-toggle" type="button" aria-expanded="false" aria-controls="rc-latin-font-list"></button>
              </div>
              <div id="rc-latin-font-list" class="rc-font-list" role="group" aria-label="영문 글꼴 고르기" hidden></div>
              <select id="rc-latin-font" hidden aria-hidden="true">${LATIN_KEYS.map((key) => `<option value="${key}"></option>`).join("")}</select>
              <div id="rc-webfont-controls" hidden>
                <label class="rc-label rc-item-label" for="rc-webfont-source">${ICONS.link}웹폰트 CSS 주소 / @import</label>
                <textarea id="rc-webfont-source" class="rc-field" rows="3" maxlength="8000" spellcheck="false" placeholder="@import url('https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@200..900&amp;display=swap');"></textarea>
                <label class="rc-label rc-item-label" for="rc-webfont-family">${ICONS.type}적용할 글꼴명 (font-family)</label>
                <input id="rc-webfont-family" class="rc-field" type="text" maxlength="160" spellcheck="false" placeholder="Noto Serif KR">
                <div class="rc-inline-actions"><button id="rc-webfont-apply" class="rc-button" type="button">웹폰트 적용</button></div>
              </div>
              <div class="rc-control"><div class="rc-control__head"><label class="rc-item-label" for="rc-font-size">${ICONS.typeSize}글자 크기</label></div><div class="rc-number-control"><input id="rc-font-size" class="rc-range" type="range" min="14" max="72" step="1"><label class="rc-number-entry"><input id="rc-font-size-input" type="number" min="14" max="72" step="1" aria-label="글자 크기 직접 입력"><span>px</span></label></div></div>
              <div class="rc-setting"><label class="rc-item-label" for="rc-text-color">${ICONS.ink}글자 색 (HEX)</label><div class="rc-color-control"><input id="rc-text-color" class="rc-field rc-color-code" type="text" inputmode="text" maxlength="7" spellcheck="false" placeholder="#FFFFFF"><input id="rc-text-color-picker" class="rc-color-picker" type="color" aria-label="글자 색 선택"></div></div>
              <div class="rc-control"><div class="rc-control__head"><span class="rc-item-label">${ICONS.alignLeft}정렬</span></div>
                <div class="rc-segment" role="radiogroup" aria-label="정렬">
                  <label><input id="rc-align-left" type="radio" name="rc-align" value="left"><span>${ICONS.alignLeft}왼쪽</span></label>
                  <label><input id="rc-align-center" type="radio" name="rc-align" value="center"><span>${ICONS.alignCenter}가운데</span></label>
                  <label><input id="rc-align-justify" type="radio" name="rc-align" value="justify" aria-label="양쪽 정렬"><span>${ICONS.alignJustify}양쪽</span></label>
                </div>
              </div>
              <div class="rc-control"><div class="rc-control__head"><label class="rc-item-label" for="rc-line-height">${ICONS.lineHeight}행간</label></div><div class="rc-number-control"><input id="rc-line-height" class="rc-range" type="range" min="1.1" max="2.2" step="0.05"><label class="rc-number-entry"><input id="rc-line-height-input" type="number" min="1.1" max="2.2" step="0.05" aria-label="행간 직접 입력"><span>배</span></label></div></div>
              <div class="rc-control"><div class="rc-control__head"><label class="rc-item-label" for="rc-padding">${ICONS.margin}좌우 여백</label></div><div class="rc-number-control"><input id="rc-padding" class="rc-range" type="range" min="40" max="120" step="2"><label class="rc-number-entry"><input id="rc-padding-input" type="number" min="40" max="120" step="2" aria-label="좌우 여백 직접 입력"><span>px</span></label></div></div>
            </div>
          </details>
          </div>
        </aside>
      </main>
      <div id="rc-confirm-modal" class="rc-confirm-modal" hidden>
        <section id="rc-confirm-dialog" class="rc-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="rc-confirm-title" aria-describedby="rc-confirm-description">
          <div id="rc-confirm-notice-icon" class="rc-confirm-notice-icon" aria-hidden="true" hidden>
            <svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" focusable="false">
              <circle cx="12" cy="12" r="9"/>
              <path d="M12 7v6"/>
              <circle cx="12" cy="16.5" r="0.8" fill="currentColor" stroke="none"/>
            </svg>
          </div>
          <h2 id="rc-confirm-title"></h2>
          <p id="rc-confirm-description"></p>
          <div class="rc-inline-actions rc-confirm-actions">
            <button id="rc-confirm-cancel" class="rc-button" type="button">취소</button>
            <button id="rc-confirm-alternative" class="rc-button" type="button" hidden></button>
            <button id="rc-confirm-accept" class="rc-button rc-button--danger" type="button"></button>
          </div>
        </section>
      </div>
      <div id="rc-photo-save-modal" class="rc-photo-save-modal" hidden>
        <section class="rc-photo-save-dialog" role="dialog" aria-modal="true" aria-labelledby="rc-photo-save-title">
          <button id="rc-photo-save-close" class="rc-button rc-button--quiet rc-icon-button rc-photo-save-close" type="button" aria-label="사진 저장 안내 닫기">${ICONS.x}</button>
          <h2 id="rc-photo-save-title">사진 앱에 저장</h2>
          <p>아래 이미지를 길게 누른 뒤 <strong>사진 앱에 저장</strong> 또는 <strong>이미지 저장</strong>을 선택하세요.</p>
          <div class="rc-photo-save-image-wrap"><img id="rc-photo-save-image" alt="저장할 Log Capture 이미지"></div>
          <div class="rc-inline-actions rc-photo-save-actions">
            <button id="rc-photo-share" class="rc-button" type="button" hidden>공유</button>
            <button id="rc-photo-save-file" class="rc-button" type="button">파일로 다운로드</button>
            <button id="rc-photo-save-done" class="rc-button rc-button--primary" type="button">닫기</button>
          </div>
        </section>
      </div>
      <div id="rc-preset-modal" class="rc-preset-modal" hidden>
        <section class="rc-preset-dialog" role="dialog" aria-modal="true" aria-labelledby="rc-preset-modal-title">
          <button id="rc-preset-modal-close" class="rc-button rc-button--quiet rc-icon-button rc-preset-dialog__close" type="button" aria-label="프리셋 관리 닫기">${ICONS.x}</button>
          <h2 id="rc-preset-modal-title">프리셋 관리</h2>
          <p class="rc-preset-dialog__intro">원하는 작업을 선택해 주세요.</p>
          <div class="rc-preset-menu" role="tablist" aria-label="프리셋 관리 작업">
            <button class="rc-preset-menu__button" type="button" data-preset-panel="new" role="tab" aria-selected="false">새 프리셋 추가</button>
            <button class="rc-preset-menu__button" type="button" data-preset-panel="transfer" role="tab" aria-selected="false">가져오기·내보내기</button>
            <button class="rc-preset-menu__button" type="button" data-preset-panel="manage" role="tab" aria-selected="false">편집 및 삭제</button>
          </div>

          <div id="rc-preset-panel-new" class="rc-preset-panel" role="tabpanel" hidden>
            <label class="rc-label" for="rc-preset-name">새 프리셋 이름</label>
            <input id="rc-preset-name" class="rc-field" type="text" maxlength="40" placeholder="나만의 프리셋">
            <button id="rc-create-preset" class="rc-button rc-button--primary rc-preset-panel__primary" type="button">현재 설정으로 추가</button>
            <p class="rc-help">내장 프리셋을 선택한 뒤 추가하면 사용자 프리셋으로 복제됩니다. 배경 사진과 본문은 포함되지 않습니다.</p>
          </div>

          <div id="rc-preset-panel-transfer" class="rc-preset-panel" role="tabpanel" hidden>
            <input id="rc-preset-import-input" type="file" accept="application/json,.json" hidden>
            <div class="rc-preset-transfer-actions">
              <button id="rc-import-presets" class="rc-button rc-button--primary" type="button">프리셋 가져오기</button>
              <button id="rc-export-presets" class="rc-button" type="button">프리셋 내보내기</button>
            </div>
            <p class="rc-help">JSON 파일로 옮길 수 있습니다. 기존 프리셋과 이름이 겹치면 가져온 프리셋 이름을 자동으로 구분합니다.</p>
          </div>

          <div id="rc-preset-panel-manage" class="rc-preset-panel" role="tabpanel" hidden>
            <p id="rc-manage-empty" class="rc-preset-empty" hidden>편집할 사용자 프리셋이 없습니다.</p>
            <ul id="rc-manage-list" class="rc-manage-list"></ul>
            <p id="rc-manage-help" class="rc-help">이름 칸을 고친 뒤 Enter를 누르거나 다른 곳을 누르면 저장됩니다. 위·아래 이동 버튼으로 바꾼 순서는 프리셋 목록에 그대로 반영됩니다.</p>
          </div>
        </section>
      </div>
      <div id="rc-model-preset-modal" class="rc-preset-modal" hidden>
        <section id="rc-model-preset-dialog" class="rc-preset-dialog" role="dialog" aria-modal="true" aria-labelledby="rc-model-preset-title">
          <div class="rc-info-head">
            <button id="rc-model-preset-back" class="rc-button rc-button--quiet rc-icon-button" type="button" aria-label="목록으로" hidden>${ICONS.arrowLeft}</button>
            <h2 id="rc-model-preset-title">하단 정보 프리셋</h2>
            <button id="rc-model-preset-close" class="rc-button rc-button--quiet rc-icon-button" type="button" aria-label="하단 정보 프리셋 닫기">${ICONS.x}</button>
            <button id="rc-model-preset-save" class="rc-button rc-button--primary" type="submit" form="rc-model-preset-form" hidden>저장</button>
          </div>
          <div id="rc-model-preset-index">
            <div class="rc-info-tools">
              <span id="rc-model-preset-status" class="rc-help"></span>
              <button id="rc-model-preset-order" class="rc-button rc-button--quiet" type="button" aria-pressed="false">순서 변경</button>
              <button id="rc-model-preset-add" class="rc-button rc-button--primary" type="button">＋ 추가</button>
            </div>
            <ul id="rc-model-preset-list" class="rc-model-manage-list"></ul>
          </div>
          <form id="rc-model-preset-form" hidden autocomplete="off">
            <label class="rc-label" for="rc-model-preset-label">버튼명</label>
            <input id="rc-model-preset-label" class="rc-field" type="text" maxlength="${MODEL_PRESET_LABEL_MAX}" placeholder="예: Sonnet" aria-required="true">
            <p class="rc-info-hint">빈칸은 적용할 때 기존 값을 유지해요.</p>
            ${PRESET_FIELDS.map(({key, name, max}) => `
              <label class="rc-label" for="rc-info-input-${key}">${name}</label>
              <input id="rc-info-input-${key}" class="rc-field" type="text" maxlength="${max}" placeholder="기존 값 유지">
            `).join("")}
            <p id="rc-model-preset-error" class="rc-info-error" role="alert" hidden></p>
            <button id="rc-model-preset-delete" class="rc-button rc-button--danger" type="button" hidden>프리셋 삭제</button>
          </form>
        </section>
      </div>
      <div id="rc-project-modal" class="rc-preset-modal" hidden>
        <section class="rc-preset-dialog rc-project-dialog" role="dialog" aria-modal="true" aria-labelledby="rc-project-modal-title">
          <button id="rc-project-modal-close" class="rc-button rc-button--quiet rc-icon-button rc-preset-dialog__close" type="button" aria-label="작업물 저장함 닫기">${ICONS.x}</button>
          <h2 id="rc-project-modal-title">작업물 저장함</h2>
          <p class="rc-preset-dialog__intro">본문·하단정보·치환규칙·디자인·배경사진까지 저장하고 나중에 그대로 다시 편집할 수 있습니다.</p>
          <div class="rc-project-save-row">
            <input id="rc-project-name" class="rc-field" type="text" maxlength="60" placeholder="작업물 이름">
            <button id="rc-project-overwrite" class="rc-button rc-button--primary" type="button">수정 저장</button>
            <button id="rc-project-save-new" class="rc-button" type="button">새로 저장</button>
          </div>
          <div class="rc-project-transfer">
            <input id="rc-project-import-input" type="file" accept="application/json,.json" hidden>
            <button id="rc-project-import" class="rc-button" type="button">백업 가져오기</button>
            <button id="rc-project-export-all" class="rc-button" type="button">전체 백업 JSON</button>
          </div>
          <p class="rc-help">작업물은 이 브라우저의 IndexedDB에 저장됩니다. 다른 컴퓨터로 옮길 때는 전체 백업 JSON을 사용하세요.</p>
          <p id="rc-project-empty" class="rc-project-empty" hidden>아직 저장한 작업물이 없습니다.</p>
          <div id="rc-project-list" class="rc-project-list"></div>
        </section>
      </div>
      <div id="rc-guide-modal" class="rc-preset-modal" hidden>
        <section class="rc-preset-dialog rc-guide" role="dialog" aria-modal="true" aria-labelledby="rc-guide-title">
          <div class="rc-guide-head">
            <h2 id="rc-guide-title">사용법</h2>
            <button id="rc-guide-close" class="rc-button rc-button--quiet rc-icon-button" type="button" aria-label="사용법 닫기">${ICONS.x}</button>
            <div class="rc-guide-tabs">${GUIDE_TABS.map(([id, label]) => `<button type="button" data-guide="${id}">${label}</button>`).join("")}</div>
          </div>
          <div id="rc-guide-body" class="rc-guide-body" tabindex="0" aria-label="사용법 내용">${guideMarkup()}</div>
        </section>
      </div>
      <div id="rc-toast" class="rc-toast" role="status" aria-live="polite"></div>
    </div>
  `;
  }
  class CaptureApp {
    root;
    canvas;
    style;
    userPresets;
    modelPresets;
    editingModelPresetId = null;
    orderingModelPresets = false;
    modelPresetSave = Promise.resolve();
    metadata = cloneMetadata();
    rules = [newRule()];
    previousText = null;
    photo = null;
    photoRequest = 0;
    usePhoto = false;
    activePresetId = null;
    confirmResolve = null;
    confirmReturnFocusId = null;
    renderFrame = null;
    renderRequest = 0;
    renderedRequest = -1;
    exporting = false;
    persistTimer = null;
    toastTimer = null;
    renderError = null;
    lastRuleCounts = [];
    photoSaveUrl = null;
    pendingPhotoSave = null;
    themeSave = Promise.resolve();
    noteStyle = "footnote";
    bilingual = "under";
    speakers = normalizeSpeakers();
    openPalette = -1;
    markColor = HIGHLIGHT_COLORS[0][1];
    sampleFonts = 0;
    draftTimer = null;
    draftReady = false;
    suspendDraft = false;
    currentProjectId = null;
    currentProjectName = "";
    projectThumbUrls = [];
    savedSignature = null;
    savedText = "";
    constructor(persisted, modelPresets, theme = "light") {
      const styleElement = document.createElement("style");
      styleElement.textContent = APP_STYLES;
      document.head.appendChild(styleElement);
      document.body.insertAdjacentHTML("beforeend", createMarkup());
      this.root = element("risu-capture-root");
      this.applyTheme(theme);
      this.canvas = element("rc-preview");
      this.style = normalizeStyle(persisted.lastStyle);
      this.userPresets = persisted.userPresets;
      this.modelPresets = modelPresets;
      this.bindEvents();
      this.syncAllControls();
      this.renderReplacementRules();
      this.renderSpeakers();
      this.renderColorPairs();
      this.renderPresetGrid();
      this.renderManageList();
      this.renderModelPresetButtons();
      this.renderModelPresetList();
    }
    applyTheme(theme) {
      document.documentElement.dataset.rcTheme = theme;
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#101010" : "#ffffff");
      element("rc-light-mode").checked = theme === "light";
      element("rc-dark-mode").checked = theme === "dark";
    }
    setDarkMode(enabled) {
      const theme = enabled ? "dark" : "light";
      this.applyTheme(theme);
      // Preserve tap order when storage writes take longer than a theme switch.
      this.themeSave = this.themeSave
        .then(() => webStorage.setItem(THEME_KEY, theme))
        .catch(() => this.toast("화면 모드 설정을 저장하지 못했습니다.", "error"));
    }
    async open() {
      this.root.hidden = false;
      try {
        await this.restoreAutosaveDraft();
      } catch (error) {
        console.warn("[Log Capture] 자동저장 복원 실패", error);
      }
      this.draftReady = true;
      this.scheduleRender();
      this.scheduleDraftSave();
    }
    async close() {
      this.closeMobilePreview();
      this.settleConfirm(false, false);
      this.hidePhotoSaveModal();
      this.hidePresetModal();
      this.hideModelPresetModal();
      this.hideProjectModal();
      await Promise.all([this.persistNow(), this.themeSave, this.modelPresetSave]);
      await this.saveDraftNow();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    bindEvents() {
      element("rc-light-mode").addEventListener("change", () => this.setDarkMode(false));
      element("rc-dark-mode").addEventListener("change", () => this.setDarkMode(true));
      element("rc-close").addEventListener("click", () => void this.close());
      element("rc-reset").addEventListener("click", () => void this.confirmReset());
      element("rc-detect").addEventListener("click", () => void this.fillDetectedMetadata(true));
      element("rc-save").addEventListener("click", () => void this.exportImage());
      element("rc-work-save").addEventListener("click", () => void this.saveWork());
      element("rc-work-save-new").addEventListener("click", () => void this.saveWorkAsNew());
      element("rc-work-library").addEventListener("click", () => void this.showProjectModal());
      element("rc-project-modal-close").addEventListener("click", () => this.hideProjectModal());
      element("rc-project-save-new").addEventListener("click", () => void this.saveProjectAsNewFromModal());
      element("rc-project-overwrite").addEventListener("click", () => void this.overwriteCurrentProjectFromModal());
      element("rc-project-name").addEventListener("keydown", (event) => {
        if (event.key === "Enter") void this.saveProjectAsNewFromModal();
      });
      const projectImportInput = element("rc-project-import-input");
      element("rc-project-import").addEventListener("click", () => projectImportInput.click());
      projectImportInput.addEventListener("change", () => void this.importWorkspaceBackup(projectImportInput.files?.[0]));
      element("rc-project-export-all").addEventListener("click", () => void this.exportWorkspaceBackup());
      const guideModal = element("rc-guide-modal");
      element("rc-guide").addEventListener("click", () => this.showGuide("rc-guide"));
      element("rc-guide-more").addEventListener("click", () => this.showGuide("rc-guide-more", "note"));
      element("rc-guide-close").addEventListener("click", () => this.hideGuide());
      guideModal.addEventListener("click", (event) => {
        const tab = event.target.closest?.("[data-guide]");
        if (tab) this.scrollGuide(tab.dataset.guide);
        else if (event.target === guideModal) this.hideGuide();
      });
      const projectModal = element("rc-project-modal");
      projectModal.addEventListener("click", (event) => {
        if (event.target === projectModal) this.hideProjectModal();
      });
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") void this.saveDraftNow();
      });
      element("rc-preview-expand").addEventListener("click", () => this.openMobilePreview());
      element("rc-preview-close").addEventListener("click", () => this.closeMobilePreview());
      element("rc-preview-collapse").addEventListener("click", () => this.togglePreviewCollapse());
      window.addEventListener("resize", () => {
        this.updateClippedHint();
        this.growText();
      });
      element("rc-text").closest("details").addEventListener("toggle", () => this.growText());
      // A short quote needs less sticky space than a tall photo. Observe the pane,
      // not the editor, so moving the tab bar cannot trigger another measurement.
      if (typeof ResizeObserver === "function") {
        const pane = element("rc-preview-pane");
        new ResizeObserver(() => {
          if (this.root.hidden || this.root.classList.contains("rc-mobile-preview-open")) return;
          this.root.style.setProperty("--rc-preview-offset", pane.offsetHeight + "px");
        }).observe(pane, { box: "border-box" });
      }
      TAB_NAMES.forEach((name, index) => {
        const button = element(`rc-tab-btn-${name}`);
        button.addEventListener("click", () => this.showTab(name));
        button.addEventListener("keydown", (event) => {
          const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
          if (!step) return;
          const next = TAB_NAMES[(index + step + TAB_NAMES.length) % TAB_NAMES.length];
          this.showTab(next);
          element(`rc-tab-btn-${next}`).focus();
          event.preventDefault();
        });
      });
      element("rc-photo-save-close").addEventListener("click", () => this.hidePhotoSaveModal());
      element("rc-photo-save-done").addEventListener("click", () => this.hidePhotoSaveModal());
      // A large asynchronous PNG may finish after the original tap has expired.
      element("rc-photo-share").addEventListener("click", async () => {
        const pending = this.pendingPhotoSave;
        if (!pending) return;
        const result = await this.tryIosPhotoShare(pending.blob, pending.filename);
        if (pending !== this.pendingPhotoSave) return;
        if (result === "shared") this.hidePhotoSaveModal();
        else if (result === "unsupported") this.toast("이미지를 길게 눌러 저장해 주세요.");
      });
      element("rc-photo-save-file").addEventListener("click", (event) => {
        if (!this.pendingPhotoSave) return;
        this.downloadBlob(this.pendingPhotoSave.blob, this.pendingPhotoSave.filename);
        const button = event.currentTarget;
        button.textContent = "다운로드됨";
        button.dataset.saved = "true";
        window.setTimeout(() => {
          button.textContent = "파일로 다운로드";
          delete button.dataset.saved;
        }, 1600);
      });
      element("rc-text").addEventListener("input", () => {
        // An old undo snapshot must never overwrite subsequent manual edits.
        if (this.previousText !== null || element("rc-replacement-result").textContent) {
          this.setReplacementFeedback("");
          this.lastRuleCounts = [];
          for (const count of document.querySelectorAll(".rc-replacement .rc-count")) count.textContent = "";
        }
        this.scheduleRender();
      });
      element("rc-note-style").addEventListener("change", (event) => {
        this.noteStyle = normalizeNoteStyle(event.currentTarget.value);
        this.scheduleRender();
      });
      element("rc-bilingual").addEventListener("change", (event) => {
        this.bilingual = event.currentTarget.value;
        this.scheduleRender();
      });
      for (const [id, insert] of [["rc-add-note", () => this.insertNote()], ["rc-add-comment", () => this.insertComment()]]) {
        const button = element(id);
        // Keep the text field focused, so its selection stays visible and the phone keyboard stays open.
        button.addEventListener("mousedown", (event) => event.preventDefault());
        button.addEventListener("click", insert);
      }
      for (const button of document.querySelectorAll("[data-format]")) {
        button.addEventListener("mousedown", (event) => event.preventDefault());
        button.addEventListener("click", () => this.applyFormat(button.dataset.format));
      }
      const markerToggle = element("rc-marker-toggle");
      markerToggle.addEventListener("mousedown", (event) => event.preventDefault());
      markerToggle.addEventListener("click", () => this.toggleMarker());
      element("rc-cast-add").addEventListener("click", () => {
        const names = this.unlistedSpeakers();
        this.speakers.list = this.speakers.list.filter((item) => item.name);
        element("rc-speakers").open = true;
        if (this.addSpeakers(names) === names.length) this.toast(`${names.join(", ")} 대사를 칠했습니다. 색은 등장인물에서 바꿀 수 있습니다.`);
      });
      // 2. Typing on a phone: fold the preview while the field is focused.
      let unfold = null;
      element("rc-text").addEventListener("focus", () => {
        window.clearTimeout(unfold);
        this.root.classList.add("rc-typing");
      });
      // Unfold after the tap that took the focus, or the button under the finger would move away.
      element("rc-text").addEventListener("blur", () => {
        unfold = window.setTimeout(() => this.root.classList.remove("rc-typing"), 350);
      });
      const confirmModal = element("rc-confirm-modal");
      element("rc-confirm-cancel").addEventListener("click", () => this.settleConfirm(false));
      element("rc-confirm-accept").addEventListener("click", () => this.settleConfirm(true));
      element("rc-confirm-alternative").addEventListener("click", () => this.settleConfirm("alternative"));
      confirmModal.addEventListener("click", (event) => {
        if (event.target === confirmModal) this.settleConfirm(false);
      });
      for (const [key, inputId, checkboxId] of METADATA_BINDINGS) {
        element(inputId).addEventListener("input", (event) => {
          this.metadata[key].value = event.currentTarget.value;
          this.scheduleRender();
        });
        element(checkboxId).addEventListener("change", (event) => {
          this.metadata[key].visible = event.currentTarget.checked;
          this.scheduleRender();
        });
      }
      element("rc-metadata-visible").addEventListener("change", (event) => {
        this.metadata.enabled = event.currentTarget.checked;
        this.updateMetadataControls();
        this.scheduleRender();
      });
      element("rc-divider-visible").addEventListener("change", (event) => {
        this.metadata.divider = event.currentTarget.checked;
        this.scheduleRender();
      });
      const addSpeaker = element("rc-add-speaker");
      addSpeaker.addEventListener("keydown", (event) => event.stopPropagation());
      addSpeaker.addEventListener("click", (event) => {
        event.preventDefault();
        element("rc-speakers").open = true;
        this.addSpeakers([""]);
        element("rc-speaker-list").querySelector(".rc-speaker:last-child input")?.focus();
      });
      element("rc-find-speakers").addEventListener("click", () => this.findSpeakers());
      for (const [id, key] of [["rc-speaker-highlight", "highlight"], ["rc-speaker-legend", "legend"]]) {
        element(id).addEventListener("change", (event) => {
          this.speakers[key] = event.currentTarget.checked;
          element("rc-speaker-legend").disabled = !this.speakers.highlight;
          this.scheduleRender();
        });
      }
      const addRule = element("rc-add-rule");
      addRule.addEventListener("keydown", (event) => event.stopPropagation());
      addRule.addEventListener("click", (event) => {
        event.preventDefault();
        const section = addRule.closest("details");
        this.captureRuleInputs();
        // Reuse the initial blank row when opening the section via Add.
        if (section.open || this.rules.length !== 1 || this.rules[0].find || this.rules[0].replace || this.rules[0].caseSensitive) {
          this.rules.push(newRule());
          this.renderReplacementRules();
          this.scheduleDraftSave();
        }
        section.open = true;
        element("rc-replacements").querySelector(".rc-replacement:last-child .rc-replacement__find")?.focus();
      });
      element("rc-apply-rules").addEventListener("click", () => this.applyRules());
      element("rc-normalize-quotes").addEventListener("click", () => this.normalizeQuotes());
      element("rc-undo-rules").addEventListener("click", () => this.undoRules());
      const modelPresetSettings = element("rc-model-preset-settings");
      modelPresetSettings.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        this.openModelPresetModal();
      });
      modelPresetSettings.addEventListener("keydown", (event) => event.stopPropagation());
      const modelPresetModal = element("rc-model-preset-modal");
      element("rc-model-preset-close").addEventListener("click", () => this.hideModelPresetModal());
      modelPresetModal.addEventListener("click", (event) => {
        if (event.target === modelPresetModal) this.hideModelPresetModal();
      });
      element("rc-model-preset-add").addEventListener("click", () => this.editModelPreset());
      element("rc-model-preset-back").addEventListener("click", () => this.showModelPresetList(this.editingModelPresetId));
      element("rc-model-preset-order").addEventListener("click", () => {
        this.orderingModelPresets = !this.orderingModelPresets;
        this.renderModelPresetList();
      });
      element("rc-model-preset-form").addEventListener("submit", (event) => {
        event.preventDefault();
        this.commitModelPreset();
      });
      element("rc-model-preset-delete").addEventListener("click", () => void this.deleteModelPreset());
      const presetGrid = element("rc-preset-grid");
      let dragPointerId = null;
      let dragStartX = 0;
      let dragStartScrollLeft = 0;
      let dragMoved = false;
      presetGrid.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "touch" || event.pointerType === "mouse" && event.button !== 0) return;
        dragPointerId = event.pointerId;
        dragStartX = event.clientX;
        dragStartScrollLeft = presetGrid.scrollLeft;
        dragMoved = false;
      });
      presetGrid.addEventListener("pointermove", (event) => {
        if (dragPointerId !== event.pointerId) return;
        const delta = event.clientX - dragStartX;
        if (!dragMoved && Math.abs(delta) > 4) {
          dragMoved = true;
          presetGrid.setPointerCapture?.(event.pointerId);
          presetGrid.dataset.dragging = "true";
        }
        if (!dragMoved) return;
        presetGrid.scrollLeft = dragStartScrollLeft - delta;
        event.preventDefault();
      });
      const finishPresetDrag = (event, preserveMoved) => {
        if (dragPointerId !== event.pointerId) return;
        if (presetGrid.hasPointerCapture?.(event.pointerId)) presetGrid.releasePointerCapture?.(event.pointerId);
        dragPointerId = null;
        delete presetGrid.dataset.dragging;
        if (!preserveMoved) dragMoved = false;
        else window.setTimeout(() => {
          dragMoved = false;
        }, 0);
      };
      presetGrid.addEventListener("pointerup", (event) => finishPresetDrag(event, true));
      presetGrid.addEventListener("pointercancel", (event) => finishPresetDrag(event, false));
      presetGrid.addEventListener("click", (event) => {
        if (!dragMoved) return;
        event.preventDefault();
        event.stopPropagation();
        dragMoved = false;
      }, true);
      presetGrid.addEventListener("wheel", (event) => {
        const maxScroll = presetGrid.scrollWidth - presetGrid.clientWidth;
        if (maxScroll <= 0) return;
        const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
        const nextScroll = Math.min(maxScroll, Math.max(0, presetGrid.scrollLeft + delta));
        if (nextScroll === presetGrid.scrollLeft) return;
        presetGrid.scrollLeft = nextScroll;
        event.preventDefault();
      }, { passive: false });
      presetGrid.addEventListener("keydown", (event) => {
        if (event.target !== presetGrid || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        presetGrid.scrollBy({ left: event.key === "ArrowRight" ? 164 : -164, behavior: "smooth" });
        event.preventDefault();
      });
      element("rc-create-preset").addEventListener("click", () => void this.createUserPreset());
      const presetImportInput = element("rc-preset-import-input");
      element("rc-import-presets").addEventListener("click", () => presetImportInput.click());
      element("rc-export-presets").addEventListener("click", () => this.exportPresets());
      presetImportInput.addEventListener("change", () => void this.importPresets(presetImportInput.files?.[0]));
      element("rc-preset-name").addEventListener("keydown", (event) => {
        if (event.key === "Enter") void this.createUserPreset();
      });
      const presetModal = element("rc-preset-modal");
      element("rc-preset-modal-close").addEventListener("click", () => this.hidePresetModal());
      presetModal.addEventListener("click", (event) => {
        if (event.target === presetModal) this.hidePresetModal();
      });
      document.querySelectorAll("[data-preset-panel]").forEach((button) => {
        button.addEventListener("click", () => this.showPresetPanel(button.dataset.presetPanel ?? "new"));
      });
      document.addEventListener("keydown", (event) => {
        if (!confirmModal.hidden && event.key === "Tab") {
          const buttons = [element("rc-confirm-cancel"), element("rc-confirm-alternative"), element("rc-confirm-accept")].filter((button) => !button.hidden && !button.disabled);
          const index = buttons.indexOf(document.activeElement);
          const next = event.shiftKey ? (index <= 0 ? buttons.length - 1 : index - 1) : (index + 1) % buttons.length;
          event.preventDefault();
          buttons[next]?.focus();
          return;
        }
        if (event.key !== "Escape" || event.isComposing) return;
        if (!confirmModal.hidden) this.settleConfirm(false);
        else if (!guideModal.hidden) this.hideGuide();
        else if (!modelPresetModal.hidden) {
          if (!element("rc-model-preset-form").hidden || this.orderingModelPresets) this.showModelPresetList(this.editingModelPresetId);
          else this.hideModelPresetModal();
        } else if (!projectModal.hidden) this.hideProjectModal();
        else if (!presetModal.hidden) this.hidePresetModal();
      });
      element("rc-photo-placement").addEventListener("change", (event) => {
        if (!this.photo) return;
        this.photo.placement = event.target.value;
        this.updateBackgroundControls();
        this.scheduleRender();
      });
      element("rc-photo-fade").addEventListener("change", (event) => {
        if (!this.photo) return;
        this.photo.fadeSteps = Number(event.target.value);
        this.scheduleRender();
      });
      for (const id of ["rc-texture", "rc-photo-base"]) {
        element(id).addEventListener("input", () => {
          this.readStyleControls();
          this.styleChanged();
        });
      }
      const backgroundKind = element("rc-background-kind");
      backgroundKind.addEventListener("input", () => {
        if (backgroundKind.value !== "photo") {
          this.usePhoto = false;
          this.readStyleControls();
          this.updatePhotoStatus();
          this.styleChanged();
          return;
        }
        if (!this.photo) {
          this.updatePhotoStatus();
          element("rc-photo-input").click();
          return;
        }
        this.usePhoto = true;
        this.updatePhotoStatus();
        this.scheduleRender();
      });
      const bindColorControl = (textId, pickerId) => {
        const textInput = element(textId);
        const picker = element(pickerId);
        const applyColor = (value, showError) => {
          const normalized = normalizeHexInput(value);
          if (!normalized) {
            if (showError) this.toast("색상은 #RRGGBB 형식의 HEX 코드로 입력해 주세요.", "error");
            this.syncAllControls();
            return;
          }
          textInput.value = normalized;
          picker.value = normalized;
          this.readStyleControls();
          this.styleChanged();
        };
        textInput.addEventListener("input", () => {
          if (normalizeHexInput(textInput.value)) applyColor(textInput.value, false);
        });
        textInput.addEventListener("blur", () => {
          if (!normalizeHexInput(textInput.value)) applyColor(textInput.value, true);
        });
        picker.addEventListener("input", () => applyColor(picker.value, false));
      };
      bindColorControl("rc-color1", "rc-color1-picker");
      bindColorControl("rc-color2", "rc-color2-picker");
      bindColorControl("rc-text-color", "rc-text-color-picker");
      element("rc-gradient-direction").addEventListener("change", () => {
        this.readStyleControls();
        this.styleChanged();
      });
      element("rc-swap-colors").addEventListener("click", () => this.swapGradientColors());
      for (const [id, choices] of [["rc-font", FONT_CHOICES], ["rc-latin-font", LATIN_CHOICES]]) {
        const list = element(`${id}-list`);
        const toggle = element(`${id}-toggle`);
        toggle.addEventListener("click", () => {
          list.hidden = !list.hidden;
          toggle.setAttribute("aria-expanded", String(!list.hidden));
        });
        for (const [key, name, character, width, outline] of choices) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "rc-font-choice";
          button.dataset.font = key;
          button.innerHTML = `${outline ? fontSample(width, outline) : ""}<span><b>${name}</b><small>${character}</small></span>`;
          // The list stays open, so that fonts can be compared on the preview one after another.
          button.addEventListener("click", () => {
            element(id).value = key;
            element(id).dispatchEvent(new Event("input"));
          });
          list.append(button);
        }
      }
      element("rc-latin-font").addEventListener("input", () => {
        this.readStyleControls();
        this.styleChanged();
      });
      element("rc-font").addEventListener("input", () => {
        this.readStyleControls();
        this.styleChanged();
      });
      const applyWebFont = () => {
        this.readStyleControls();
        this.styleChanged();
      };
      const applyWebFontWithNotice = () => {
        if (!stripWebFontStyleTag(element("rc-webfont-source").value).trim()) {
          void this.askConfirm("", "웹폰트 주소를 입력해주세요.", "확인", {
            notice: true,
            returnFocusId: "rc-webfont-source"
          });
          return;
        }
        applyWebFont();
      };
      element("rc-webfont-apply").addEventListener("click", applyWebFontWithNotice);
      const webFontSource = element("rc-webfont-source");
      webFontSource.addEventListener("input", () => {
        const cleaned = stripWebFontStyleTag(webFontSource.value);
        if (cleaned !== webFontSource.value) webFontSource.value = cleaned;
      });
      for (const id of ["rc-webfont-source", "rc-webfont-family"]) {
        element(id).addEventListener("change", applyWebFont);
      }
      element("rc-webfont-family").addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          applyWebFontWithNotice();
        }
      });
      element("rc-indent").addEventListener("change", applyWebFont);
      const pairedNumbers = [
        ["rc-texture-strength", "rc-texture-strength-input"],
        ["rc-overlay", "rc-overlay-input"],
        ["rc-corner-radius", "rc-corner-radius-input"],
        ["rc-font-size", "rc-font-size-input"],
        ["rc-line-height", "rc-line-height-input"],
        ["rc-padding", "rc-padding-input"]
      ];
      for (const [rangeId, numberId] of pairedNumbers) {
        const range = element(rangeId);
        const number = element(numberId);
        range.addEventListener("input", () => {
          number.value = range.value;
          this.readStyleControls();
          this.styleChanged();
        });
        number.addEventListener("input", () => {
          if (!number.value || !number.checkValidity()) return;
          range.value = number.value;
          this.readStyleControls();
          this.styleChanged();
        });
        number.addEventListener("change", () => {
          if (!number.value || !number.checkValidity()) this.updateControlValues();
        });
      }
      for (const id of ["rc-align-left", "rc-align-center", "rc-align-justify", "rc-word-break"]) {
        element(id).addEventListener("change", () => {
          this.readStyleControls();
          this.styleChanged();
        });
      }
      const photoInput = element("rc-photo-input");
      const choosePhoto = element("rc-photo-choose");
      choosePhoto.addEventListener("click", (event) => {
        event.preventDefault();
        element("rc-background").open = true;
        photoInput.click();
      });
      choosePhoto.addEventListener("keydown", (event) => event.stopPropagation());
      photoInput.addEventListener("change", () => {
        const file = photoInput.files?.[0];
        photoInput.value = "";
        void this.importPhoto(file);
      });
      element("rc-photo-clear").addEventListener("click", () => {
        this.photoRequest++;
        this.releasePhotoImage();
        this.photo = null;
        this.usePhoto = false;
        photoInput.value = "";
        this.updatePhotoStatus();
        this.scheduleRender();
      });
      // Read the final selection after handlers that may revert it (e.g. opening the photo picker).
      for (const select of document.querySelectorAll(".rc-setting .rc-select")) {
        const wrap = document.createElement("div");
        wrap.className = "rc-select-wrap";
        const ring = document.createElement("span");
        ring.className = "rc-select-ring";
        ring.setAttribute("aria-hidden", "true");
        select.before(wrap);
        wrap.append(select, ring);
        const updateRing = () => {
          ring.textContent = select.selectedOptions[0]?.label ?? "";
        };
        select.addEventListener("focus", updateRing);
        select.addEventListener("input", updateRing);
        select.addEventListener("change", updateRing);
      }
    }
    syncAllControls() {
      for (const [key, inputId, checkboxId] of METADATA_BINDINGS) {
        element(inputId).value = this.metadata[key].value;
        element(checkboxId).checked = this.metadata[key].visible;
      }
      element("rc-texture").value = this.style.background.texture;
      element("rc-font").value = this.style.font;
      element("rc-latin-font").value = this.style.latinFont;
      element("rc-webfont-source").value = this.style.webFontSource;
      element("rc-webfont-family").value = this.style.webFontFamily;
      element("rc-indent").checked = this.style.indent;
      element("rc-word-break").value = this.style.wordBreak;
      element("rc-note-style").value = this.noteStyle;
      element("rc-bilingual").value = this.bilingual;
      this.updateFontControls();
      element("rc-align-" + this.style.align).checked = true;
      this.updateControlValues();
      this.updatePhotoStatus();
      this.updateMetadataControls();
    }
    /**
     * `사진` is a UI-only third value for the background-kind select. A photo is never part of
     * StyleSettings - presets and pluginStorage must stay photo-free - so the style keeps its last
     * solid/gradient kind underneath while the photo is painting.
     */
    updateBackgroundControls() {
      const { kind } = this.style.background;
      const placement = this.photo?.placement ?? "cover";
      const covered = this.usePhoto && placement === "cover";
      element("rc-overlay-label").textContent = this.usePhoto && !covered ? "어두운 오버레이 (텍스트 영역)" : "어두운 오버레이";
      element("rc-background-kind").value = this.usePhoto ? "photo" : kind;
      element("rc-photo-placement-wrap").hidden = !this.usePhoto;
      element("rc-photo-placement").value = placement;
      element("rc-photo-fade-wrap").hidden = !this.usePhoto || placement !== "top-fade";
      element("rc-photo-fade").value = String(this.photo?.fadeSteps ?? 0);
      element("rc-photo-base-wrap").hidden = covered;
      element("rc-photo-base").value = kind;
      element("rc-texture-wrap").hidden = covered;
      element("rc-texture-strength-wrap").hidden = covered || this.style.background.texture === "none";
      element("rc-color-row").hidden = covered;
      element("rc-color-pairs").hidden = covered;
      element("rc-color2-wrap").hidden = kind !== "gradient";
      element("rc-gradient-controls").hidden = covered || kind !== "gradient";
      element("rc-gradient-direction").value = this.style.background.gradientDirection;
    }
    swapGradientColors() {
      const background = this.style.background;
      [background.color1, background.color2] = [background.color2, background.color1];
      this.updateControlValues();
      this.styleChanged();
    }
    updateFontControls() {
      for (const [id, choices, value] of [["rc-font", FONT_CHOICES, this.style.font], ["rc-latin-font", LATIN_CHOICES, this.style.latinFont]]) {
        for (const button of element(`${id}-list`).children) button.setAttribute("aria-pressed", String(button.dataset.font === value));
        const [, name, , width, outline] = choices.find(([key]) => key === value);
        const toggle = element(`${id}-toggle`);
        toggle.innerHTML = `${outline ? fontSample(width, outline) : ""}<span>${name}</span>${ICONS.chevronDown}`;
        toggle.setAttribute("aria-label", `${id === "rc-font" ? "글꼴" : "영문 글꼴"}: ${name}. 목록 열기`);
      }
      element("rc-webfont-controls").hidden = this.style.font !== "custom";
      element("rc-indent").disabled = this.style.align === "center";
    }
    updateMetadataControls() {
      const { enabled } = this.metadata;
      element("rc-metadata-visible").checked = enabled;
      const divider = element("rc-divider-visible");
      divider.checked = this.metadata.divider;
      divider.disabled = !enabled;
      for (const [, inputId, checkboxId] of METADATA_BINDINGS) {
        element(inputId).disabled = !enabled;
        element(checkboxId).disabled = !enabled;
      }
      this.renderModelPresetButtons();
    }
    readStyleControls() {
      const kindValue = element("rc-background-kind").value;
      const webFontSource = element("rc-webfont-source");
      webFontSource.value = stripWebFontStyleTag(webFontSource.value);
      this.style = normalizeStyle({
        background: {
          // `사진` carries no style kind of its own; keep the one underneath it.
          kind: kindValue === "photo" ? element("rc-photo-base").value : kindValue,
          gradientDirection: element("rc-gradient-direction").value,
          texture: element("rc-texture").value,
          textureStrength: Number(element("rc-texture-strength").value) / 100,
          color1: element("rc-color1").value,
          color2: element("rc-color2").value
        },
        overlay: Number(element("rc-overlay").value) / 100,
        cornerRadius: Number(element("rc-corner-radius").value),
        font: element("rc-font").value,
        latinFont: element("rc-latin-font").value,
        webFontSource: webFontSource.value,
        webFontFamily: element("rc-webfont-family").value,
        indent: element("rc-indent").checked,
        wordBreak: element("rc-word-break").value,
        textColor: element("rc-text-color").value,
        fontSize: Number(element("rc-font-size").value),
        lineHeight: Number(element("rc-line-height").value),
        align: ALIGN_KEYS.find((key) => element("rc-align-" + key).checked) ?? "left",
        padding: Number(element("rc-padding").value)
      });
      this.updateBackgroundControls();
      this.updateFontControls();
      this.updateControlValues();
    }
    updateControlValues() {
      const colors = [
        ["rc-color1", "rc-color1-picker", this.style.background.color1],
        ["rc-color2", "rc-color2-picker", this.style.background.color2],
        ["rc-text-color", "rc-text-color-picker", this.style.textColor]
      ];
      for (const [textId, pickerId, value] of colors) {
        const normalized = value.toUpperCase();
        element(textId).value = normalized;
        element(pickerId).value = normalized;
      }
      const values = [
        ["rc-texture-strength", "rc-texture-strength-input", String(Math.round(this.style.background.textureStrength * 100))],
        ["rc-overlay", "rc-overlay-input", String(Math.round(this.style.overlay * 100))],
        ["rc-corner-radius", "rc-corner-radius-input", String(this.style.cornerRadius)],
        ["rc-font-size", "rc-font-size-input", String(this.style.fontSize)],
        ["rc-line-height", "rc-line-height-input", this.style.lineHeight.toFixed(2)],
        ["rc-padding", "rc-padding-input", String(this.style.padding)]
      ];
      for (const [rangeId, numberId, value] of values) {
        const range = element(rangeId);
        range.value = value;
        updateRangeProgress(range);
        element(numberId).value = value;
      }
    }
    styleChanged() {
      this.updatePresetSelection();
      this.refreshSwatches();
      this.scheduleRender();
      this.schedulePersist();
    }
    getRenderInput() {
      const text = element("rc-text").value;
      return {
        text: text.trim() || "여기에 담고 싶은 문장을 입력해 주세요.",
        metadata: this.metadata,
        style: this.style,
        noteStyle: this.noteStyle,
        bilingual: this.bilingual,
        speakers: this.speakers,
        photo: this.usePhoto ? this.photo : null
      };
    }
    addSpeakers(names) {
      const { list } = this.speakers;
      let added = 0;
      for (const name of names) {
        if (list.length >= MAX_SPEAKERS) {
          this.toast(`인물은 ${MAX_SPEAKERS}명까지 추가할 수 있습니다.`, "error");
          break;
        }
        const free = HIGHLIGHT_COLORS.find(([, value]) => !list.some((item) => item.color === value));
        list.push({ name, color: (free ?? HIGHLIGHT_COLORS[list.length % HIGHLIGHT_COLORS.length])[1] });
        added += 1;
      }
      this.openPalette = -1;
      this.renderSpeakers();
      if (names.some(Boolean)) this.scheduleRender();
      return added;
    }
    /** Names written as name: “speech” that nobody has added yet. "그가 말했다: “…”" is narration, not a name. */
    unlistedSpeakers() {
      const pattern = /^\s*(?:>{1,2}\s*)?(?:\*\*)?([^\s:：“"「『*[\]|/=][^:：“"「『*[\]|=\n]{0,19}?)(?:\*\*)?\s*[:：](?:\*\*)?\s*(?:==)?[“"「『]/gmu;
      const known = new Set(this.speakers.list.map((item) => item.name));
      return Array.from(new Set(Array.from(element("rc-text").value.matchAll(pattern), (match) => normalizeSpeakerName(match[1])))).filter((name) => name && !known.has(name) && !/\s\S*다$/u.test(name));
    }
    /** Writing a name does nothing until the person is added, so offer that right where it was typed. */
    updateCastHint() {
      const names = this.speakers.highlight ? this.unlistedSpeakers() : [];
      element("rc-cast-hint").hidden = !names.length;
      if (names.length) element("rc-cast-add").lastElementChild.textContent = `${names.slice(0, 3).join(", ")}${names.length > 3 ? ` 외 ${names.length - 3}명` : ""} 대사에 형광펜 칠하기`;
    }
    toggleMarker() {
      const area = element("rc-text");
      const panel = element("rc-marker");
      const { selectionStart: start, selectionEnd: end, value } = area;
      const from = value.lastIndexOf("\n", start - 1) + 1;
      const marked = highlightSpans(value.slice(from).split("\n")[0]).some((span) => start < from + span.end && end > from + span.start);
      // With text selected the button paints at once. The colours below then change what it painted.
      const paint = start !== end && !marked;
      panel.hidden = !paint && !panel.hidden;
      element("rc-marker-toggle").setAttribute("aria-expanded", String(!panel.hidden));
      this.renderMarker();
      if (paint) this.applyHighlight(this.markColor);
    }
    renderMarker() {
      const panel = element("rc-marker");
      if (panel.hidden) return;
      const photo = this.usePhoto ? this.photo : null;
      const hint = document.createElement("p");
      hint.textContent = "칠할 글자를 선택하고 색을 누르세요.";
      const colors = document.createElement("div");
      colors.className = "rc-marker__colors";
      const add = (parent, className, label, run) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = className;
        button.append(label);
        // Keep the selection in the text field, so several colours can be tried in a row.
        button.addEventListener("mousedown", (event) => event.preventDefault());
        button.addEventListener("click", run);
        parent.append(button);
        return button;
      };
      for (const [label, value] of HIGHLIGHT_COLORS) {
        const button = add(colors, "rc-swatch", label, () => {
          this.markColor = value;
          for (const other of colors.children) other.setAttribute("aria-pressed", String(other === button));
          this.applyHighlight(value);
        });
        const page = document.createElement("span");
        page.style.background = photo?.placement === "cover" ? "#8b8f96" : this.style.background.color1;
        page.style.color = this.style.textColor;
        const sample = document.createElement("mark");
        sample.style.background = highlightFill(value, this.style, photo);
        sample.textContent = "가";
        page.append(sample);
        button.prepend(page);
        button.setAttribute("aria-pressed", String(value === this.markColor));
      }
      const actions = document.createElement("div");
      actions.className = "rc-marker__actions";
      add(actions, "rc-button", "따옴표 대사 모두 칠하기", () => this.highlightSpeech());
      add(actions, "rc-button", "형광펜 지우기", () => this.applyHighlight(null));
      panel.replaceChildren(hint, colors, actions);
    }
    /** Paints the selection, or the quoted speech under the caret. `null` removes the paint. */
    applyHighlight(value) {
      const area = element("rc-text");
      const { value: text, selectionStart: start, selectionEnd: end } = area;
      const from = text.lastIndexOf("\n", start - 1) + 1;
      const next = text.indexOf("\n", Math.max(end - (end > start && text[end - 1] === "\n" ? 1 : 0), from));
      const to = next < 0 ? text.length : next;
      const names = this.speakers.list.map((item) => item.name);
      let offset = from;
      let output = "";
      let first = -1;
      let last = -1;
      for (const line of text.slice(from, to).split("\n")) {
        if (offset > from) output += "\n";
        let a = clamp(start - offset, 0, line.length);
        let b = clamp(end - offset, 0, line.length);
        offset += line.length + 1;
        const spans = highlightSpans(line);
        if (start === end) {
          const inside = spans.find((span) => a >= span.start && a <= span.end) ?? Array.from(line.matchAll(SPEECH), (match) => ({ start: match.index, end: match.index + match[0].length })).find((speech) => a >= speech.start && a <= speech.end);
          if (inside) [a, b] = [inside.start, inside.end];
        }
        // The quote bar, a person's name, comments and dividers are not lettering to paint.
        const lead = findSpeaker(line, names)?.length ?? line.match(/^\s*(?:>{1,2}\s*)?/u)[0].length;
        if (a < b) a = Math.max(a, lead);
        // Half a note or half of an older highlight cannot be painted on its own.
        for (let grown = true; grown && a < b;) {
          grown = false;
          for (const span of [...spans, ...noteSpans(line)]) {
            if (a >= span.end || b <= span.start || a <= span.start && b >= span.end) continue;
            [a, b, grown] = [Math.min(a, span.start), Math.max(b, span.end), true];
          }
        }
        while (a < b && /\s/u.test(line[a])) a += 1;
        while (b > a && /\s/u.test(line[b - 1])) b -= 1;
        if (a >= b || COMMENT_LINE.test(line) || /^\s*(?:---|\+\+\+)\s*$/u.test(line)) {
          output += line;
          continue;
        }
        const plain = stripHighlights(line.slice(a, b));
        const painted = value ? writeHighlight(plain, value) : plain;
        const at = from + output.length + a + (value ? 2 : 0);
        if (first < 0) first = at;
        last = at + plain.length;
        output += line.slice(0, a) + painted + line.slice(b);
      }
      if (first < 0) return this.toast(value ? "칠할 글자를 본문에서 먼저 선택해 주세요." : "지울 형광펜을 본문에서 먼저 선택해 주세요.");
      if (output !== text.slice(from, to)) this.typeIntoText(from, to, output, last);
      else area.focus();
      area.setSelectionRange(first, last);
    }
    highlightSpeech() {
      const area = element("rc-text");
      const names = this.speakers.highlight ? this.speakers.list.map((item) => item.name) : [];
      let count = 0;
      const text = area.value.split("\n").map((line) => {
        // Lines with a person's name already carry that person's colour.
        if (COMMENT_LINE.test(line) || findSpeaker(line, names)) return line;
        const painted = highlightSpans(line);
        const notes = noteSpans(line);
        return line.replace(SPEECH, (speech, at) => {
          const end = at + speech.length;
          if (painted.some((span) => at < span.end && end > span.start)) return speech;
          // Speech may hold a whole note, but quotes inside a note are not speech.
          if (notes.some((span) => at < span.end && end > span.start && (at > span.start || end < span.end))) return speech;
          count += 1;
          return writeHighlight(speech, this.markColor);
        });
      }).join("\n");
      if (!count) return this.toast("새로 칠할 따옴표 대사가 없습니다.");
      this.typeIntoText(0, area.value.length, text, text.length);
      this.toast(`대사 ${count}개를 칠했습니다.`);
    }
    /** Picks up names already written as name: “speech”. */
    findSpeakers() {
      const found = this.unlistedSpeakers();
      if (!found.length) return this.toast("본문에서 새로 찾은 이름이 없습니다. 카일: “대사”처럼 적힌 줄을 찾습니다.");
      this.speakers.list = this.speakers.list.filter((item) => item.name);
      const added = this.addSpeakers(found);
      if (added === found.length) this.toast(`${found.join(", ")} 추가했습니다.`);
    }
    renameSpeaker(index, input) {
      const item = this.speakers.list[index];
      const name = normalizeSpeakerName(input.value);
      const before = item.name;
      if (name && this.speakers.list.some((other, at) => at !== index && other.name === name)) {
        input.value = before;
        return this.toast("같은 이름의 인물이 이미 있습니다.", "error");
      }
      input.value = name;
      if (name === before) return;
      item.name = name;
      // Lines already given to this person follow the new name.
      if (before && name) {
        const area = element("rc-text");
        area.value = area.value.split("\n").map((line) => {
          const speaker = findSpeaker(line, [before]);
          return speaker ? `${speaker.lead}${name}: ${line.slice(speaker.length)}` : line;
        }).join("\n");
      }
      this.renderSpeakers();
      this.scheduleRender();
    }
    /** Gives the lines under the caret or selection to a person, or to nobody. */
    assignSpeaker(name) {
      const area = element("rc-text");
      const { value, selectionStart, selectionEnd } = area;
      const from = value.lastIndexOf("\n", selectionStart - 1) + 1;
      const next = value.indexOf("\n", Math.max(selectionEnd - (selectionEnd > selectionStart && value[selectionEnd - 1] === "\n" ? 1 : 0), from));
      const to = next < 0 ? value.length : next;
      const names = this.speakers.list.map((item) => item.name);
      let changed = 0;
      const text = value.slice(from, to).split("\n").map((line) => {
        if (!line.trim() || COMMENT_LINE.test(line) || /^\s*(?:---|\+\+\+)\s*$/u.test(line)) return line;
        changed += 1;
        const speaker = findSpeaker(line, names);
        const lead = speaker?.lead ?? line.match(/^\s*(?:>{1,2}\s*)?/u)[0];
        const rest = line.slice(speaker ? speaker.length : lead.length);
        return `${lead}${name ? `${name}: ` : ""}${rest}`;
      }).join("\n");
      if (!changed) return this.toast("대사가 있는 줄을 본문에서 먼저 눌러 주세요.");
      if (text !== value.slice(from, to)) this.typeIntoText(from, to, text, from + text.length);
      else area.focus();
    }
    renderSpeakers() {
      const { list, highlight, legend } = this.speakers;
      element("rc-speaker-highlight").checked = highlight;
      element("rc-speaker-legend").checked = legend;
      element("rc-speaker-legend").disabled = !highlight;
      const container = element("rc-speaker-list");
      container.replaceChildren();
      list.forEach((item, index) => {
        const row = document.createElement("div");
        row.className = "rc-speaker";
        const label = item.name || `${index + 1}번째 인물`;
        const swatch = document.createElement("button");
        swatch.type = "button";
        swatch.className = "rc-speaker__color";
        swatch.setAttribute("aria-label", `${label} 색 고르기`);
        swatch.setAttribute("aria-expanded", String(this.openPalette === index));
        const chip = document.createElement("i");
        chip.style.background = item.color;
        swatch.append(chip, HIGHLIGHT_COLORS.find(([, value]) => value === item.color)?.[0] ?? "직접");
        swatch.insertAdjacentHTML("beforeend", ICONS.chevronDown);
        swatch.addEventListener("click", () => {
          this.openPalette = this.openPalette === index ? -1 : index;
          this.renderSpeakers();
          container.children[index]?.querySelector(".rc-speaker__color")?.focus();
        });
        const name = document.createElement("input");
        name.type = "text";
        name.className = "rc-field";
        name.maxLength = 30;
        name.placeholder = "이름 (예: 카일)";
        name.value = item.name;
        name.setAttribute("aria-label", `${index + 1}번째 인물 이름`);
        name.addEventListener("change", () => this.renameSpeaker(index, name));
        name.addEventListener("keydown", (event) => {
          if (event.key === "Enter" && !event.isComposing) name.blur();
        });
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "rc-button rc-button--quiet rc-icon-button";
        remove.innerHTML = ICONS.x;
        remove.setAttribute("aria-label", `${label} 삭제`);
        remove.addEventListener("click", () => {
          list.splice(index, 1);
          this.openPalette = -1;
          this.renderSpeakers();
          this.scheduleRender();
        });
        row.append(swatch, name, remove);
        if (this.openPalette === index) row.append(this.createPalette(item, index));
        container.appendChild(row);
      });
      this.renderCast();
    }
    renderCast() {
      const cast = element("rc-cast");
      const people = this.speakers.list.filter((item) => item.name);
      cast.replaceChildren();
      cast.hidden = !people.length;
      if (!people.length) return;
      cast.append("이 줄의 대사:");
      for (const item of [...people, null]) {
        const button = document.createElement("button");
        button.type = "button";
        const text = document.createElement("span");
        text.textContent = item?.name ?? "지정 해제";
        if (item) {
          const chip = document.createElement("i");
          chip.style.background = item.color;
          button.append(chip);
        }
        button.append(text);
        button.addEventListener("mousedown", (event) => event.preventDefault());
        button.addEventListener("click", () => this.assignSpeaker(item?.name ?? null));
        cast.append(button);
      }
    }
    /** Every sample is painted on the current page colours, exactly as the image will show it. */
    createPalette(item, index) {
      const palette = document.createElement("div");
      palette.className = "rc-palette";
      palette.setAttribute("role", "group");
      palette.setAttribute("aria-label", "추천 형광펜 색");
      const photo = this.usePhoto ? this.photo : null;
      const pick = (value, close) => {
        item.color = value.toUpperCase();
        if (close) this.openPalette = -1;
        this.renderSpeakers();
        this.scheduleRender();
        if (close) element("rc-speaker-list").children[index]?.querySelector(".rc-speaker__color")?.focus();
      };
      for (const [label, value] of HIGHLIGHT_COLORS) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "rc-swatch";
        const user = this.speakers.list.find((other) => other !== item && other.color === value && other.name);
        button.setAttribute("aria-pressed", String(item.color === value));
        button.title = user ? `${label} (${user.name} 사용 중)` : label;
        const page = document.createElement("span");
        page.style.background = photo?.placement === "cover" ? "#8b8f96" : this.style.background.color1;
        page.style.color = this.style.textColor;
        const sample = document.createElement("mark");
        sample.style.background = highlightFill(value, this.style, photo);
        sample.textContent = "“대사”";
        page.append(sample);
        const name = document.createElement("b");
        name.style.fontWeight = "inherit";
        name.textContent = user ? `${label} · ${user.name}` : label;
        button.append(page, name);
        button.addEventListener("click", () => pick(value, true));
        palette.append(button);
      }
      const custom = document.createElement("label");
      custom.className = "rc-palette__custom";
      const input = document.createElement("input");
      input.type = "color";
      input.value = item.color;
      // Keep the native picker open while its colour is dragged; rebuild the row once it settles.
      input.addEventListener("input", () => {
        item.color = input.value.toUpperCase();
        this.scheduleRender();
      });
      input.addEventListener("change", () => pick(input.value, false));
      custom.append("다른 색 직접 고르기", input);
      palette.append(custom);
      return palette;
    }
    renderColorPairs() {
      const container = element("rc-color-pairs");
      const title = document.createElement("p");
      title.textContent = "추천 색: 누르면 배경색과 글자색이 함께 바뀝니다.";
      container.replaceChildren(title);
      for (const [label, color1, color2, textColor] of COLOR_PAIRS) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "rc-swatch";
        button.dataset.pair = `${color1}${textColor}`;
        const page = document.createElement("span");
        page.style.color = textColor;
        page.textContent = "가나";
        button.append(page, label);
        button.addEventListener("click", () => {
          this.style = normalizeStyle({ ...this.style, textColor, background: { ...this.style.background, color1, color2 } });
          this.syncAllControls();
          this.styleChanged();
        });
        container.append(button);
      }
      this.refreshSwatches();
    }
    refreshSwatches() {
      const { background, textColor } = this.style;
      const gradient = background.kind === "gradient";
      Array.from(document.querySelectorAll("#rc-color-pairs .rc-swatch")).forEach((button, index) => {
        const [, color1, color2, ink] = COLOR_PAIRS[index];
        button.firstChild.style.background = gradient ? `linear-gradient(135deg, ${color1}, ${color2})` : color1;
        button.setAttribute("aria-pressed", String(background.color1 === color1 && textColor === ink && (!gradient || background.color2 === color2)));
      });
      if (this.openPalette >= 0) this.renderSpeakers();
      this.renderMarker();
    }
    growText() {
      const area = element("rc-text");
      // A hidden field measures as empty. It is measured again when its tab or section opens.
      if (!area.offsetParent) return;
      const pane = element("rc-editor-pane");
      const paneTop = pane.scrollTop;
      const top = window.scrollY;
      area.style.height = "auto";
      area.style.height = `${area.scrollHeight + 2}px`;
      if (window.scrollY !== top) window.scrollTo({ top });
      if (pane.scrollTop !== paneTop) pane.scrollTop = paneTop;
    }
    applyFormat(kind) {
      const area = element("rc-text");
      const { value } = area;
      let { selectionStart: start, selectionEnd: end } = area;
      const marker = { bold: "**", italic: "*", strike: "~~" }[kind];
      if (marker) {
        if (start === end) {
          while (start > 0 && /[^\s\p{P}\p{S}]/u.test(value[start - 1])) start -= 1;
          while (end < value.length && /[^\s\p{P}\p{S}]/u.test(value[end])) end += 1;
        }
        while (start < end && /\s/u.test(value[start])) start += 1;
        while (end > start && /\s/u.test(value[end - 1])) end -= 1;
        if (start === end || value.slice(start, end).includes("\n")) return this.toast("꾸밀 글자를 한 줄 안에서 선택해 주세요.");
        const size = marker.length;
        const inner = value.slice(start, end);
        if (value.slice(start - size, start) === marker && value.slice(end, end + size) === marker) this.typeIntoText(start - size, end + size, inner, end - size);
        else this.typeIntoText(start, end, marker + inner + marker, end + size * 2);
        return;
      }
      const from = value.lastIndexOf("\n", start - 1) + 1;
      const next = value.indexOf("\n", end);
      const to = next < 0 ? value.length : next;
      if (kind === "quote" || kind === "small") {
        const prefix = kind === "quote" ? "> " : ">> ";
        const lines = value.slice(from, to).split("\n");
        const on = lines.every((line) => line.startsWith(prefix));
        const text = lines.map((line) => on ? line.slice(prefix.length) : prefix + line.replace(/^>{1,2}\s?/u, "")).join("\n");
        this.typeIntoText(from, to, text, from + text.length);
        return;
      }
      const text = `${value.slice(from, to).trim() ? "\n\n" : ""}${kind === "line" ? "---" : "+++"}\n`;
      this.typeIntoText(to, to, text, to + text.length);
    }
    /** Types into the text field as the user would, so the browser's own undo still works. */
    typeIntoText(start, end, text, caret) {
      const area = element("rc-text");
      area.focus();
      area.setSelectionRange(start, end);
      if (!document.execCommand?.("insertText", false, text)) {
        area.setRangeText(text, start, end, "end");
        area.dispatchEvent(new Event("input", { bubbles: true }));
      }
      area.setSelectionRange(caret, caret);
    }
    insertNote() {
      const area = element("rc-text");
      const { value } = area;
      let { selectionStart: start, selectionEnd: end } = area;
      if (start === end) {
        // No selection: take the word that the caret touches.
        const caret = start;
        while (start > 0 && /\S/u.test(value[start - 1])) start -= 1;
        while (end < value.length && /\S/u.test(value[end])) end += 1;
        const from = value.lastIndexOf("\n", caret - 1) + 1;
        const paint = highlightSpans(value.slice(from).split("\n")[0]).find((span) => caret >= from + span.start && caret <= from + span.end);
        if (paint) [start, end] = [Math.max(start, from + paint.start + 2), Math.min(end, from + paint.start + 2 + paint.text.length)];
        while (end > start && /[\p{P}\p{S}]/u.test(value[end - 1])) end -= 1;
        while (start < end && /[\p{P}\p{S}]/u.test(value[start])) start += 1;
      } else {
        while (start < end && /\s/u.test(value[start])) start += 1;
        while (end > start && /\s/u.test(value[end - 1])) end -= 1;
      }
      if (start === end) return this.toast("주석을 달 단어를 본문에서 먼저 선택해 주세요.");
      const word = value.slice(start, end);
      if (word.includes("\n")) return this.toast("주석은 한 줄 안에서만 달 수 있습니다.", "error");
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const inNote = Array.from(value.slice(lineStart).split("\n")[0].matchAll(new RegExp(NOTE_SOURCE, "gu"))).some((match) => start < lineStart + match.index + match[0].length && end > lineStart + match.index);
      if (inNote || /[[\]|]/u.test(word)) return this.toast("이미 주석이 달린 부분입니다. 본문에서 바로 고쳐 주세요.");
      this.typeIntoText(start, end, `[[${word}|]]`, start + word.length + 3);
    }
    insertComment() {
      const area = element("rc-text");
      const { value, selectionEnd } = area;
      const lineStart = value.lastIndexOf("\n", selectionEnd - 1) + 1;
      const next = value.indexOf("\n", selectionEnd);
      const lineEnd = next < 0 ? value.length : next;
      const text = value.slice(lineStart, lineEnd).trim() ? "\n// " : "// ";
      const start = text === "// " ? lineStart : lineEnd;
      this.typeIntoText(start, lineEnd, text, start + text.length);
    }
    scheduleRender() {
      if (this.root.hidden) return;
      this.growText();
      this.updateCastHint();
      element("rc-save").disabled = true;
      if (this.draftReady && !this.suspendDraft) this.scheduleDraftSave();
      if (this.renderFrame !== null) cancelAnimationFrame(this.renderFrame);
      const request = ++this.renderRequest;
      this.renderFrame = requestAnimationFrame(() => {
        this.renderFrame = null;
        void this.renderPreview(request);
      });
    }
    async renderPreview(request) {
      const message = element("rc-preview-message");
      try {
        const isCurrent = () => request === this.renderRequest;
        const input = this.getRenderInput();
        if (input.photo) await this.preparePhoto(input.photo, isCurrent);
        if (!isCurrent()) return;
        // Text on the long-lived visible canvas can keep a stale space width after web fonts load,
        // which moves line breaks between reloads. A fresh canvas always measures the loaded fonts.
        const buffer = document.createElement("canvas");
        const layout = await renderQuoteToCanvas(buffer, input, isCurrent);
        if (!layout || !isCurrent()) return;
        const context = this.canvas.getContext("2d");
        if (!context) throw new Error("Canvas 2D를 사용할 수 없습니다.");
        this.canvas.width = buffer.width;
        this.canvas.height = buffer.height;
        context.drawImage(buffer, 0, 0);
        // Release the copy right away; a tall capture is tens of megabytes on a phone.
        buffer.width = buffer.height = 1;
        this.renderedRequest = request;
        this.renderError = null;
        if (this.sampleFonts !== document.fonts.size) {
          this.sampleFonts = document.fonts.size;
          for (const button of document.querySelectorAll(".rc-preset[data-preset-id]")) {
            const item = [...BUILTIN_PRESETS, ...this.userPresets].find((candidate) => candidate.id === button.dataset.presetId);
            if (item) renderStyleThumbnail(button.querySelector("canvas"), item.style, true);
          }
        }
        element("rc-size").textContent = `${layout.width.toLocaleString()} × ${layout.height.toLocaleString()}px`;
        message.textContent = "PNG";
        message.classList.remove("rc-preview-error");
      } catch (error) {
        if (request !== this.renderRequest) return;
        this.renderError = error instanceof Error ? error.message : "미리보기를 만들 수 없습니다.";
        message.textContent = this.renderError;
        message.classList.add("rc-preview-error");
      }
      this.updateClippedHint();
      this.updateExportButtons();
    }
    /** Marks the fade that tells a reader the mobile strip is showing only the top of a tall image. */
    updateClippedHint() {
      const card = element("rc-preview-card");
      card.dataset.clipped = String(card.scrollHeight - card.clientHeight > 2);
    }
    updateExportButtons() {
      const disabled = this.exporting || this.renderedRequest !== this.renderRequest || !element("rc-text").value.trim() || Boolean(this.renderError);
      element("rc-save").disabled = disabled;
    }
    openMobilePreview() {
      this.root.classList.add("rc-mobile-preview-open");
      this.updateClippedHint();
      element("rc-preview-close").focus();
    }
    closeMobilePreview() {
      this.root.classList.remove("rc-mobile-preview-open");
      this.updateClippedHint();
    }
    /**
     * The mobile preview is sticky, so it costs screen height on every scroll. Collapsing it to its
     * caption row gives that height back while typing without losing the size readout.
     */
    togglePreviewCollapse() {
      const collapsed = this.root.classList.toggle("rc-preview-collapsed");
      const button = element("rc-preview-collapse");
      button.setAttribute("aria-expanded", String(!collapsed));
      button.setAttribute("aria-label", collapsed ? "미리보기 펼치기" : "미리보기 접기");
      this.updateClippedHint();
    }
    showTab(tab) {
      for (const name of TAB_NAMES) {
        element(`rc-tab-btn-${name}`).setAttribute("aria-selected", String(name === tab));
        element(`rc-tab-${name}`).hidden = name !== tab;
      }
      this.growText();
      if (window.matchMedia(MOBILE_LAYOUT_QUERY).matches) window.scrollTo({ top: 0 });
      else element("rc-editor-pane").scrollTop = 0;
    }
    /**
     * Asks inside the page, so the dialog follows the current theme and focus order.
     */
    askConfirm(title, description, acceptLabel, { notice = false, returnFocusId = null, alternative = null, danger = true } = {}) {
      this.settleConfirm(false, false);
      this.confirmReturnFocusId = returnFocusId;
      const dialog = element("rc-confirm-dialog");
      const heading = element("rc-confirm-title");
      dialog.classList.toggle("rc-confirm-dialog--notice", notice);
      dialog.setAttribute("aria-labelledby", notice ? "rc-confirm-description" : "rc-confirm-title");
      if (notice) dialog.removeAttribute("aria-describedby");
      else dialog.setAttribute("aria-describedby", "rc-confirm-description");
      heading.textContent = notice ? "" : title;
      heading.hidden = notice;
      element("rc-confirm-notice-icon").hidden = !notice;
      element("rc-confirm-description").textContent = description;
      const accept = element("rc-confirm-accept");
      const cancel = element("rc-confirm-cancel");
      accept.textContent = acceptLabel;
      accept.classList.toggle("rc-button--danger", !notice && danger);
      accept.classList.toggle("rc-button--primary", notice || !danger);
      const other = element("rc-confirm-alternative");
      other.hidden = !alternative;
      other.textContent = alternative ?? "";
      cancel.hidden = notice;
      element("rc-confirm-modal").hidden = false;
      (notice ? accept : cancel).focus();
      return new Promise((resolve) => {
        this.confirmResolve = resolve;
      });
    }
    settleConfirm(accepted, restoreFocus = true) {
      const modal = element("rc-confirm-modal");
      const resolve = this.confirmResolve;
      const returnFocusId = this.confirmReturnFocusId;
      this.confirmResolve = null;
      this.confirmReturnFocusId = null;
      if (!modal.hidden) {
        modal.hidden = true;
        const returnTarget = returnFocusId
          ? element(returnFocusId)
          : !element("rc-project-modal").hidden
            ? element("rc-project-modal-close")
            : !element("rc-model-preset-modal").hidden
            ? element("rc-model-preset-close")
            : element("rc-preset-modal").hidden
              ? element("rc-reset")
              : element("rc-preset-modal-close");
        if (restoreFocus && !this.root.hidden) returnTarget.focus();
      }
      resolve?.(accepted);
    }
    async confirmReset() {
      const accepted = await this.askConfirm(
        "편집 내용 초기화",
        "본문, 등장인물, 하단 정보, 치환 규칙, 배경 사진과 현재 스타일을 초기화할까요? 저장함의 작업물과 저장한 스타일·하단 정보 프리셋은 유지됩니다.",
        "초기화"
      );
      if (accepted) await this.resetEditor();
    }
    async resetEditor() {
      element("rc-text").value = "";
      this.metadata = cloneMetadata();
      for (const [, inputId, visibleId] of METADATA_BINDINGS) {
        element(inputId).value = "";
        element(visibleId).checked = true;
      }
      this.updateMetadataControls();
      this.rules = [newRule()];
      this.lastRuleCounts = [];
      this.setReplacementFeedback("");
      this.photoRequest++;
      this.releasePhotoImage();
      this.photo = null;
      this.usePhoto = false;
      element("rc-photo-input").value = "";
      this.style = cloneStyle(DEFAULT_STYLE);
      this.noteStyle = "footnote";
      this.bilingual = "under";
      this.speakers = normalizeSpeakers();
      this.openPalette = -1;
      this.renderSpeakers();
      this.activePresetId = null;
      this.currentProjectId = null;
      this.currentProjectName = "";
      element("rc-preset-name").value = "";
      this.renderError = null;
      this.closeMobilePreview();
      if (this.root.classList.contains("rc-preview-collapsed")) this.togglePreviewCollapse();
      this.showTab("content");
      this.hidePhotoSaveModal();
      this.syncAllControls();
      this.renderReplacementRules();
      this.renderPresetGrid();
      this.scheduleRender();
      await this.persistNow();
    }
    renderReplacementRules(counts = this.lastRuleCounts) {
      const container = element("rc-replacements");
      container.replaceChildren();
      this.rules.forEach((rule, index) => {
        const row = document.createElement("div");
        row.className = "rc-replacement";
        row.dataset.ruleId = rule.id;
        const find = document.createElement("input");
        find.className = "rc-field rc-replacement__find";
        find.placeholder = "찾을 말";
        find.value = rule.find;
        find.dataset.role = "find";
        find.setAttribute("aria-label", `${index + 1}번째 찾을 말`);
        const arrow = document.createElement("span");
        arrow.className = "rc-replacement__arrow";
        arrow.textContent = "→";
        const replace = document.createElement("input");
        replace.className = "rc-field rc-replacement__replace";
        replace.placeholder = "바꿀 말";
        replace.value = rule.replace;
        replace.dataset.role = "replace";
        replace.setAttribute("aria-label", `${index + 1}번째 바꿀 말`);
        const caseLabel = document.createElement("label");
        caseLabel.className = "rc-replacement__case";
        const caseInput = document.createElement("input");
        caseInput.type = "checkbox";
        caseInput.className = "rc-checkbox";
        caseInput.checked = rule.caseSensitive;
        caseInput.dataset.role = "case";
        caseLabel.append(caseInput, document.createTextNode("대소문자 구분"));
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "rc-button rc-button--quiet rc-icon-button rc-replacement__remove";
        remove.innerHTML = ICONS.x;
        remove.setAttribute("aria-label", `${index + 1}번째 치환 규칙 삭제`);
        remove.addEventListener("click", () => {
          this.captureRuleInputs();
          this.rules = this.rules.filter((item) => item.id !== rule.id);
          if (!this.rules.length) this.rules.push(newRule());
          this.lastRuleCounts = [];
          this.renderReplacementRules([]);
          this.scheduleDraftSave();
        });
        const count = document.createElement("span");
        count.className = "rc-count";
        count.textContent = this.rules.length > 1 && counts[index] ? `${counts[index]}회` : "";
        const changed = () => {
          this.captureRuleInputs();
          this.scheduleDraftSave();
        };
        find.addEventListener("input", changed);
        replace.addEventListener("input", changed);
        caseInput.addEventListener("change", changed);
        row.append(find, arrow, replace, caseLabel, remove, count);
        container.appendChild(row);
      });
    }
    captureRuleInputs() {
      const rows = Array.from(document.querySelectorAll(".rc-replacement"));
      this.rules = rows.map((row) => ({
        id: row.dataset.ruleId ?? newRule().id,
        find: row.querySelector('[data-role="find"]')?.value ?? "",
        replace: row.querySelector('[data-role="replace"]')?.value ?? "",
        caseSensitive: row.querySelector('[data-role="case"]')?.checked ?? false
      }));
    }
    setReplacementFeedback(message, previousText = null) {
      this.previousText = previousText;
      element("rc-undo-rules").hidden = previousText === null;
      element("rc-replacement-result").textContent = message;
    }
    normalizeQuotes() {
      const textArea = element("rc-text");
      const result = normalizeQuotationMarks(textArea.value);
      if (!result.count) return this.toast("통일할 곡선 따옴표가 없습니다.");
      this.captureRuleInputs();
      this.setReplacementFeedback(`따옴표 ${result.count.toLocaleString()}개를 통일했습니다.`, textArea.value);
      textArea.value = result.text;
      this.lastRuleCounts = [];
      this.renderReplacementRules();
      this.scheduleRender();
    }
    applyRules() {
      this.captureRuleInputs();
      if (this.rules.some((rule) => !rule.find)) {
        this.toast("찾을 말이 비어 있는 규칙을 채우거나 삭제해 주세요.", "error");
        return;
      }
      const textArea = element("rc-text");
      const result = applyReplacementRules(textArea.value, this.rules);
      if (result.text === textArea.value) return this.toast("치환으로 변경된 내용이 없습니다.");
      this.setReplacementFeedback(`총 ${result.count.toLocaleString()}회 치환했습니다.`, textArea.value);
      textArea.value = result.text;
      this.lastRuleCounts = result.perRule;
      this.renderReplacementRules();
      this.scheduleRender();
    }
    undoRules() {
      if (this.previousText === null) return;
      this.captureRuleInputs();
      element("rc-text").value = this.previousText;
      this.setReplacementFeedback("마지막 작업을 취소했습니다.");
      this.lastRuleCounts = [];
      this.renderReplacementRules();
      this.scheduleRender();
    }
    renderPresetGrid() {
      const grid = element("rc-preset-grid");
      grid.replaceChildren();
      const settings2 = document.createElement("button");
      settings2.type = "button";
      settings2.className = "rc-preset rc-preset--settings";
      settings2.setAttribute("aria-label", "프리셋 관리 열기");
      settings2.title = "프리셋 관리";
      const settingsIcon = document.createElement("span");
      settingsIcon.className = "rc-preset__settings-icon";
      settingsIcon.setAttribute("aria-hidden", "true");
      settingsIcon.innerHTML = ICONS.settings;
      const settingsName = document.createElement("span");
      settingsName.className = "rc-preset__name";
      settingsName.textContent = "관리";
      settings2.append(settingsIcon, settingsName);
      settings2.addEventListener("click", () => this.openPresetModal());
      grid.appendChild(settings2);
      const all = [
        ...this.userPresets.map((item) => ({ ...item, builtin: false })),
        ...BUILTIN_PRESETS
      ];
      for (const item of all) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "rc-preset";
        button.dataset.presetId = item.id;
        button.title = item.name;
        button.setAttribute("aria-label", `${item.name} 프리셋 적용`);
        button.setAttribute("aria-pressed", String(this.activePresetId === item.id && stylesEqual(this.style, item.style)));
        const swatch = document.createElement("canvas");
        swatch.className = "rc-preset__swatch";
        swatch.setAttribute("aria-hidden", "true");
        renderStyleThumbnail(swatch, item.style, true);
        button.style.setProperty("--rc-check-ink", item.style.textColor);
        const name = document.createElement("span");
        name.className = "rc-preset__name";
        name.textContent = item.name;
        button.append(swatch, name);
        button.addEventListener("click", () => this.applyPreset(item.id, Boolean(item.builtin)));
        grid.appendChild(button);
      }
      this.updateManageState();
    }
    applyPreset(id, builtin) {
      const item = builtin ? BUILTIN_PRESETS.find((candidate) => candidate.id === id) : this.userPresets.find((candidate) => candidate.id === id);
      if (!item) return;
      this.style = cloneStyle(item.style);
      this.activePresetId = item.id;
      // Presets change the style beneath the photo, never its placement or visibility.
      this.syncAllControls();
      this.updatePresetSelection();
      this.refreshSwatches();
      this.scheduleRender();
      this.schedulePersist();
    }
    updatePresetSelection() {
      document.querySelectorAll(".rc-preset[data-preset-id]").forEach((button) => {
        const id = button.dataset.presetId;
        const item = BUILTIN_PRESETS.find((candidate) => candidate.id === id) ?? this.userPresets.find((candidate) => candidate.id === id);
        button.setAttribute("aria-pressed", String(Boolean(item && item.id === this.activePresetId && stylesEqual(this.style, item.style))));
      });
      this.updateManageState();
    }
    updateManageState() {
      const empty = this.userPresets.length === 0;
      element("rc-export-presets").disabled = empty;
      element("rc-manage-empty").hidden = !empty;
      element("rc-manage-list").toggleAttribute("hidden", empty);
      element("rc-manage-help").toggleAttribute("hidden", empty);
    }
    renderModelPresetButtons() {
      const container = element("rc-model-preset-buttons");
      container.replaceChildren();
      container.hidden = this.modelPresets.length === 0;
      for (const item of this.modelPresets) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "rc-model-preset-button";
        button.textContent = item.label;
        const values = PRESET_FIELDS.filter(({ key }) => item[key]).map(({ key, name }) => name + " " + item[key]);
        button.title = values.join(" · ");
        button.setAttribute("aria-label", [item.label, ...values].join(", "));
        button.disabled = !this.metadata.enabled;
        button.addEventListener("click", () => {
          for (const [key, inputId] of METADATA_BINDINGS) {
            if (!item[key]) continue;
            this.metadata[key].value = item[key];
            element(inputId).value = item[key];
          }
          this.scheduleRender();
        });
        container.appendChild(button);
      }
    }
    openModelPresetModal() {
      element("rc-model-preset-modal").hidden = false;
      this.showModelPresetList();
    }
    hideModelPresetModal() {
      const modal = element("rc-model-preset-modal");
      if (modal.hidden) return;
      modal.hidden = true;
      element("rc-model-preset-settings").focus();
    }
    setModelPresetView(editing, title) {
      element("rc-model-preset-title").textContent = title;
      element("rc-model-preset-index").hidden = editing;
      element("rc-model-preset-close").hidden = editing;
      element("rc-model-preset-form").hidden = !editing;
      element("rc-model-preset-back").hidden = !editing;
      element("rc-model-preset-save").hidden = !editing;
      element("rc-model-preset-error").hidden = true;
      element("rc-model-preset-dialog").scrollTop = 0;
    }
    showModelPresetList(focusId) {
      this.editingModelPresetId = null;
      this.orderingModelPresets = false;
      this.setModelPresetView(false, "하단 정보 프리셋");
      this.renderModelPresetList(focusId);
      if (!focusId) element("rc-model-preset-close").focus();
    }
    editModelPreset(item = null) {
      this.editingModelPresetId = item?.id ?? null;
      this.setModelPresetView(true, item ? "프리셋 편집" : "프리셋 추가");
      element("rc-model-preset-label").value = item?.label ?? "";
      for (const { key } of PRESET_FIELDS) element("rc-info-input-" + key).value = item?.[key] ?? "";
      element("rc-model-preset-delete").hidden = !item;
      element(item ? "rc-model-preset-back" : "rc-model-preset-label").focus();
    }
    renderModelPresetList(focusId, offset = 0) {
      const list = element("rc-model-preset-list");
      const count = this.modelPresets.length;
      const ordering = this.orderingModelPresets;
      element("rc-model-preset-status").textContent = `${count} / ${MAX_MODEL_PRESETS}개`;
      const add = element("rc-model-preset-add");
      add.disabled = count >= MAX_MODEL_PRESETS;
      add.hidden = ordering;
      const order = element("rc-model-preset-order");
      order.disabled = count < 2;
      order.textContent = ordering ? "완료" : "순서 변경";
      order.setAttribute("aria-pressed", String(ordering));
      list.replaceChildren();
      let focusTarget;
      this.modelPresets.forEach((item, index) => {
        const row = document.createElement("li");
        row.className = "rc-model-manage-item";
        const entry = document.createElement(ordering ? "div" : "button");
        entry.className = "rc-info-row";
        const description = document.createElement("span");
        const label = document.createElement("b");
        label.textContent = item.label;
        const summary = document.createElement("small");
        summary.textContent = PRESET_FIELDS.filter(({ key }) => item[key]).map(({ name }) => name).join(" · ");
        description.append(label, summary);
        entry.appendChild(description);
        row.appendChild(entry);
        if (!ordering) {
          entry.type = "button";
          entry.insertAdjacentHTML("beforeend", ICONS.chevronDown);
          entry.addEventListener("click", () => this.editModelPreset(item));
          if (item.id === focusId) focusTarget = entry;
        } else {
          for (const step of [-1, 1]) {
            const move = document.createElement("button");
            move.type = "button";
            move.className = "rc-button rc-button--quiet rc-icon-button";
            move.innerHTML = step < 0 ? ICONS.arrowUp : ICONS.arrowDown;
            move.setAttribute("aria-label", item.label + (step < 0 ? " 위로 이동" : " 아래로 이동"));
            move.disabled = index + step < 0 || index + step >= count;
            move.addEventListener("click", () => this.moveModelPreset(item.id, step));
            row.appendChild(move);
            if (item.id === focusId && !move.disabled && (!focusTarget || step === offset)) focusTarget = move;
          }
        }
        list.appendChild(row);
      });
      focusTarget?.focus();
    }
    moveModelPreset(id, offset) {
      const index = this.modelPresets.findIndex((item) => item.id === id);
      const target = index + offset;
      if (index < 0 || target < 0 || target >= this.modelPresets.length) return;
      const [moved] = this.modelPresets.splice(index, 1);
      this.modelPresets.splice(target, 0, moved);
      this.renderModelPresetButtons();
      this.renderModelPresetList(id, offset);
      this.persistModelPresets();
    }
    commitModelPreset() {
      if (element("rc-model-preset-form").hidden) return;
      const id = this.editingModelPresetId;
      if (!id && this.modelPresets.length >= MAX_MODEL_PRESETS) return this.toast("프리셋 등록 한도에 도달했습니다.", "error");
      const draft = { label: element("rc-model-preset-label").value };
      for (const { key } of PRESET_FIELDS) draft[key] = element("rc-info-input-" + key).value;
      const validation = validateModelPreset(draft, this.modelPresets, id);
      if (!validation.ok) {
        const error = element("rc-model-preset-error");
        error.textContent = validation.message;
        error.hidden = false;
        error.scrollIntoView({ block: "nearest" });
        return;
      }
      const next = { id: id ?? createModelPresetId(), ...validation.value };
      if (id) this.modelPresets = this.modelPresets.map((item) => item.id === id ? next : item);
      else this.modelPresets.push(next);
      this.renderModelPresetButtons();
      this.showModelPresetList(next.id);
      this.persistModelPresets();
    }
    async deleteModelPreset() {
      const selected = this.modelPresets.find((item) => item.id === this.editingModelPresetId);
      if (!selected) return;
      const accepted = await this.askConfirm(
        "하단 정보 프리셋 삭제",
        `“${selected.label}” 프리셋을 삭제할까요? 되돌릴 수 없습니다.`,
        "삭제",
        { returnFocusId: "rc-model-preset-delete" }
      );
      if (!accepted) return;
      this.modelPresets = this.modelPresets.filter((item) => item.id !== selected.id);
      this.renderModelPresetButtons();
      this.showModelPresetList();
      this.persistModelPresets();
    }
    persistModelPresets() {
      // Serialize writes so rapid reordering cannot restore an earlier snapshot.
      const value = JSON.stringify(this.modelPresets);
      this.modelPresetSave = this.modelPresetSave
        .then(() => webStorage.setItem(MODEL_PRESET_STORAGE_KEY, value))
        .catch(() => this.toast("하단 정보 프리셋을 저장하지 못했습니다.", "error"));
    }
    openPresetModal() {
      this.renderManageList();
      this.showPresetPanel("");
      element("rc-preset-modal").hidden = false;
      element("rc-preset-modal-close").focus();
    }
    hidePresetModal() {
      element("rc-preset-modal").hidden = true;
    }
    showPresetPanel(panel) {
      const validPanel = ["new", "transfer", "manage"].includes(panel) ? panel : "";
      document.querySelectorAll("[data-preset-panel]").forEach((button) => {
        button.setAttribute("aria-selected", String(button.dataset.presetPanel === validPanel));
      });
      for (const name of ["new", "transfer", "manage"]) {
        element(`rc-preset-panel-${name}`).hidden = name !== validPanel;
      }
      if (validPanel === "manage") this.renderManageList();
      if (validPanel === "new") element("rc-preset-name").focus();
    }
    renderManageList(focusPresetId, focusAction) {
      const list = element("rc-manage-list");
      list.replaceChildren();
      this.userPresets.forEach((item, index) => {
        const row = document.createElement("li");
        row.className = "rc-manage-item";
        row.dataset.presetId = item.id;
        const swatch = document.createElement("canvas");
        swatch.className = "rc-manage-item__swatch";
        swatch.setAttribute("aria-hidden", "true");
        renderStyleThumbnail(swatch, item.style);
        const name = document.createElement("input");
        name.type = "text";
        name.className = "rc-field rc-manage-item__name";
        name.maxLength = 40;
        name.value = item.name;
        name.setAttribute("aria-label", `${item.name} 프리셋 이름`);
        name.addEventListener("blur", () => this.commitPresetName(item.id, name));
        name.addEventListener("keydown", (event) => {
          if (event.key === "Enter") name.blur();
          else if (event.key === "Escape") {
            name.value = item.name;
            name.blur();
            event.stopPropagation();
          }
        });
        const actions = document.createElement("div");
        actions.className = "rc-manage-item__actions";
        const action = (role, label, content, disabled, onClick) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = role === "delete" ? "rc-button rc-button--danger rc-manage-item__action" : "rc-button rc-button--quiet rc-icon-button rc-manage-item__action";
          button.dataset.action = role;
          button.innerHTML = content;
          button.setAttribute("aria-label", label);
          button.title = label;
          button.disabled = disabled;
          button.addEventListener("click", onClick);
          actions.appendChild(button);
          return button;
        };
        action("up", `${item.name} 위로 이동`, ICONS.arrowUp, index === 0, () => this.movePreset(item.id, -1));
        action("down", `${item.name} 아래로 이동`, ICONS.arrowDown, index === this.userPresets.length - 1, () => this.movePreset(item.id, 1));
        action("delete", `${item.name} 삭제`, "삭제", false, () => void this.deleteUserPreset(item.id));
        row.append(swatch, name, actions);
        list.appendChild(row);
      });
      this.updateManageState();
      if (!focusPresetId) return;
      const target = list.querySelector(
        `[data-preset-id="${CSS.escape(focusPresetId)}"] [data-action="${focusAction}"]`
      );
      if (target && !target.disabled) target.focus();
      else list.querySelector(`[data-preset-id="${CSS.escape(focusPresetId)}"] .rc-manage-item__name`)?.focus();
    }
    commitPresetName(id, input) {
      const target = this.userPresets.find((item) => item.id === id);
      if (!target || input.value === target.name) return;
      const validation = validatePresetName(input.value, this.userPresets, id);
      if (!validation.ok) {
        input.value = target.name;
        return this.toast(validation.message, "error");
      }
      if (validation.name === target.name) {
        input.value = target.name;
        return;
      }
      target.name = validation.name;
      input.value = validation.name;
      input.setAttribute("aria-label", `${validation.name} 프리셋 이름`);
      this.renderPresetGrid();
      void this.persistNow();
    }
    movePreset(id, offset) {
      const index = this.userPresets.findIndex((item) => item.id === id);
      const target = index + offset;
      if (index < 0 || target < 0 || target >= this.userPresets.length) return;
      const [moved] = this.userPresets.splice(index, 1);
      this.userPresets.splice(target, 0, moved);
      this.renderPresetGrid();
      this.renderManageList(id, offset < 0 ? "up" : "down");
      void this.persistNow();
    }
    async createUserPreset() {
      const input = element("rc-preset-name");
      const validation = validatePresetName(input.value, this.userPresets);
      if (!validation.ok) return this.toast(validation.message, "error");
      const created = { id: createPresetId(), name: validation.name, style: cloneStyle(this.style) };
      this.userPresets.push(created);
      this.activePresetId = created.id;
      input.value = "";
      this.renderPresetGrid();
      this.renderManageList();
      await this.persistNow();
      this.hidePresetModal();
      const createdButton = document.querySelector(`.rc-preset[data-preset-id="${created.id}"]`);
      createdButton?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      createdButton?.classList.add("rc-preset--just-created");
      window.setTimeout(() => createdButton?.classList.remove("rc-preset--just-created"), 400);
    }
    async deleteUserPreset(id) {
      const selected = this.userPresets.find((item) => item.id === id);
      if (!selected) return;
      const accepted = await this.askConfirm(
        "프리셋 삭제",
        `“${selected.name}” 프리셋을 삭제할까요? 되돌릴 수 없습니다.`,
        "삭제"
      );
      if (!accepted) return;
      this.userPresets = this.userPresets.filter((item) => item.id !== selected.id);
      if (this.activePresetId === selected.id) this.activePresetId = null;
      this.renderPresetGrid();
      this.renderManageList();
      await this.persistNow();
    }
    exportPresets() {
      if (!this.userPresets.length) return this.toast("내보낼 사용자 프리셋이 없습니다.", "error");
      const blob = new Blob([serializePresetExport(this.userPresets)], { type: "application/json;charset=utf-8" });
      const date = /* @__PURE__ */ new Date();
      const filename = `log-capture-presets-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}.json`;
      this.downloadBlob(blob, filename);
      this.toast(`${this.userPresets.length}개 프리셋을 내보냈습니다.`);
    }
    async importPresets(file) {
      const input = element("rc-preset-import-input");
      if (!file) return;
      try {
        if (file.size > MAX_PRESET_FILE_BYTES) throw new Error("프리셋 파일은 1MB 이하여야 합니다.");
        const result = parsePresetExport(await file.text(), this.userPresets);
        if (!result.imported) throw new Error("가져올 수 있는 프리셋이 없습니다.");
        this.userPresets = result.presets;
        this.activePresetId = null;
        this.renderPresetGrid();
        this.renderManageList();
        await this.persistNow();
        this.toast(`${result.imported}개 프리셋을 가져왔습니다.${result.skipped ? ` (${result.skipped}개 건너뜀)` : ""}`);
      } catch (error) {
        this.toast(error instanceof Error ? error.message : "프리셋 파일을 읽지 못했습니다.", "error");
      } finally {
        input.value = "";
      }
    }
    schedulePersist() {
      if (this.persistTimer !== null) clearTimeout(this.persistTimer);
      this.persistTimer = window.setTimeout(() => {
        this.persistTimer = null;
        void this.persistNow();
      }, 350);
    }
    async persistNow() {
      if (this.persistTimer !== null) {
        clearTimeout(this.persistTimer);
        this.persistTimer = null;
      }
      try {
        await savePersistedState(this.userPresets, this.style);
      } catch {
        this.toast("스타일 설정을 저장하지 못했습니다.", "error");
      }
    }
    // There is no host app to read the current chat from on the web.
    async fillDetectedMetadata(manual = false) {
      if (manual) this.toast("웹 버전에서는 하단 정보를 직접 입력해 주세요.");
    }
    releasePhotoImage() {
      const photo = this.photo;
      if (!photo?.image) return;
      if (photo.scaled) photo.image.width = photo.image.height = 1;
      else photo.image.removeAttribute?.("src");
      photo.image = null;
      photo.scaled = false;
    }
    async preparePhoto(photo, isCurrent) {
      // A full-cover crop can need more detail than a 720px wide header.
      if (photo.placement === "cover" && photo.scaled) this.releasePhotoImage();
      if (!photo.image) {
        // Share one decode across rapid changes while reopening or switching modes.
        photo.loading ??= this.loadImage(photo.file).finally(() => { photo.loading = null; });
        const image = await photo.loading;
        if (!isCurrent()) return;
        photo.image = image;
      }
      const height = topPhotoHeight(photo, CANVAS_WIDTH);
      const image = photo.image;
      if (!height || height > MAX_CANVAS_HEIGHT || (image.naturalWidth || image.width) <= CANVAS_WIDTH) return;
      // Keep only the display-sized raster and the original compressed file for later crops.
      const scaled = document.createElement("canvas");
      scaled.width = CANVAS_WIDTH;
      scaled.height = height;
      const context = scaled.getContext("2d");
      if (!context) return;
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, CANVAS_WIDTH, height);
      image.removeAttribute?.("src");
      photo.image = scaled;
      photo.scaled = true;
    }
    async importPhoto(file) {
      if (!file) return;
      if (!PHOTO_TYPES.has(file.type)) return this.toast("PNG, JPEG 또는 WebP 사진만 사용할 수 있습니다.", "error");
      if (file.size > MAX_PHOTO_BYTES) return this.toast("배경 사진은 20MB 이하여야 합니다.", "error");
      const request = ++this.photoRequest;
      try {
        const image = await this.loadImage(file);
        if (request !== this.photoRequest) {
          image.removeAttribute?.("src");
          return;
        }
        this.releasePhotoImage();
        this.photo = { image, file, name: file.name, placement: this.photo?.placement ?? "cover", fadeSteps: this.photo?.fadeSteps ?? 0 };
        this.usePhoto = true;
        this.updatePhotoStatus();
        this.scheduleRender();
      } catch {
        if (request === this.photoRequest) this.toast("사진 파일을 읽지 못했습니다.", "error");
      }
    }
    loadImage(file) {
      return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
          URL.revokeObjectURL(url);
          resolve(image);
        };
        image.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error("Image decode failed"));
        };
        image.src = url;
      });
    }
    updatePhotoStatus() {
      if (!this.usePhoto) this.releasePhotoImage();
      element("rc-photo-box").hidden = !this.photo;
      element("rc-photo-clear").disabled = !this.photo;
      element("rc-photo-status").textContent = this.photo ? `${this.photo.name} · ${this.usePhoto ? "배경으로 사용 중" : "보관됨, 배경 유형에서 사진을 고르면 적용됩니다"}` : "선택한 사진이 없습니다. PNG·JPEG·WebP, 최대 20MB";
      this.updateBackgroundControls();
    }
    deriveProjectName() {
      const text = stripNotes(element("rc-text").value.trim()).split("\n").map(stripHighlights).join("\n");
      const firstLine = text.split(/\r?\n/u).find((line) => line.trim() && !/^\s*(?:---|\+\+\+)\s*$/u.test(line) && !COMMENT_LINE.test(line))?.trim().replace(/^>{1,2}\s*/u, "").replace(/^.*$/u, (line) => line.slice(findSpeaker(line, this.speakers.list.map((item) => item.name))?.length ?? 0)).replace(/[*_`]|~~/gu, "") ?? "";
      if (firstLine) return Array.from(firstLine).slice(0, 36).join("");
      const date = new Date();
      return `작업 ${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
    }
    normalizeProjectName(value) {
      const name = String(value ?? "").trim().replace(/\s+/gu, " ");
      if (!name) throw new Error("작업물 이름을 입력해 주세요.");
      if (Array.from(name).length > 60) throw new Error("작업물 이름은 60자 이하여야 합니다.");
      return name;
    }
    captureWorkspaceSnapshot() {
      this.captureRuleInputs();
      return {
        version: WORKSPACE_SNAPSHOT_VERSION,
        text: element("rc-text").value,
        metadata: normalizeWorkspaceMetadata(this.metadata),
        rules: normalizeWorkspaceRules(this.rules),
        style: cloneStyle(this.style),
        noteStyle: this.noteStyle,
        bilingual: this.bilingual,
        speakers: normalizeSpeakers(this.speakers),
        previousText: this.previousText,
        lastRuleCounts: this.lastRuleCounts.slice(),
        usePhoto: Boolean(this.usePhoto && this.photo),
        photo: this.photo?.file instanceof Blob ? { name: this.photo.name, blob: this.photo.file, ...normalizePhotoLayout(this.photo) } : null
      };
    }
    async applyWorkspaceSnapshot(snapshot, options = {}) {
      const normalized = plainWorkspaceSnapshot(snapshot);
      this.suspendDraft = true;
      try {
        // Cancel a photo import still in flight, and decode the saved photo before changing
        // anything, so an unreadable file cannot leave the editor half restored.
        const request = ++this.photoRequest;
        const blob = normalized.photo?.blob;
        const image = blob instanceof Blob ? await this.loadImage(blob) : null;
        if (request !== this.photoRequest) {
          image?.removeAttribute("src");
          return false;
        }
        element("rc-text").value = normalized.text;
        this.metadata = normalizeWorkspaceMetadata(normalized.metadata);
        this.rules = normalizeWorkspaceRules(normalized.rules);
        this.lastRuleCounts = normalized.lastRuleCounts;
        this.setReplacementFeedback("", normalized.previousText);
        this.style = normalizeStyle(normalized.style);
        this.noteStyle = normalized.noteStyle;
        this.bilingual = normalized.bilingual;
        this.speakers = normalized.speakers;
        this.openPalette = -1;
        this.renderSpeakers();
        this.activePresetId = null;
        this.releasePhotoImage();
        this.photo = image ? { image, file: blob, name: String(normalized.photo.name ?? "background-image"), ...normalizePhotoLayout(normalized.photo) } : null;
        this.usePhoto = Boolean(normalized.usePhoto && this.photo);
        element("rc-photo-input").value = "";
        this.syncAllControls();
        this.renderReplacementRules();
        this.updatePresetSelection();
        this.refreshSwatches();
        this.scheduleRender();
        if (options.tab) this.showTab(options.tab);
        return true;
      } finally {
        this.suspendDraft = false;
      }
    }
    /** Remembers the open work as saved, exactly as it stands now. */
    markSaved() {
      const snapshot = this.captureWorkspaceSnapshot();
      this.savedSignature = workSignature(snapshot);
      this.savedText = snapshot.text;
    }
    hasUnsavedWork() {
      if (!this.currentProjectId) return Boolean(element("rc-text").value.trim());
      return workSignature(this.captureWorkspaceSnapshot()) !== this.savedSignature;
    }
    /** The draft copy and the saved work are different things, so the bar never mixes them up. */
    updateAutosaveStatus(message) {
      const status = element("rc-autosave-status");
      const open = Boolean(this.currentProjectId);
      const dirty = open && this.hasUnsavedWork();
      const save = element("rc-work-save");
      save.textContent = open ? "수정 저장" : "작업 저장";
      save.disabled = open && !dirty;
      element("rc-work-save-new").hidden = !open;
      status.dataset.dirty = String(dirty);
      status.dataset.open = String(open);
      status.textContent = open ? `${dirty ? "저장 안 한 수정 있음" : "저장됨"} · ${this.currentProjectName}` : message ?? "임시저장됨";
      status.title = status.textContent;
    }
    scheduleDraftSave() {
      if (!this.draftReady || this.suspendDraft) return;
      if (this.draftTimer !== null) clearTimeout(this.draftTimer);
      this.updateAutosaveStatus("임시저장 중…");
      this.draftTimer = window.setTimeout(() => {
        this.draftTimer = null;
        void this.saveDraftNow();
      }, 650);
    }
    async saveDraftNow() {
      if (!this.draftReady || this.suspendDraft) return;
      if (this.draftTimer !== null) {
        clearTimeout(this.draftTimer);
        this.draftTimer = null;
      }
      try {
        await workspacePut(DRAFT_STORE, {
          id: CURRENT_DRAFT_ID,
          updatedAt: Date.now(),
          projectId: this.currentProjectId,
          projectName: this.currentProjectName,
          snapshot: this.captureWorkspaceSnapshot()
        });
        this.updateAutosaveStatus();
      } catch (error) {
        console.warn("[Log Capture] 자동저장 실패", error);
        this.updateAutosaveStatus("임시저장 실패");
      }
    }
    async restoreAutosaveDraft() {
      const draft = await workspaceGet(DRAFT_STORE, CURRENT_DRAFT_ID);
      if (!draft?.snapshot) return;
      await this.applyWorkspaceSnapshot(draft.snapshot);
      const project = typeof draft.projectId === "string" ? await workspaceGet(PROJECT_STORE, draft.projectId) : null;
      this.currentProjectId = project?.id ?? null;
      this.currentProjectName = project?.name ?? "";
      this.savedSignature = project ? workSignature(project.snapshot) : null;
      this.savedText = project?.snapshot?.text ?? "";
      this.updateAutosaveStatus("마지막 작업 복원됨");
      window.setTimeout(() => this.updateAutosaveStatus(), 1800);
    }
    async createThumbnailBlob() {
      try {
        const source = document.createElement("canvas");
        const input = this.getRenderInput();
        if (input.photo) await this.preparePhoto(input.photo, () => true);
        await renderQuoteToCanvas(source, input);
        const width = 240;
        const height = Math.max(80, Math.min(320, Math.round(source.height * width / source.width)));
        const thumbnail = document.createElement("canvas");
        thumbnail.width = width;
        thumbnail.height = height;
        const context = thumbnail.getContext("2d");
        if (!context) return null;
        context.drawImage(source, 0, 0, source.width, source.height, 0, 0, width, height);
        return await new Promise((resolve) => thumbnail.toBlob(resolve, "image/jpeg", 0.78));
      } catch {
        return null;
      }
    }
    /** Updates the open work, or names a first one. Never replaces a work with another log unasked. */
    async saveWork() {
      if (!this.currentProjectId) return this.saveWorkAsNew();
      try {
        if (isDifferentText(this.savedText, element("rc-text").value)) {
          const choice = await this.askConfirm(
            "다른 글로 보여요",
            `지금 본문이 “${this.currentProjectName}”에 저장된 글과 많이 다릅니다. 새 작업으로 저장할까요?`,
            "새로 저장",
            { alternative: "덮어쓰기", danger: false, returnFocusId: "rc-work-save" }
          );
          if (!choice) return;
          if (choice !== "alternative") return await this.saveWorkAsNew();
        }
        await this.saveCurrentProject(this.currentProjectName, this.currentProjectId);
      } catch (error) {
        this.toast(error instanceof Error ? error.message : "작업물을 저장하지 못했습니다.", "error");
      }
    }
    async saveWorkAsNew() {
      try {
        const entered = window.prompt("새 작업물 이름을 입력해 주세요.", this.deriveProjectName());
        if (entered === null) return;
        await this.saveCurrentProject(entered, null);
      } catch (error) {
        this.toast(error instanceof Error ? error.message : "작업물을 저장하지 못했습니다.", "error");
      }
    }
    async uniqueProjectName(name) {
      const used = new Set((await workspaceGetAll(PROJECT_STORE)).map((item) => String(item.name ?? "").toLocaleLowerCase()));
      if (!used.has(name.toLocaleLowerCase())) return name;
      for (let index = 2; ; index += 1) {
        const suffix = ` (${index})`;
        const candidate = `${Array.from(name).slice(0, 60 - suffix.length).join("")}${suffix}`;
        if (!used.has(candidate.toLocaleLowerCase())) return candidate;
      }
    }
    async saveCurrentProject(name, existingId = null) {
      let normalizedName = this.normalizeProjectName(name);
      if (!existingId) normalizedName = await this.uniqueProjectName(normalizedName);
      const now = Date.now();
      let previous = null;
      if (existingId) previous = await workspaceGet(PROJECT_STORE, existingId);
      const id = previous?.id ?? existingId ?? createWorkspaceId();
      const record = {
        id,
        name: normalizedName,
        createdAt: previous?.createdAt ?? now,
        updatedAt: now,
        snapshot: this.captureWorkspaceSnapshot(),
        thumbnail: await this.createThumbnailBlob()
      };
      await workspacePut(PROJECT_STORE, record);
      this.savedSignature = workSignature(record.snapshot);
      this.savedText = record.snapshot.text;
      this.currentProjectId = id;
      this.currentProjectName = normalizedName;
      element("rc-project-name").value = normalizedName;
      await this.saveDraftNow();
      this.updateAutosaveStatus();
      this.toast(existingId ? `“${normalizedName}”에 수정한 내용을 저장했습니다.` : `“${normalizedName}”(으)로 새로 저장했습니다.`);
      if (!element("rc-project-modal").hidden) await this.renderProjectList();
    }
    showGuide(opener, section = "text") {
      // The English samples use the same face as the image. The browser fetches it only now.
      declareLatinFont("garamond", true);
      this.guideOpener = opener;
      element("rc-guide-modal").hidden = false;
      this.scrollGuide(section);
      element("rc-guide-close").focus();
    }
    scrollGuide(section) {
      const body = element("rc-guide-body");
      body.scrollTop = section === "text" ? 0 : element(`rc-guide-${section}`).offsetTop;
    }
    hideGuide() {
      element("rc-guide-modal").hidden = true;
      element(this.guideOpener ?? "rc-guide").focus();
    }
    async showProjectModal() {
      try {
        element("rc-project-modal").hidden = false;
        element("rc-project-name").value = this.currentProjectName || this.deriveProjectName();
        element("rc-project-overwrite").disabled = !this.currentProjectId;
        await this.renderProjectList();
        element("rc-project-name").focus();
        element("rc-project-name").select();
      } catch (error) {
        element("rc-project-modal").hidden = true;
        this.toast(error instanceof Error ? error.message : "작업물 저장함을 열지 못했습니다.", "error");
      }
    }
    hideProjectModal() {
      element("rc-project-modal").hidden = true;
      for (const url of this.projectThumbUrls) URL.revokeObjectURL(url);
      this.projectThumbUrls = [];
    }
    async saveProjectAsNewFromModal() {
      try {
        const name = this.normalizeProjectName(element("rc-project-name").value);
        await this.saveCurrentProject(name, null);
        element("rc-project-overwrite").disabled = false;
      } catch (error) {
        this.toast(error instanceof Error ? error.message : "새 작업물을 저장하지 못했습니다.", "error");
      }
    }
    async overwriteCurrentProjectFromModal() {
      try {
        if (!this.currentProjectId) {
          this.toast("먼저 저장함에서 작업물을 불러오거나 새로 저장해 주세요.", "error");
          return;
        }
        const name = this.normalizeProjectName(element("rc-project-name").value || this.currentProjectName);
        await this.saveCurrentProject(name, this.currentProjectId);
      } catch (error) {
        this.toast(error instanceof Error ? error.message : "현재 작업물을 덮어쓰지 못했습니다.", "error");
      }
    }
    formatProjectDate(timestamp) {
      const date = new Date(timestamp);
      return new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short" }).format(date);
    }
    async renderProjectList() {
      const list = element("rc-project-list");
      const empty = element("rc-project-empty");
      for (const url of this.projectThumbUrls) URL.revokeObjectURL(url);
      this.projectThumbUrls = [];
      list.replaceChildren();
      let projects = await workspaceGetAll(PROJECT_STORE);
      projects = projects.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      empty.hidden = projects.length > 0;
      for (const project of projects) {
        const card = document.createElement("article");
        card.className = "rc-project-card";
        let thumb;
        if (project.thumbnail instanceof Blob) {
          thumb = document.createElement("img");
          thumb.className = "rc-project-thumb";
          thumb.alt = "";
          const url = URL.createObjectURL(project.thumbnail);
          this.projectThumbUrls.push(url);
          thumb.src = url;
        } else {
          thumb = document.createElement("div");
          thumb.className = "rc-project-thumb rc-project-thumb--empty";
          thumb.textContent = "미리보기 없음";
        }
        const main = document.createElement("div");
        main.className = "rc-project-card__main";
        const title = document.createElement("h3");
        title.className = "rc-project-card__title";
        title.textContent = project.name;
        const meta = document.createElement("p");
        meta.className = "rc-project-card__meta";
        const hasPhoto = project.snapshot?.photo?.blob instanceof Blob;
        meta.textContent = `${this.formatProjectDate(project.updatedAt)}${hasPhoto ? " · 배경사진 포함" : ""}${project.id === this.currentProjectId ? " · 지금 편집 중" : ""}`;
        const preview = document.createElement("p");
        preview.className = "rc-project-card__preview";
        preview.textContent = String(project.snapshot?.text ?? "").trim().replace(/\s+/gu, " ") || "본문 없음";
        const actions = document.createElement("div");
        actions.className = "rc-project-card__actions";
        const load = document.createElement("button");
        load.className = "rc-button rc-button--primary";
        load.type = "button";
        load.textContent = "불러오기";
        load.addEventListener("click", () => void this.loadProject(project.id));
        const rename = document.createElement("button");
        rename.className = "rc-button";
        rename.type = "button";
        rename.textContent = "이름 변경";
        rename.addEventListener("click", () => void this.renameProject(project.id));
        const remove = document.createElement("button");
        remove.className = "rc-button rc-button--danger";
        remove.type = "button";
        remove.textContent = "삭제";
        remove.addEventListener("click", () => void this.deleteProject(project.id));
        actions.append(load, rename, remove);
        main.append(title, meta, preview, actions);
        card.append(thumb, main);
        list.append(card);
      }
    }
    async loadProject(id) {
      try {
        const project = await workspaceGet(PROJECT_STORE, id);
        if (!project) throw new Error("작업물을 찾지 못했습니다.");
        if (this.hasUnsavedWork()) {
          const accepted = await this.askConfirm(
            "저장하지 않은 내용이 있어요",
            `${this.currentProjectId ? `“${this.currentProjectName}”에서 고친 내용` : "지금 쓰던 글"}이 아직 저장되지 않았습니다. “${project.name}”을(를) 불러오면 사라집니다.`,
            "저장 안 하고 불러오기"
          );
          if (!accepted) return;
        }
        if (!await this.applyWorkspaceSnapshot(project.snapshot, { tab: "content" })) return;
        this.currentProjectId = project.id;
        this.currentProjectName = project.name;
        this.markSaved();
        element("rc-project-overwrite").disabled = false;
        await this.saveDraftNow();
        this.hideProjectModal();
        this.updateAutosaveStatus();
        this.toast(`“${project.name}” 작업물을 불러왔습니다.`);
      } catch (error) {
        this.toast(error instanceof Error ? error.message : "작업물을 불러오지 못했습니다.", "error");
      }
    }
    async renameProject(id) {
      const project = await workspaceGet(PROJECT_STORE, id);
      if (!project) return;
      const entered = window.prompt("새 작업물 이름", project.name);
      if (entered === null) return;
      try {
        project.name = this.normalizeProjectName(entered);
        project.updatedAt = Date.now();
        await workspacePut(PROJECT_STORE, project);
        if (this.currentProjectId === id) {
          this.currentProjectName = project.name;
          await this.saveDraftNow();
        }
        await this.renderProjectList();
        this.updateAutosaveStatus();
      } catch (error) {
        this.toast(error instanceof Error ? error.message : "이름을 바꾸지 못했습니다.", "error");
      }
    }
    async deleteProject(id) {
      const project = await workspaceGet(PROJECT_STORE, id);
      if (!project) return;
      const accepted = await this.askConfirm("작업물 삭제", `“${project.name}” 작업물을 삭제할까요?`, "삭제");
      if (!accepted) return;
      await workspaceDelete(PROJECT_STORE, id);
      if (this.currentProjectId === id) {
        this.currentProjectId = null;
        this.currentProjectName = "";
        element("rc-project-overwrite").disabled = true;
        await this.saveDraftNow();
      }
      await this.renderProjectList();
      this.updateAutosaveStatus();
    }
    async exportWorkspaceBackup() {
      try {
        const projects = await workspaceGetAll(PROJECT_STORE);
        const draft = await workspaceGet(DRAFT_STORE, CURRENT_DRAFT_ID);
        if (!projects.length && !draft?.snapshot) throw new Error("백업할 작업물이 없습니다.");
        const portableProjects = [];
        for (const project of projects) {
          portableProjects.push({
            name: project.name,
            createdAt: project.createdAt,
            updatedAt: project.updatedAt,
            snapshot: await snapshotToPortable(project.snapshot)
          });
        }
        const portableDraft = draft?.snapshot ? {
          projectName: draft.projectName || "",
          updatedAt: draft.updatedAt,
          snapshot: await snapshotToPortable(draft.snapshot)
        } : null;
        const bundle = {
          format: "log-capture-workspace-backup",
          version: 1,
          exportedAt: new Date().toISOString(),
          projects: portableProjects,
          draft: portableDraft
        };
        const blob = new Blob([JSON.stringify(bundle)], { type: "application/json;charset=utf-8" });
        const date = new Date();
        const filename = `log-capture-workspace-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}.json`;
        this.downloadBlob(blob, filename);
        this.toast(`${portableProjects.length}개 작업물을 백업했습니다.`);
      } catch (error) {
        this.toast(error instanceof Error ? error.message : "작업물 백업에 실패했습니다.", "error");
      }
    }
    async uniqueImportedProjectName(name, usedNames) {
      const base = this.normalizeProjectName(name || "가져온 작업");
      if (!usedNames.has(base.toLocaleLowerCase())) return base;
      for (let index = 1; index < 10000; index += 1) {
        const suffix = index === 1 ? " (가져옴)" : ` (가져옴 ${index})`;
        const candidate = `${Array.from(base).slice(0, Math.max(1, 60 - Array.from(suffix).length)).join("")}${suffix}`;
        if (!usedNames.has(candidate.toLocaleLowerCase())) return candidate;
      }
      return `가져온 작업 ${Date.now()}`;
    }
    async importWorkspaceBackup(file) {
      const input = element("rc-project-import-input");
      if (!file) return;
      try {
        if (file.size > MAX_PROJECT_BACKUP_BYTES) throw new Error("작업물 백업 파일은 100MB 이하여야 합니다.");
        const value = JSON.parse(await file.text());
        if (value?.format !== "log-capture-workspace-backup" || value.version !== 1 || !Array.isArray(value.projects)) {
          throw new Error("Log Capture 작업물 백업 파일 형식이 아닙니다.");
        }
        const existing = await workspaceGetAll(PROJECT_STORE);
        const usedNames = new Set(existing.map((item) => String(item.name ?? "").toLocaleLowerCase()));
        let imported = 0;
        for (const candidate of value.projects.slice(0, 200)) {
          if (!candidate?.snapshot) continue;
          const snapshot = await portableToSnapshot(candidate.snapshot);
          const name = await this.uniqueImportedProjectName(candidate.name || "가져온 작업", usedNames);
          usedNames.add(name.toLocaleLowerCase());
          const now = Date.now();
          await workspacePut(PROJECT_STORE, {
            id: createWorkspaceId(),
            name,
            createdAt: Number(candidate.createdAt) || now,
            updatedAt: Number(candidate.updatedAt) || now,
            snapshot,
            thumbnail: null
          });
          imported += 1;
        }
        if (value.draft?.snapshot) {
          const snapshot = await portableToSnapshot(value.draft.snapshot);
          const draftName = await this.uniqueImportedProjectName(value.draft.projectName || "가져온 자동저장", usedNames);
          await workspacePut(PROJECT_STORE, {
            id: createWorkspaceId(),
            name: draftName,
            createdAt: Date.now(),
            updatedAt: Number(value.draft.updatedAt) || Date.now(),
            snapshot,
            thumbnail: null
          });
          imported += 1;
        }
        if (!imported) throw new Error("가져올 수 있는 작업물이 없습니다.");
        await this.renderProjectList();
        this.toast(`${imported}개 작업물을 가져왔습니다.`);
      } catch (error) {
        this.toast(error instanceof Error ? error.message : "작업물 백업을 읽지 못했습니다.", "error");
      } finally {
        input.value = "";
      }
    }
    async exportImage() {
      const text = element("rc-text").value;
      if (!text.trim()) return this.toast("이미지로 만들 본문을 입력해 주세요.", "error");
      if (this.renderError) return this.toast(this.renderError, "error");
      if (this.exporting || this.renderedRequest !== this.renderRequest) return;
      this.exporting = true;
      const saveButton = element("rc-save");
      saveButton.disabled = true;
      try {
        const filename = createExportFilename();
        const blob = await canvasToPngBlob(this.canvas);
        if (this.root.hidden) return;
        if (isIosDevice()) {
          const result = await this.tryIosPhotoShare(blob, filename);
          if (this.root.hidden) return;
          if (result === "shared") this.toast("공유 시트에서 이미지 저장을 선택할 수 있습니다.");
          else if (result === "unsupported") this.showPhotoSaveModal(blob, filename);
          return;
        }
        this.downloadBlob(blob, filename);
        saveButton.textContent = "저장됨";
        saveButton.dataset.saved = "true";
        window.setTimeout(() => {
          saveButton.textContent = "PNG 저장";
          delete saveButton.dataset.saved;
        }, 1600);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        const message = error instanceof LayoutTooTallError || error instanceof Error ? error.message : "이미지를 저장하지 못했습니다.";
        this.toast(message, "error");
      } finally {
        this.exporting = false;
        this.updateExportButtons();
      }
    }
    tryIosPhotoShare(blob, filename) {
      if (typeof navigator.share !== "function" || typeof File === "undefined") return Promise.resolve("unsupported");
      const file = new File([blob], filename, { type: "image/png" });
      const data = { files: [file], title: "Log Capture 이미지" };
      if (typeof navigator.canShare === "function" && !navigator.canShare(data)) return Promise.resolve("unsupported");
      try {
        return navigator.share(data).then(() => "shared").catch((error) => error instanceof DOMException && error.name === "AbortError" ? "cancelled" : "unsupported");
      } catch {
        return Promise.resolve("unsupported");
      }
    }
    showPhotoSaveModal(blob, filename) {
      this.hidePhotoSaveModal();
      this.pendingPhotoSave = { blob, filename };
      element("rc-photo-share").hidden = typeof navigator.share !== "function";
      this.photoSaveUrl = URL.createObjectURL(blob);
      element("rc-photo-save-image").src = this.photoSaveUrl;
      element("rc-photo-save-modal").hidden = false;
      element("rc-photo-save-close").focus();
    }
    hidePhotoSaveModal() {
      element("rc-photo-save-modal").hidden = true;
      element("rc-photo-save-image").removeAttribute("src");
      if (this.photoSaveUrl) URL.revokeObjectURL(this.photoSaveUrl);
      this.photoSaveUrl = null;
      this.pendingPhotoSave = null;
    }
    downloadBlob(blob, filename) {
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1e3);
    }
    toast(message, kind = "normal") {
      const toast = element("rc-toast");
      toast.textContent = message;
      toast.dataset.kind = kind;
      toast.dataset.visible = "true";
      if (this.toastTimer !== null) clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        toast.dataset.visible = "false";
        this.toastTimer = null;
      }, 2800);
    }
  }
  (async () => {
    try {
      const [persisted, modelPresets, theme] = await Promise.all([loadPersistedState(), loadModelPresets(), loadTheme()]);
      const app = new CaptureApp(persisted, modelPresets, theme);
      window.LogCaptureApp = app;
      await app.open();
    } catch (error) {
      console.error(`[Log Capture] 초기화 실패: ${error instanceof Error ? error.message : String(error)}`);
      const message = document.createElement("p");
      message.style.cssText = "padding:24px;font-family:system-ui,sans-serif;color:#991b1b";
      message.textContent = "Log Capture를 시작하지 못했습니다. 브라우저 콘솔을 확인해 주세요.";
      document.body.appendChild(message);
    }
  })();
})();
