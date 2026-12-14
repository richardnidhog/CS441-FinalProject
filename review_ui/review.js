"use strict";

const el = id => document.getElementById(id);
const fields = ["title", "date", "start_time", "location", "admission_description"];
function updateMode() {
  const online = el("mode").value === "vlm";
  el("privacy").hidden = !online;
  document.querySelector(".local").hidden = online;
}
el("mode").onchange = updateMode;
updateMode();
const viewport = el("viewport");
let pending, scan, confirmed;
let scale = 1;

function show(id) {
  for (const section of document.querySelectorAll("main > section")) {
    section.hidden = section.id !== id;
  }
  el(id).querySelector("h1,h2").focus();
  window.scrollTo(0, 0);
}

function discard() {
  pending?.abort();
  pending = scan = confirmed = null;
  resetExport();
  el("preview").removeAttribute("src");
  el("eventForm").reset();
  el("title").setCustomValidity("");
  el("file").value = "";
  el("mode").value = "ocr";
  updateMode();
  for (const id of ["ocr", "summary", "filename", "photoDate", "finalTitle", "copied",
                    "busyName", "error", "scopeTitle", "reason", "hints"]) {
    el(id).replaceChildren();
  }
  el("eventForm").querySelectorAll(".field small").forEach(note => note.remove());
  el("error").hidden = true;
  show("home");
}

function error(message) {
  el("error").textContent = message;
  el("error").hidden = false;
}

async function read(file) {
  if (!file || pending || scan) return;
  if (!file.size || file.size > 20 * 1024 * 1024) return error("Choose an image between 1 byte and 20 MB.");
  const request = new AbortController();
  pending = request;
  el("busyName").textContent = file.name;
  show("busy");
  try {
    const headers = {"X-FlyerSnap": "scan"};
    if (el("mode").value === "vlm") headers["X-FlyerSnap-Mode"] = "vlm";
    const response = await fetch("/scan", {method: "POST", headers, body: file, signal: request.signal});
    const result = await response.json();
    if (pending !== request) return;
    if (!response.ok) throw new Error(result.error);
    el("preview").src = "data:image/jpeg;base64," + result.preview;
    await el("preview").decode();
    if (pending !== request) return;
    scan = result;
    pending = null;
    el("filename").textContent = file.name;
    el("admissionRow").hidden = result.prediction.mode !== "vlm";
    el("photoDate").textContent = el("admissionRow").hidden ? "Local OCR" : "OpenAI vision";
    el("engine").value = result.lines.rapid.length ? "rapid" : "tess";
    renderLines();
    describeScope();
    fill(true);
    show("review");
    showText(false);
    fit();
  } catch (err) {
    if (request.signal.aborted) return;
    discard();
    error(err instanceof TypeError ? "Check that the local scanner is running and try again." : err.message);
  }
}

el("helpButton").onclick = () => el("info").showModal();
document.querySelectorAll(".cancel").forEach(button => button.onclick = discard);
el("pick").onclick = () => el("file").click();
el("file").onchange = event => {
  read(event.target.files[0]);
  event.target.value = "";
};
for (const event of ["dragover", "drop"]) window.addEventListener(event, e => e.preventDefault());
el("drop").ondragover = () => el("drop").classList.add("drag");
el("drop").ondragleave = () => el("drop").classList.remove("drag");
el("drop").ondrop = e => {
  el("drop").classList.remove("drag");
  if (e.dataTransfer.files.length !== 1) return error("Drop one flyer at a time.");
  read(e.dataTransfer.files[0]);
};

el("sample").onclick = async () => {
  const poster = document.querySelector(".front");
  try {
    await poster.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1440;
    canvas.height = 1872;
    canvas.getContext("2d").drawImage(poster, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error();
    read(new File([blob], "Jazz Night.png", {type: "image/png"}));
  } catch {
    error("Could not load the sample flyer. Try choosing an image.");
  }
};

function resize() {
  if (!scan || !viewport.clientWidth) return;
  const image = el("preview");
  const width = Math.min(viewport.clientWidth - 28,
    (viewport.clientHeight - 28) * image.naturalWidth / image.naturalHeight);
  el("pictureBox").style.width = width * scale + "px";
  el("minus").disabled = scale <= 1;
  el("plus").disabled = scale >= 4;
}

function zoom(value, x = 0.5, y = 0.5) {
  scale = Math.max(1, Math.min(value, 4));
  resize();
  const image = el("pictureBox").getBoundingClientRect();
  const view = viewport.getBoundingClientRect();
  viewport.scrollBy(image.left - view.left + x * image.width - view.width / 2,
                    image.top - view.top + y * image.height - view.height / 2);
}

function fit() {
  el("highlight").hidden = true;
  zoom(1);
}

window.addEventListener("resize", resize);
el("fit").onclick = fit;
el("minus").onclick = () => zoom(scale - 0.5);
el("plus").onclick = () => zoom(scale + 0.5);

function showText(text) {
  el("textTab").setAttribute("aria-pressed", String(text));
  el("flyerTab").setAttribute("aria-pressed", String(!text));
  el("transcript").hidden = !text;
  viewport.hidden = el("zoom").hidden = text;
  if (!text) resize();
}

function locate(line) {
  showText(false);
  const highlight = el("highlight");
  Object.assign(highlight.style, {left: line.x * 100 + "%", top: line.y * 100 + "%",
    width: line.w * 100 + "%", height: line.h * 100 + "%"});
  highlight.hidden = false;
  zoom(Math.min(2, 0.9 / line.w), line.x + line.w / 2, line.y + line.h / 2);
  viewport.focus({preventScroll: true});
}

function renderLines() {
  const lines = scan.lines[el("engine").value];
  const list = el("ocr");
  list.replaceChildren();
  if (!lines.length) list.textContent = "No readable lines. Check the other source or use the flyer.";
  for (const line of lines) {
    const button = document.createElement("button");
    button.textContent = line.text;
    button.onclick = () => locate(line);
    list.append(button);
  }
}

el("engine").onchange = renderLines;
el("flyerTab").onclick = () => showText(false);
el("textTab").onclick = () => showText(true);

function describeScope() {
  const {status, reason} = scan.prediction;
  const warnings = {
    needs_selection: ["Several schedules detected", "Choose one session and check its date, time and venue together."],
    out_of_scope: ["This may be a service or notice", "Cancel unless you can identify a specific event."],
    uncertain: ["Is this one event?", "Check the flyer before using these suggestions."],
    by_appointment: ["By appointment", "Keep the sessions together as one event. Leave unlisted dates and times blank."]
  };
  const warning = warnings[reason] || warnings[status];
  el("scope").hidden = !warning;
  el("scopeTitle").textContent = warning?.[0] || "";
  el("reason").textContent = warning?.[1] || "";
  el("overrideRow").hidden = status === "single_event";
  el("override").required = status !== "single_event";
}

function suggestion(key) {
  const value = scan.prediction.fields[key];
  return !value || value === "none" ? "" : value;
}

function fill(restore) {
  for (const key of fields) {
    el(key).value = restore ? suggestion(key) : "";
  }
  checkFields();
}

function current() {
  return Object.fromEntries(fields.map(key => [key, el(key).value.trim()]));
}

function checkFields() {
  const draft = current();
  el("title").setCustomValidity(draft.title ? "" : "Enter the event title.");
  el("override").checked = el("incomplete").checked = false;
  for (const key of fields) {
    const parent = el(key).parentElement;
    parent.classList.toggle("missing", !draft[key] && key !== "admission_description");
    let note = parent.querySelector("small");
    if (!note) {
      note = document.createElement("small");
      parent.append(note);
    }
    const original = suggestion(key);
    note.hidden = draft[key] === original;
    note.textContent = "Original suggestion · " + (original || "Blank");
  }
  const missing = [];
  if (!draft.date) missing.push("date");
  if (!draft.start_time) missing.push("start time");
  if (!draft.location) missing.push("venue");
  el("incompleteRow").hidden = !missing.length;
  el("incomplete").required = Boolean(missing.length);
  const hints = [];
  if (missing.length) hints.push("Missing " + missing.join(", ") + ".");
  const text = Object.values(scan.lines).flat().map(line => line.text).join("\n");
  if (scan.prediction.year_inferred && draft.date && draft.date === suggestion("date")) {
    hints.push("Inferred year needs review. Check the date against the flyer.");
  }
  const compact = value => value.toLowerCase().replace(/\W/g, "");
  const room = /\b(?:room|rm)\.?\s*([a-z]?\d+\w*)/i.exec(text);
  if (draft.location && compact(draft.title) && compact(draft.location) === compact(draft.title)) {
    hints.push("The venue looks like the title. Check where the event takes place.");
  } else if (draft.location && room && !compact(draft.location).includes(compact(room[1]))) {
    hints.push("Check whether " + room[0] + " belongs in the venue.");
  } else if (draft.location && !/\d|online|zoom|virtual/i.test(draft.location)) {
    hints.push("Check the flyer for a room or street number.");
  }
  el("hints").textContent = hints.join(" ");
}

fields.forEach(key => el(key).addEventListener("input", checkFields));
el("restore").onclick = () => fill(true);
el("clear").onclick = () => {
  fill(false);
  el("title").focus();
};

function details(record) {
  return [
    ["Date", record.date || "Unspecified"],
    ["Start time", record.start_time || "Unspecified"],
    ["Venue", record.location || "Unspecified"],
    ...(record.admission_description ? [["Admission", record.admission_description]] : [])
  ];
}

el("eventForm").onsubmit = event => {
  event.preventDefault();
  confirmed = current();
  resetExport();
  el("finalTitle").textContent = confirmed.title;
  el("summary").replaceChildren();
  for (const [label, value] of details(confirmed)) {
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    el("summary").append(term, description);
  }
  show("done");
};

el("edit").onclick = () => {
  confirmed = null;
  resetExport();
  el("copied").textContent = "";
  show("review");
  resize();
};
el("copyButton").onclick = async () => {
  const record = confirmed;
  const lines = details(record).map(([key, value]) => key + ": " + value);
  try {
    await navigator.clipboard.writeText([record.title, ...lines].join("\n"));
    if (record === confirmed) el("copied").textContent = "Details copied.";
  } catch {
    if (record === confirmed) el("copied").textContent = "Select the details above to copy them manually.";
  }
};

const zones = ["America/Chicago", "America/Indiana/Indianapolis", "America/New_York",
  "America/Denver", "America/Los_Angeles", "UTC"];
for (const name of new Set([...zones, ...(Intl.supportedValuesOf?.("timeZone") || [])])) {
  el("zone").add(new Option(name.replaceAll("_", " "), name));
}
let uid;

function resetExport() {
  uid = confirmed ? crypto.randomUUID() : null;
  el("blocked").hidden = flyerCalendar.complete(confirmed);
  el("options").hidden = !el("blocked").hidden;
  el("zone").value = "";
  chooseZone();
}

function chooseZone() {
  const zone = el("zone").value;
  const choices = flyerCalendar.starts(confirmed, zone);
  el("repeat").hidden = choices.length < 2;
  el("occurrence").replaceChildren(new Option("Select an occurrence", ""));
  for (const [i, ms] of choices.entries()) {
    const label = (i ? "Second" : "First") + " · " + new Date(ms).toISOString().slice(11, 16) + " UTC";
    el("occurrence").add(new Option(label, String(ms)));
  }
  if (choices.length === 1) el("occurrence").selectedIndex = 1;
  el("clockHint").textContent = zone && !choices.length
    ? "This local time does not exist in the selected zone. Check the clock change or edit the start."
    : "The file includes the start time only. Set an end time in your calendar if needed.";
  invalidate();
}

function invalidate() {
  el("verified").checked = false;
  el("verified").disabled = !el("occurrence").value;
  el("download").disabled = true;
}
el("zone").onchange = chooseZone;
el("occurrence").onchange = invalidate;
el("verified").onchange = () => {
  el("download").disabled = !el("verified").checked || el("verified").disabled;
};
el("download").onclick = () => {
  if (!confirmed || !el("occurrence").value || el("download").disabled) return;
  const data = flyerCalendar.build(confirmed, el("zone").value, Number(el("occurrence").value),
    el("verified").checked, uid);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([data], {type: "text/calendar;charset=utf-8"}));
  link.download = "FlyerSnap-" + confirmed.date + ".ics";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};
