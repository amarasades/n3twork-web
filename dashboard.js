"use strict";

const byId = id => document.getElementById(id);
let remote = false;
let heads = [];
let lastHeads = "";
let lastCheck = "";
let client;

function library() {
  const d = JSON.parse(localStorage.getItem("tabl3:v1") || '{"boards":{},"objs":{}}');
  if (!d?.boards || !d.objs) throw Error("Couldn’t load browser boards.");
  return d;
}
function notes() {
  const list = JSON.parse(localStorage.getItem("not3") || "[]");
  if (!Array.isArray(list)) throw Error("Couldn’t load browser notes.");
  return list;
}
function notify(text = "") {
  byId("notice").hidden = !text;
  byId("notice").textContent = text;
}
function saveBoards(data) {
  localStorage.setItem("tabl3:v1", JSON.stringify(data));
  if (!remote) render();
}
function updateConnection({ paired, url, text, access }) {
  const live = paired && text.startsWith("Last check");
  document.body.classList.toggle("connected", live);
  byId("state").textContent = paired ? (access?.role || "Paired device") : "This browser";
  byId("admin").hidden = access?.role !== "admin";
  if (byId("admin").hidden) {
    byId("devicePanel").hidden = true;
    byId("deviceList").replaceChildren();
    clearInvite();
  }
  if (remote) byId("import").hidden = !access || access.role === "viewer" || !!access.paused;
  byId("heading").textContent = access?.paused ? "Paused" : live ? "Connected" : paired ? "Paired" : "Local only";
  byId("hostSummary").textContent = paired ? url + " · " + text
    : "Work on this device or connect a laptop to sync your Tabl3 boards.";
  byId("sync").hidden = !paired;
  byId("netOpen").textContent = paired ? "Manage connection" : "Connect laptop";
  if (!paired || !access || access.paused) {
    heads = [];
    lastHeads = lastCheck = "";
    if (client && remote) render();
  }
}
function element(tag, label) {
  const el = document.createElement(tag);
  if (label !== undefined) el.textContent = label;
  return el;
}
function download(blob, name) {
  const link = element("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
function downloadLocal(row) {
  const note = row.type === "note";
  const json = note ? Not3File.stringify(row.data) : JSON.stringify(row.data, null, 2);
  download(new Blob([json], { type: "application/json" }),
    note ? Not3File.fileName(row.data.title) : row.id + ".tabl3.json");
}
function localRows() {
  const d = library();
  const boards = Object.entries(d.boards).filter(([id]) => client.idOK(id))
    .map(([id, meta]) => ({
      id, type: "board", name: meta.name, time: meta.updated,
      data: client.snapshot(d, id), href: "https://amarasades.github.io/tabl3/#" + id,
    }));
  const files = notes().filter(n => n && !n.trash && (n.title.trim() || n.body.trim()))
    .map(n => ({
      type: "note", name: n.title || n.body.slice(0, 60), time: n.time, data: n,
      href: "https://amarasades.github.io/Not3/#note=" + encodeURIComponent(n.id),
    }));
  return [...boards, ...files].sort((a, b) => b.time - a.time);
}
function fileRow(row) {
  const li = element("li");
  const entry = element(row.href ? "a" : "div");
  entry.className = "entry";
  if (row.href) entry.href = row.href;
  const image = element("img");
  image.alt = "";
  image.width = image.height = 34;
  image.src = row.type === "note" ? "note.svg" : "board.svg";
  const info = element("div");
  const title = row.name || "Untitled";
  const stamp = new Date(row.saved || row.time).toLocaleDateString();
  const kind = row.type === "note" ? "Not3" : "Tabl3";
  info.append(element("b", title), element("small", kind + " · " + stamp));
  entry.append(image, info);
  li.append(entry);
  const button = element("button", "Download");
  button.setAttribute("aria-label", "Download " + title);
  if (!remote) {
    button.onclick = () => downloadLocal(row);
  } else {
    li.className = "remote";
    const detail = [row.items + " items", row.portals + " portals", "Latest revision " + row.rev];
    if (row.files) detail.push(row.files + " external pictures");
    if (row.missing?.length) detail.push("Missing boards · " + row.missing.join(", "));
    li.append(element("p", detail.join(" · ")));
    const label = element("label", "Revision");
    const revision = element("input");
    revision.type = "number";
    revision.inputMode = "numeric";
    revision.min = 1;
    revision.max = revision.value = row.rev;
    revision.required = true;
    label.append(revision);
    li.append(label);
    button.onclick = async () => {
      if (!revision.reportValidity()) return;
      button.disabled = true;
      try {
        download(await client.revision(row.id, Number(revision.value)), row.id + ".tabl3.json");
        notify();
      } catch (error) { notify(error.message); }
      finally { button.disabled = false; }
    };
  }
  li.append(button);
  return li;
}

function render() {
  const paired = client.paired();
  byId("local").setAttribute("aria-pressed", String(!remote));
  byId("remote").setAttribute("aria-pressed", String(remote));
  byId("kind").hidden = remote;
  byId("reload").hidden = !remote || !paired;
  byId("import").textContent = remote ? "Upload board" : "Import file";
  const role = client.access();
  byId("import").hidden = remote && (!paired || !role || role.role === "viewer" || role.paused);
  byId("files").replaceChildren();
  byId("empty").hidden = false;
  byId("counts").textContent = "";
  if (remote && role?.paused) {
    byId("empty").textContent = "The server has paused board access.";
    return;
  }
  if (remote && !paired) {
    byId("empty").textContent = "Connect a laptop to see boards and download revisions.";
    return;
  }
  try {
    const source = remote ? heads : localRows();
    const q = byId("search").value.trim().toLowerCase();
    const kind = byId("kind").value;
    const rows = source.filter(row => (remote || !kind || row.type === kind) &&
      (row.name || "Untitled").toLowerCase().includes(q));
    byId("files").replaceChildren(...rows.map(fileRow));
    byId("counts").textContent = rows.length + (rows.length === 1 ? " file" : " files")
      + (remote && lastCheck ? " · Checked " + lastCheck : "");
    byId("empty").hidden = rows.length > 0;
    byId("empty").textContent = source.length ? "No files match this search."
      : remote ? (lastCheck ? "No boards on this laptop." : "Waiting for the laptop. Try Refresh.")
      : "Open Not3 or Tabl3 above, or import a .not3 or .tabl3.json file.";
  } catch {
    byId("empty").textContent = "Browser storage is unavailable or unreadable. Existing data was left alone.";
  }
}
function switchLibrary(laptop) {
  remote = laptop;
  byId("search").value = "";
  byId("kind").value = "";
  notify();
  render();
  if (remote) client.sync();
}
function clearInvite() {
  byId("generatedCode").value = "";
  byId("inviteBox").hidden = true;
}
async function loadDevices() {
  const panel = await client.listDevices();
  if (!panel.inviting) clearInvite();
  const items = panel.devices.map(d => {
    const row = element("li");
    row.append(element("span", d.label + (d.id === client.access()?.id ? " (this device)" : "")));
    if (d.role === "admin") {
      row.append(element("small", "Admin"));
      return row;
    }
    const select = element("select");
    select.setAttribute("aria-label", "Access for " + d.label);
    for (const role of ["viewer", "editor"]) select.add(new Option(role, role));
    select.value = d.role;
    select.onchange = () => {
      const role = select.value;
      select.value = d.role;
      if (confirm("Change " + d.label + " to " + role + "?")) runAdmin(() => client.changeDevice(d.id, role));
    };
    const remove = element("button", "Revoke");
    remove.onclick = () => {
      if (confirm("Revoke " + d.label + "? Saved copies remain on the device.")) {
        runAdmin(() => client.changeDevice(d.id, null));
      }
    };
    row.append(select, remove);
    return row;
  });
  byId("deviceList").replaceChildren(...items);
  byId("togglePause").textContent = panel.paused ? "Resume board access" : "Pause board access";
  byId("togglePause").onclick = () => {
    if (!panel.paused && !confirm("Pause all board transfers and cancel any invitation? Admins can resume access.")) return;
    runAdmin(async () => { await client.pause(!panel.paused); await client.sync(); });
  };
}
async function runAdmin(action) {
  byId("adminStatus").textContent = "";
  try {
    await action();
    await loadDevices();
  } catch (error) {
    byId("adminStatus").textContent = error.message;
  }
}
byId("manageDevices").onclick = () => {
  byId("devicePanel").hidden = false;
  byId("manageDevices").textContent = "Refresh";
  runAdmin(() => {});
};
byId("createInvite").onclick = () => runAdmin(async () => {
  if (!confirm("Issue a single-use invitation? Any earlier invitation will stop working.")) return;
  const grant = await client.invite(byId("grant").value);
  byId("generatedCode").value = grant.invitation;
  byId("inviteBox").hidden = false;
  setTimeout(() => {
    if (byId("generatedCode").value === grant.invitation) clearInvite();
  }, 300000);
});
byId("generatedCode").onclick = event => event.target.select();
byId("cancelInvite").onclick = () => runAdmin(async () => { await client.cancelInvite(); clearInvite(); });
client = window.createN3twork({
  load: library, save: saveBoards, hideMenu() {}, status: updateConnection,
  ready: () => !byId("import").disabled,
  heads(rows) {
    lastCheck = new Date().toLocaleTimeString();
    const key = JSON.stringify(rows);
    if (key !== lastHeads) {
      heads = rows;
      lastHeads = key;
      if (remote) render();
    } else if (remote) {
      byId("counts").textContent = byId("counts").textContent.split(" · ")[0] + " · Checked " + lastCheck;
    }
  },
});

async function importFile(file, laptop) {
  const source = await file.text();
  if (!laptop && !/\.tabl3\.json$/i.test(file.name)) {
    const parsed = Not3File.parse(source);
    const list = notes();
    list.unshift({ ...parsed, id: crypto.getRandomValues(new Uint32Array(4)).join("-"), pin: false });
    localStorage.setItem("not3", JSON.stringify(list));
    return "Note imported into this browser.";
  }
  const id = file.name.replace(/\.tabl3\.json$/i, "");
  if (!client.idOK(id) || id === file.name) throw Error("Choose a .tabl3.json board with a valid file name.");
  const board = JSON.parse(source);
  if (!client.checked(board) || new Set(board.items.map(o => o.id)).size !== board.items.length)
    throw Error("Choose a valid Tabl3 board.");
  if (laptop) {
    const base = heads.find(b => b.id === id)?.rev || 0;
    const prompt = base ? "Add a new revision of " + id + " on the laptop? Revision " + base + " stays available."
      : "Upload " + id + " to your paired laptop?";
    if (!confirm(prompt)) return "";
    await client.upload(id, board, base);
    return "Board uploaded to the laptop.";
  }
  const d = library();
  if (Object.hasOwn(d.boards, id)) throw Error("That board exists. Rename the file to import a separate copy.");
  if (client.paired() && client.access()?.role !== "viewer" && !confirm("Import this board and sync it to the paired laptop?")) return "";
  d.boards[id] = { name: board.name, created: board.created || Date.now(), updated: Date.now() };
  d.objs[id] = Object.fromEntries(board.items.map(o => [o.id, o]));
  saveBoards(d);
  return "Board imported into this browser.";
}
byId("local").onclick = () => switchLibrary(false);
byId("remote").onclick = () => switchLibrary(true);
byId("search").oninput = byId("kind").onchange = render;
byId("reload").onclick = byId("sync").onclick = () => client.sync();
byId("import").onclick = () => byId("pick").click();
byId("pick").onchange = async event => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  byId("import").disabled = true;
  try {
    notify(await importFile(file, remote));
    byId("search").value = byId("kind").value = "";
    render();
  } catch (error) { notify(error.message); }
  finally { byId("import").disabled = false; }
  client.sync();
};
window.addEventListener("pageshow", render);
window.addEventListener("storage", event => {
  if (event.key === "tabl3:n3twork") location.reload();
  else if (!remote) render();
});
render();
client.sync();
