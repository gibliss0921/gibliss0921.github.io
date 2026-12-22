(function() {
  "use strict";
  const COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
  const FONT_KEYS = ["serif", "ridi", "sans", "rounded", "mono", "custom"];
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
    return {
      version: WORKSPACE_SNAPSHOT_VERSION,
      text: String(snapshot?.text ?? ""),
      metadata: normalizeWorkspaceMetadata(snapshot?.metadata),
      rules: normalizeWorkspaceRules(snapshot?.rules),
      style: normalizeStyle(snapshot?.style),
      noteStyle: normalizeNoteStyle(snapshot?.noteStyle),
      speakers: normalizeSpeakers(snapshot?.speakers),
      // Version 1 kept the undo text even after manual edits, so it is not safe to restore.
      previousText: snapshot?.version >= 2 && typeof snapshot.previousText === "string" ? snapshot.previousText : null,
      lastRuleCounts: Array.isArray(snapshot?.lastRuleCounts) ? snapshot.lastRuleCounts.slice(0, 100).map((value) => Math.max(0, Number(value) || 0)) : [],
      usePhoto: Boolean(snapshot?.usePhoto),
      photo: snapshot?.photo ?? null
    };
  }
  // What the user would call "the work". Two equal signatures mean that nothing is left to save.
  function workSignature(snapshot) {
    const { text, metadata, rules, style, noteStyle, speakers, usePhoto, photo } = plainWorkspaceSnapshot(snapshot);
    return JSON.stringify([
      text, metadata, style, noteStyle, speakers, usePhoto,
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
  function appendNote(runs, word, text, bold, italic, strike, notes) {
    const body = text.trim();
    const wordRuns = parseInlineMarkdown(word, [], bold, italic, strike);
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
  function parseInlineMarkdown(value, runs = [], bold = false, italic = false, strike = false, notes = null) {
    const spans = notes ? Array.from(value.matchAll(new RegExp(NOTE_SOURCE, "gu")), (match) => ({ start: match.index, end: match.index + match[0].length, word: match[1], text: match[2] })) : [];
    // A marker inside a note must not close emphasis that was opened outside it.
    const findClosing = (marker, from) => {
      let found = value.indexOf(marker, from);
      for (const span of spans) {
        if (found > span.start && found < span.end) found = value.indexOf(marker, span.end);
      }
      return found;
    };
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
        parseInlineMarkdown(inner, runs, bold, italic, true, notes);
      } else {
        const strong = marker.length >= 2;
        const emphasis = marker.length !== 2;
        if (!strike && inner.includes("~~") || notes && inner.includes("[[")) parseInlineMarkdown(inner, runs, strong, emphasis, strike, notes);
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
        appendRun(result, run.text.slice(start, end), run.bold, run.italic, run.strike, run.note, run.under, inside ? fill : null);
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
    for (const paragraph of normalized.split("\n")) {
      const comment = notes && paragraph.match(COMMENT_LINE);
      if (comment) {
        if (notes.style !== "hidden") addBox([{ label: "", paragraphs: [parseInlineMarkdown(comment[1])] }]);
        else while (lines.length && isBlank(lines.at(-1))) lines.pop();
        continue;
      }
      lines.push(...wrapParagraph(paragraph));
      if (notes?.box.length) addBox(notes.box.splice(0));
    }
    // A hidden comment can leave blank lines behind at the end.
    if (notes) while (lines.length > 1 && isBlank(lines.at(-1))) lines.pop();
    return lines;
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
      const label = [{ text: entry.label || "코멘트", bold: true, italic: false, strike: false, note: "box", under: false }];
      boxLines.push({ runs: fitRunsToWidth(label, innerWidth, measure, labelSize, "box"), fontSize: labelSize, dy: height + noteBaseline(labelSize, labelHeight), label: true });
      height += labelHeight + Math.round(size * 0.2);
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
  function buildQuoteLayout(text, metadata, style, measureBody, measureMetadata, photo = null, noteStyle = "footnote", speakers = null) {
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
    const bodyLines = bodyRuns.map(({ kind, runs, indent, quote, fontSize, continues, entries }, index) => {
      if (kind === "comment") {
        const box = layoutCommentBox(entries, contentWidth, bodyFontSize, measureBody, style.wordBreak);
        const next = bodyRuns[index + 1];
        const y = bodyHeight + (index ? Math.round(bodyFontSize * 0.92) : 0);
        bodyHeight = y + box.boxHeight;
        // A blank line below already separates the box from the text.
        if (next && !(next.kind === "text" && !next.runs.length)) bodyHeight += Math.round(bodyFontSize * 0.75);
        return { kind, runs, quote, fontSize, y, text: "", contentLeft, contentWidth, tail: index > 0, ...box };
      }
      const y = bodyHeight + fontSize;
      bodyHeight += Math.round(fontSize * style.lineHeight);
      return {
        kind, runs, quote, fontSize, y,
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
    sans: "Log Capture Sans",
    rounded: "Log Capture Rounded",
    mono: "Log Capture Mono"
  };
  const FONT_STACKS = {
    serif: `"${BUNDLED_FONT_FAMILIES.serif}", "Noto Serif KR", "AppleMyungjo", "Songti KR", serif`,
    ridi: `"${BUNDLED_FONT_FAMILIES.ridi}", "RIDIBatang", "Noto Serif KR", "AppleMyungjo", serif`,
    sans: `"${BUNDLED_FONT_FAMILIES.sans}", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", sans-serif`,
    rounded: `"${BUNDLED_FONT_FAMILIES.rounded}", ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", sans-serif`,
    mono: `"${BUNDLED_FONT_FAMILIES.mono}", ui-monospace, "SFMono-Regular", "SF Mono", Menlo, monospace`
  };
  const CDN_ROOT = "https://cdn.jsdelivr.net/fontsource/fonts";
  const FONT_DEFINITIONS = {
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
  async function ensureCanvasFonts(style, bodyText, metadataText, hasNotes = false) {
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
    return `${italic ? "italic " : ""}${weight} ${fontSize}px ${stack}`;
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
    context.font = fontValue(first.fontSize, style);
    const ascent = context.measureText(first.text).actualBoundingBoxAscent;
    const top = first.kind === "comment" ? first.y : first.y - (first.quote ? first.fontSize : ascent || first.fontSize);
    context.font = footer ? fontValue(layout.metadataFontSize, "sans", false, false, 500) : fontValue(last.fontSize, style);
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
      if (line.justify && drawJustifiedLine(context, line, input.style)) continue;
      drawRichLine(
        context,
        line.runs,
        line.y,
        line.contentLeft,
        line.contentWidth,
        input.style.align,
        input.style,
        line.fontSize
      );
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
    await ensureCanvasFonts(input.style, input.text, visibleMetadataRuns(input.metadata).map((run) => run.text).join(""), hasNotes(input.text, input.noteStyle));
    // After font loading the rest of the render is synchronous. Never paint stale work.
    if (!isCurrent()) return null;
    const measureContext = canvas.getContext("2d");
    if (!measureContext) throw new Error("Canvas 2D를 사용할 수 없습니다.");
    const metadataFontSize = Math.max(16, Math.round(input.style.fontSize * 0.5));
    const bodyMeasure = (text, bold = false, italic = false, fontSize = input.style.fontSize, note = null) => {
      measureContext.font = runFont(fontSize, input.style, bold, italic, note);
      return measureContext.measureText(text).width;
    };
    const metadataMeasure = (text, bold = false, italic = false, fontSize = metadataFontSize) => {
      measureContext.font = fontValue(fontSize, "sans", bold, italic, 500);
      const width = measureContext.measureText(text).width;
      return width;
    };
    const layout = buildQuoteLayout(input.text, input.metadata, input.style, bodyMeasure, metadataMeasure, input.photo, input.noteStyle, input.speakers);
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
.rc-format { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); border: 1px solid var(--rc-rule); border-bottom: 0; border-radius: var(--rc-r-md) var(--rc-r-md) 0 0; background: var(--rc-paper-sunk); }
.rc-format button { display: grid; place-items: center; height: 44px; padding: 0; border: 0; background: transparent; color: var(--rc-ink); font-size: 16px; }
.rc-format button:hover { background: var(--rc-rule-soft); }
.rc-format button:focus-visible { outline: 2px solid var(--rc-focus); outline-offset: -2px; }
.rc-format small { font-size: 12px; }
.rc-format svg { width: 20px; height: 20px; }
.rc-format [data-format="dots"] svg { stroke-width: 3; }
.rc-format + .rc-textarea { border-radius: 0 0 var(--rc-r-md) var(--rc-r-md); }
/* The field grows with the text, so the whole log can be read without a second scrollbar. */
#rc-text { display: block; min-height: 180px; max-height: 70vh; resize: none; }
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
                <button type="button" data-format="quote" aria-label="인용" title="인용">${ICONS.quote}</button>
                <button type="button" data-format="small" aria-label="작은 글씨" title="작은 글씨"><small>가</small></button>
                <button type="button" data-format="line" aria-label="실선" title="실선">${ICONS.line}</button>
                <button type="button" data-format="dots" aria-label="점 장식" title="점 장식">${ICONS.dots}</button>
              </div>
              <textarea id="rc-text" class="rc-textarea" aria-label="이미지로 만들 내용" placeholder="**굵게**&#10;*기울임*&#10;~~취소선~~&#10;> 인용&#10;>> 작은 글씨&#10;--- 실선&#10;+++ 점 장식"></textarea>
              <div class="rc-note-actions">
                <button id="rc-add-note" class="rc-button" type="button">${ICONS.note}주석 달기</button>
                <button id="rc-add-comment" class="rc-button" type="button">${ICONS.comment}코멘트 넣기</button>
              </div>
              <div id="rc-cast" class="rc-cast" role="group" aria-label="대사 지정" hidden></div>
              <p class="rc-help">단어를 선택하고 <strong>주석 달기</strong>를 누르면 <code>[[단어|주석]]</code>으로 바뀝니다. 코멘트는 줄 맨 앞에 <code>//</code>를 쓰고 한 칸 띄어 적습니다.</p>
              <div class="rc-setting">
                <label class="rc-item-label" for="rc-note-style">${ICONS.note}주석 표시</label>
                <select id="rc-note-style" class="rc-select"><option value="footnote">각주</option><option value="inline">본문 속 괄호</option><option value="box">코멘트 상자</option><option value="hidden">모두 숨기기</option></select>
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
              <p class="rc-help">본문에 <code>카일: “대사”</code>처럼 이름을 앞에 쓰면 대사에 그 인물의 형광펜이 칠해지고, 앞의 이름은 빠집니다.</p>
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
                <label class="rc-item-label" for="rc-font">${ICONS.type}글꼴</label>
                <select id="rc-font" class="rc-select"><option value="serif">명조/바탕</option><option value="ridi">리디바탕</option><option value="sans">고딕</option><option value="rounded">둥근 고딕</option><option value="mono">고정폭</option><option value="custom">사용자 웹폰트</option></select>
              </div>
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
    speakers = normalizeSpeakers();
    openPalette = -1;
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
      element("rc-webfont-source").value = this.style.webFontSource;
      element("rc-webfont-family").value = this.style.webFontFamily;
      element("rc-indent").checked = this.style.indent;
      element("rc-word-break").value = this.style.wordBreak;
      element("rc-note-style").value = this.noteStyle;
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
    /** Picks up names already written as name: “speech”. */
    findSpeakers() {
      const pattern = /^\s*(?:>{1,2}\s*)?(?:\*\*)?([^\s:：“"「『*[\]|/][^:：“"「『*[\]|\n]{0,19}?)(?:\*\*)?\s*[:：](?:\*\*)?\s*[“"「『]/gmu;
      const known = new Set(this.speakers.list.map((item) => item.name));
      const found = Array.from(new Set(Array.from(element("rc-text").value.matchAll(pattern), (match) => normalizeSpeakerName(match[1])))).filter((name) => name && !known.has(name));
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
        while (start > 0 && /\S/u.test(value[start - 1])) start -= 1;
        while (end < value.length && /\S/u.test(value[end])) end += 1;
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
      const text = stripNotes(element("rc-text").value.trim());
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
