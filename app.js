const LEGACY_STORAGE_KEY = "mongolian-note:text";
const LEGACY_SETTINGS_KEY = "mongolian-note:settings";
const STORAGE_KEY = "jowhon-temdeglel:text";
const CONTENT_KEY = "jowhon-temdeglel:content";
const SETTINGS_KEY = "jowhon-temdeglel:settings";

const editor = document.querySelector("#editor");
const fileInput = document.querySelector("#fileInput");
const openFile = document.querySelector("#openFile");
const downloadFile = document.querySelector("#downloadFile");
const savePdf = document.querySelector("#savePdf");
const newNote = document.querySelector("#newNote");
const fontChoice = document.querySelector("#fontChoice");
const compositionStatus = document.querySelector("#compositionStatus");
const unicodeList = document.querySelector("#unicodeList");
const verticalMode = document.querySelector("#verticalMode");
const horizontalMode = document.querySelector("#horizontalMode");
const uprightNumbers = document.querySelector("#uprightNumbers");
const fontSize = document.querySelector("#fontSize");
const fontSizeValue = document.querySelector("#fontSizeValue");
const boldToggle = document.querySelector("#boldToggle");
const textColor = document.querySelector("#textColor");
const backgroundButtons = document.querySelectorAll("[data-background]");
const textColorButtons = document.querySelectorAll("[data-text-color]");
const clearVariants = document.querySelector("#clearVariants");

const CONTROL_NAMES = new Map([
  [0x180b, ["FVS1", "Mongolian Free Variation Selector One"]],
  [0x180c, ["FVS2", "Mongolian Free Variation Selector Two"]],
  [0x180d, ["FVS3", "Mongolian Free Variation Selector Three"]],
  [0x180e, ["MVS", "Mongolian Vowel Separator"]],
  [0x180f, ["FVS4", "Mongolian Free Variation Selector Four"]],
  [0x200c, ["ZWNJ", "Zero Width Non-Joiner"]],
  [0x200d, ["ZWJ", "Zero Width Joiner"]],
  [0x202f, ["NNBSP", "Narrow No-Break Space"]],
]);

const DEFAULT_SETTINGS = {
  background: "gray",
  bold: false,
  direction: "vertical",
  font: "mongolian",
  fontSize: 28,
  uprightNumbers: true,
};

let isComposing = false;
let saveTimer = 0;
let savedRange = null;

function migrateLegacyStorage() {
  if (!localStorage.getItem(STORAGE_KEY) && localStorage.getItem(LEGACY_STORAGE_KEY)) {
    localStorage.setItem(STORAGE_KEY, localStorage.getItem(LEGACY_STORAGE_KEY));
  }
  if (!localStorage.getItem(SETTINGS_KEY) && localStorage.getItem(LEGACY_SETTINGS_KEY)) {
    localStorage.setItem(SETTINGS_KEY, localStorage.getItem(LEGACY_SETTINGS_KEY));
  }
}

function loadSettings() {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
  } catch {
    return {};
  }
}

function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function getNativeHandler(name) {
  return window.webkit?.messageHandlers?.[name] || null;
}

function getPlainText() {
  return editor.innerText.replace(/\n$/, "");
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    localStorage.setItem(CONTENT_KEY, editor.innerHTML);
    localStorage.setItem(STORAGE_KEY, getPlainText());
    renderUnicodeInspector();
  }, 80);
}

function applySettings(settings) {
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  const font = ["system", "menksoft"].includes(merged.font) ? "mongolian" : merged.font;
  const direction = merged.direction;
  const background = merged.background;
  const size = Number(merged.fontSize) || DEFAULT_SETTINGS.fontSize;
  const textInk = merged.textColor || (background === "black" ? "#f4f1ea" : "#24211d");

  document.body.classList.remove(
    "font-noto",
    "font-unimongol",
    "horizontal",
    "editor-bg-white",
    "editor-bg-gray",
    "editor-bg-black",
    "editor-bg-beige",
  );
  if (font !== "mongolian") {
    document.body.classList.add(`font-${font}`);
  }
  if (direction === "horizontal") {
    document.body.classList.add("horizontal");
  }
  document.body.classList.add(`editor-bg-${background}`);
  document.documentElement.style.setProperty("--editor-size", `${size}px`);
  document.documentElement.style.setProperty("--editor-weight", merged.bold ? "700" : "400");
  document.documentElement.style.setProperty("--editor-ink", textInk);

  fontChoice.value = font;
  verticalMode.classList.toggle("active", direction === "vertical");
  horizontalMode.classList.toggle("active", direction === "horizontal");
  uprightNumbers.checked = Boolean(merged.uprightNumbers);
  fontSize.value = String(size);
  fontSizeValue.textContent = String(size);
  boldToggle.classList.toggle("active", Boolean(merged.bold));
  boldToggle.setAttribute("aria-pressed", String(Boolean(merged.bold)));
  textColor.value = textInk;
  textColorButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.textColor.toLowerCase() === textInk.toLowerCase());
  });
  backgroundButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.background === background);
  });
}

function updateSetting(key, value) {
  const settings = loadSettings();
  settings[key] = value;
  saveSettings(settings);
  applySettings(settings);
}

function editorContainsNode(node) {
  return node === editor || editor.contains(node);
}

function saveEditorSelection() {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return;

  const range = selection.getRangeAt(0);
  if (editorContainsNode(range.commonAncestorContainer)) {
    savedRange = range.cloneRange();
  }
}

function restoreEditorSelection() {
  if (!savedRange) return false;
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(savedRange);
  return true;
}

function getActiveRange() {
  const selection = window.getSelection();
  if (selection && selection.rangeCount > 0) {
    const range = selection.getRangeAt(0);
    if (editorContainsNode(range.commonAncestorContainer)) {
      savedRange = range.cloneRange();
      return range;
    }
  }

  if (restoreEditorSelection()) {
    return window.getSelection().getRangeAt(0);
  }

  return null;
}

function getSelectionOffsets() {
  const range = getActiveRange();
  if (!range) return { start: 0, end: 0 };

  const startRange = range.cloneRange();
  startRange.selectNodeContents(editor);
  startRange.setEnd(range.startContainer, range.startOffset);

  const endRange = range.cloneRange();
  endRange.selectNodeContents(editor);
  endRange.setEnd(range.endContainer, range.endOffset);

  return {
    start: startRange.toString().length,
    end: endRange.toString().length,
  };
}

function restoreSelectionOffsets(start, end = start) {
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let node = walker.nextNode();
  let position = 0;
  let startSet = false;
  let endSet = false;

  while (node) {
    const nextPosition = position + node.nodeValue.length;

    if (!startSet && start <= nextPosition) {
      range.setStart(node, Math.max(0, start - position));
      startSet = true;
    }
    if (!endSet && end <= nextPosition) {
      range.setEnd(node, Math.max(0, end - position));
      endSet = true;
      break;
    }

    position = nextPosition;
    node = walker.nextNode();
  }

  if (!startSet) range.setStart(editor, editor.childNodes.length);
  if (!endSet) range.setEnd(editor, editor.childNodes.length);

  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  savedRange = range.cloneRange();
}

function replaceTermWithCursor(value, search, replacement, start, end) {
  let nextValue = "";
  let nextStart = start;
  let nextEnd = end;
  let index = 0;

  while (index < value.length) {
    const matchIndex = value.indexOf(search, index);
    if (matchIndex === -1) {
      nextValue += value.slice(index);
      break;
    }

    nextValue += value.slice(index, matchIndex) + replacement;
    const delta = replacement.length - search.length;
    if (matchIndex < start) nextStart += delta;
    if (matchIndex < end) nextEnd += delta;
    index = matchIndex + search.length;
  }

  return {
    value: nextValue,
    start: Math.max(0, nextStart),
    end: Math.max(0, nextEnd),
  };
}

function normalizeTextValue(text, start, end) {
  let nextValue = text;
  let nextStart = start;
  let nextEnd = end;
  const settings = { ...DEFAULT_SETTINGS, ...loadSettings() };

  for (const [search, replacement] of [
    [",", "᠂"],
    ["，", "᠂"],
    [".", "᠃"],
    ["。", "᠃"],
    ["?", "？"],
    ["!", "！"],
    ["ᠭ᠍", "ᠭ"],
  ]) {
    const result = replaceTermWithCursor(nextValue, search, replacement, nextStart, nextEnd);
    nextValue = result.value;
    nextStart = result.start;
    nextEnd = result.end;
  }

  if (settings.uprightNumbers) {
    nextValue = nextValue.replace(/[0-9]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) + 0xfee0));
  }

  return { value: nextValue, start: nextStart, end: nextEnd };
}

function normalizeEditorText() {
  const offsets = getSelectionOffsets();
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  let globalOffset = 0;
  let nextStart = offsets.start;
  let nextEnd = offsets.end;
  let changed = false;

  while (node) {
    const oldText = node.nodeValue;
    const nodeStart = globalOffset;
    const nodeEnd = nodeStart + oldText.length;
    const localStart = Math.min(Math.max(nextStart - nodeStart, 0), oldText.length);
    const localEnd = Math.min(Math.max(nextEnd - nodeStart, 0), oldText.length);
    const result = normalizeTextValue(oldText, localStart, localEnd);

    if (result.value !== oldText) {
      const delta = result.value.length - oldText.length;
      if (nextStart > nodeEnd) nextStart += delta;
      else if (nextStart >= nodeStart) nextStart = nodeStart + result.start;

      if (nextEnd > nodeEnd) nextEnd += delta;
      else if (nextEnd >= nodeStart) nextEnd = nodeStart + result.end;

      node.nodeValue = result.value;
      changed = true;
      globalOffset += result.value.length;
    } else {
      globalOffset = nodeEnd;
    }

    node = walker.nextNode();
  }

  if (changed) restoreSelectionOffsets(nextStart, nextEnd);
  return changed;
}

function insertAtCursor(text) {
  editor.focus();
  const range = getActiveRange() || document.createRange();
  if (!editorContainsNode(range.commonAncestorContainer)) {
    range.selectNodeContents(editor);
    range.collapse(false);
  }

  range.deleteContents();
  const textNode = document.createTextNode(text);
  range.insertNode(textNode);
  range.setStartAfter(textNode);
  range.collapse(true);

  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  savedRange = range.cloneRange();
  normalizeEditorText();
  scheduleSave();
  renderUnicodeInspector();
}

function selectionHasText() {
  const range = getActiveRange();
  return Boolean(range && !range.collapsed && range.toString().length > 0);
}

function applyStyleToSelection(style) {
  const range = getActiveRange();
  if (!range || range.collapsed || !range.toString()) {
    window.alert("请先选中要调整的文字。");
    editor.focus();
    return false;
  }

  const span = document.createElement("span");
  Object.assign(span.style, style);
  span.append(range.extractContents());
  range.insertNode(span);
  range.selectNodeContents(span);

  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  savedRange = range.cloneRange();
  scheduleSave();
  return true;
}

function isBoldNode(node) {
  let current = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  while (current && current !== editor) {
    const fontWeight = current.style?.fontWeight || window.getComputedStyle(current).fontWeight;
    if (fontWeight === "bold" || Number(fontWeight) >= 600) return true;
    current = current.parentElement;
  }
  return false;
}

function selectionLooksBold(range) {
  const walker = document.createTreeWalker(
    range.commonAncestorContainer,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        if (!editorContainsNode(node) || !range.intersectsNode(node) || !node.nodeValue.trim()) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    },
  );

  let node = walker.nextNode();
  let sawText = false;
  while (node) {
    sawText = true;
    if (!isBoldNode(node)) return false;
    node = walker.nextNode();
  }

  return sawText;
}

function unwrapBoldInFragment(fragment) {
  const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_ELEMENT);
  const elements = [];
  let node = walker.nextNode();

  while (node) {
    elements.push(node);
    node = walker.nextNode();
  }

  elements.reverse().forEach((element) => {
    if (element.style?.fontWeight) {
      element.style.fontWeight = "";
      if (element.tagName === "SPAN" && !element.getAttribute("style")) {
        element.replaceWith(...element.childNodes);
      }
    }
  });
}

function toggleBoldSelection() {
  const range = getActiveRange();
  if (!range || range.collapsed || !range.toString()) {
    updateSetting("bold", !loadSettings().bold);
    return;
  }

  if (!selectionLooksBold(range)) {
    applyStyleToSelection({ fontWeight: "700" });
    return;
  }

  const fragment = range.extractContents();
  unwrapBoldInFragment(fragment);
  const plainWrapper = document.createElement("span");
  plainWrapper.style.fontWeight = "400";
  plainWrapper.append(fragment);
  range.insertNode(plainWrapper);
  range.selectNodeContents(plainWrapper);

  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  savedRange = range.cloneRange();
  scheduleSave();
}

function removeVariationSelectorsFromSelection() {
  const range = getActiveRange();
  if (!range || range.collapsed || !range.toString()) {
    window.alert("请先选中要清理的文字。");
    editor.focus();
    return;
  }

  const fragment = range.extractContents();
  const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    node.nodeValue = node.nodeValue.replace(/[᠋᠌᠍᠏]/g, "");
    node = walker.nextNode();
  }

  range.insertNode(fragment);
  editor.focus();
  scheduleSave();
  renderUnicodeInspector();
}

function exportText() {
  const nativeSaveText = getNativeHandler("nativeSaveText");
  if (nativeSaveText) {
    nativeSaveText.postMessage(getPlainText());
    return;
  }

  const blob = new Blob([getPlainText()], { type: "text/plain;charset=utf-8" });
  const link = document.createElement("a");
  const date = new Date().toISOString().slice(0, 10);
  link.href = URL.createObjectURL(blob);
  link.download = `jowhon-temdeglel-${date}.txt`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 0);
}

function saveAsPdf() {
  editor.focus();
  const nativePrint = getNativeHandler("nativePrint");
  if (nativePrint) {
    nativePrint.postMessage({});
    return;
  }
  window.print();
}

function importText(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    loadTextDocument(reader.result);
  });
  reader.readAsText(file, "utf-8");
}

function loadTextDocument(text) {
  editor.textContent = String(text || "");
  normalizeEditorText();
  localStorage.setItem(CONTENT_KEY, editor.innerHTML);
  localStorage.setItem(STORAGE_KEY, getPlainText());
  renderUnicodeInspector();
  editor.focus();
}

function getSelectedSample() {
  const text = getPlainText();
  const { start, end } = getSelectionOffsets();
  if (start !== end) return text.slice(start, end);
  const left = Array.from(text.slice(0, start)).slice(-8).join("");
  const right = Array.from(text.slice(start)).slice(0, 8).join("");
  return left + right;
}

function codePointLabel(char) {
  return `U+${char.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`;
}

function describeChar(char) {
  const codePoint = char.codePointAt(0);
  if (CONTROL_NAMES.has(codePoint)) return CONTROL_NAMES.get(codePoint);
  if (codePoint >= 0x1800 && codePoint <= 0x18af) return [char, "Mongolian"];
  if (codePoint >= 0x11660 && codePoint <= 0x1167f) return [char, "Mongolian Supplement"];
  if (char === "\n") return ["LF", "Line Feed"];
  if (char === " ") return ["SP", "Space"];
  return [char, "Text"];
}

function renderUnicodeInspector() {
  const sample = Array.from(getSelectedSample()).slice(0, 24);
  unicodeList.replaceChildren();

  if (!sample.length) {
    const empty = document.createElement("div");
    empty.className = "unicode-row";
    empty.innerHTML = '<span class="unicode-char control">--</span><span class="unicode-code">U+0000</span><span class="unicode-name">Empty</span>';
    unicodeList.append(empty);
    return;
  }

  for (const char of sample) {
    const [display, name] = describeChar(char);
    const row = document.createElement("div");
    const charCell = document.createElement("span");
    const codeCell = document.createElement("span");
    const nameCell = document.createElement("span");

    row.className = "unicode-row";
    charCell.className = display === char ? "unicode-char" : "unicode-char control";
    codeCell.className = "unicode-code";
    nameCell.className = "unicode-name";

    charCell.textContent = display;
    codeCell.textContent = codePointLabel(char);
    nameCell.textContent = name;

    row.append(charCell, codeCell, nameCell);
    unicodeList.append(row);
  }
}

migrateLegacyStorage();
const savedContent = localStorage.getItem(CONTENT_KEY);
if (savedContent) {
  editor.innerHTML = savedContent;
} else {
  editor.textContent = localStorage.getItem(STORAGE_KEY) || "";
}
restoreSelectionOffsets(getPlainText().length);
if (normalizeEditorText()) {
  localStorage.setItem(CONTENT_KEY, editor.innerHTML);
  localStorage.setItem(STORAGE_KEY, getPlainText());
}
applySettings(loadSettings());
renderUnicodeInspector();

editor.addEventListener("compositionstart", () => {
  isComposing = true;
  compositionStatus.textContent = "输入中";
});

editor.addEventListener("compositionend", () => {
  isComposing = false;
  compositionStatus.textContent = "就绪";
  normalizeEditorText();
  scheduleSave();
});

editor.addEventListener("input", () => {
  if (!isComposing) {
    normalizeEditorText();
    scheduleSave();
  }
});

editor.addEventListener("paste", (event) => {
  event.preventDefault();
  const text = event.clipboardData?.getData("text/plain") || "";
  insertAtCursor(text);
});

editor.addEventListener("keyup", () => {
  saveEditorSelection();
  renderUnicodeInspector();
});
editor.addEventListener("mouseup", () => {
  saveEditorSelection();
  renderUnicodeInspector();
});
editor.addEventListener("focus", saveEditorSelection);

document.addEventListener("selectionchange", () => {
  const selection = window.getSelection();
  if (selection && selection.rangeCount > 0 && editorContainsNode(selection.getRangeAt(0).commonAncestorContainer)) {
    saveEditorSelection();
  }
});

document.querySelectorAll("[data-insert]").forEach((button) => {
  button.addEventListener("click", () => insertAtCursor(button.dataset.insert));
});
clearVariants.addEventListener("click", removeVariationSelectorsFromSelection);

window.receiveNativeText = loadTextDocument;

openFile.addEventListener("click", () => {
  const nativeOpenText = getNativeHandler("nativeOpenText");
  if (nativeOpenText) {
    nativeOpenText.postMessage({});
    return;
  }
  fileInput.click();
});
fileInput.addEventListener("change", () => {
  importText(fileInput.files?.[0]);
  fileInput.value = "";
});

downloadFile.addEventListener("click", exportText);
savePdf.addEventListener("click", saveAsPdf);

newNote.addEventListener("click", () => {
  if (getPlainText() && !window.confirm("清空当前文本？")) return;
  editor.textContent = "";
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(CONTENT_KEY);
  renderUnicodeInspector();
  editor.focus();
});

fontChoice.addEventListener("change", () => updateSetting("font", fontChoice.value));
verticalMode.addEventListener("click", () => updateSetting("direction", "vertical"));
horizontalMode.addEventListener("click", () => updateSetting("direction", "horizontal"));
uprightNumbers.addEventListener("change", () => {
  updateSetting("uprightNumbers", uprightNumbers.checked);
  if (uprightNumbers.checked && normalizeEditorText()) {
    scheduleSave();
  }
});
fontSize.addEventListener("input", () => {
  if (selectionHasText()) {
    applyStyleToSelection({ fontSize: `${fontSize.value}px` });
    fontSizeValue.textContent = fontSize.value;
  } else {
    updateSetting("fontSize", Number(fontSize.value));
  }
});
boldToggle.addEventListener("click", () => {
  toggleBoldSelection();
});
textColor.addEventListener("input", () => {
  if (selectionHasText()) {
    applyStyleToSelection({ color: textColor.value });
  } else {
    updateSetting("textColor", textColor.value);
  }
});
textColorButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const color = button.dataset.textColor;
    textColor.value = color;
    if (selectionHasText()) {
      applyStyleToSelection({ color });
      return;
    }
    updateSetting("textColor", color);
  });
});
backgroundButtons.forEach((button) => {
  button.addEventListener("click", () => updateSetting("background", button.dataset.background));
});

[boldToggle, clearVariants, ...document.querySelectorAll("[data-insert]"), ...textColorButtons].forEach((control) => {
  control.addEventListener("mousedown", (event) => {
    event.preventDefault();
    restoreEditorSelection();
  });
});
