// Not3 v1 is one UTF-8 JSON note. Only portable fields cross the file boundary.
const Not3File = (() => {
  const tags = ["Project", "Ideas", "Personal", "Work", "Design", "General"];

  function parse(source) {
    let data;
    try {
      data = JSON.parse(source.replace(/^\uFEFF/, ""));
    } catch {
      throw new Error("Couldn’t read this .not3 file.");
    }
    if (data?.format !== "not3") throw new Error("Choose a Not3 note.");
    if (data.version !== 1) throw new Error("Unsupported Not3 file version.");
    const { title, body, tag = "General", updatedAt } = data;
    if (typeof title !== "string" || typeof body !== "string" ||
        typeof tag !== "string" || !tags.includes(tag)) {
      throw new Error("Invalid Not3 title, body or tag.");
    }
    if (!title.trim() && !body.trim()) throw new Error("This note is empty.");
    if (updatedAt !== undefined &&
        (typeof updatedAt !== "string" || !Number.isFinite(Date.parse(updatedAt)))) {
      throw new Error("Invalid Not3 edit time.");
    }
    return { title, body, tag, time: updatedAt === undefined ? Date.now() : Date.parse(updatedAt) };
  }

  function stringify({ title, body, tag, time }) {
    const data = {
      format: "not3", version: 1, title, body, tag,
      updatedAt: new Date(time).toISOString(),
    };
    return JSON.stringify(data, null, 2) + "\n";
  }

  function fileName(title) {
    const cleaned = title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, " ").trim()
      .replace(/\.not3$/i, "").replace(/\s+/g, " ");
    const name = Array.from(cleaned).slice(0, 60).join("").replace(/[. ]+$/, "") || "Untitled";
    const reserved = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i;
    return (reserved.test(name) ? "_" : "") + name + ".not3";
  }

  return { parse, stringify, fileName };
})();

if (typeof module !== "undefined") module.exports = Not3File;
