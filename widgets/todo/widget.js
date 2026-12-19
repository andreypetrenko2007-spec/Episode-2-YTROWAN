// To-do: open tasks from the Notion database "To-do", in the red angel style. A bone psalter page holds the count; Done ticks a task off.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, design: "serif", color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: ["#2E0608", "#0E0304"] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);

// The palette of the red angel wallpaper: blood red ground, bone ink and paper, a red accent, a deep red band on the page.
const GROUND = "#1C0405", PAPER = "#F2E6DC", GRAY = "#F2E6DCB3", MUTED = "#F2E6DC8C", RED = "#E8352A", BAND = "#A3101A", WELL = "#F2E6DC1F", DARK = "#1C0405B3";
const { t, second, round, quiet, main, root } = system({ ground: GROUND, well: WELL, ink: PAPER, gray: GRAY, accent: RED, muted: MUTED });
// The Orthodox cross: beam, title bar, main bar and the footrest, its left end higher.
const CROSS = [["M", 0.42, 0], ["L", 0.58, 0], ["L", 0.58, 1], ["L", 0.42, 1], ["Z"], ["M", 0.24, 0.12], ["L", 0.76, 0.12], ["L", 0.76, 0.2], ["L", 0.24, 0.2], ["Z"],
  ["M", 0, 0.3], ["L", 1, 0.3], ["L", 1, 0.39], ["L", 0, 0.39], ["Z"], ["M", 0.18, 0.62], ["L", 0.82, 0.74], ["L", 0.82, 0.83], ["L", 0.18, 0.71], ["Z"]];
const cross = (h, fill = RED) => Path({ d: CROSS, width: Math.round(h * 0.62), height: h, fill, label: "Orthodox cross" });
// The saved view "Open" of the Notion database "To-do": tasks that are not Done or Archived, by due date.
const VIEW = "view://43b7338b-cb02-81c2-9692-000c64d69671";
const EVERY = 30, LATE = (EVERY - 1) * 60000, KEEP = 20, LEFT = { maxWidth: "infinity", frameAlign: "leading" }, P = { privacy: true };
const str = v => (typeof v === "string" ? v.trim() : ""), PAGE = /^https:\/\/app\.notion\.com\/p\/([0-9a-f]{32})(\?[^\\\s]*)?$/;
// Another shape throws: an empty list would say "All done".
const rowsOf = ({ data: d }) => { if (!d || !Array.isArray(d.results)) throw new Error("notion-query-data-sources gave another shape");
  return d.results.filter(x => x && PAGE.test(x.url || "") && !/^(done|archived)$/i.test(str(x.Status))).map(x => { const m = PAGE.exec(x.url);
    return { id: m[1], name: str(x["Task name"]) || "Untitled", due: str(x["date:Due:start"]), timed: x["date:Due:is_datetime"] === 1, open: "https://app.notion.com/p/" + m[1] }; }); };

widget = {
  layout: 2,
  initialState: { tasks: [], more: false, at: 0, armed: null }, refreshMinutes: EVERY,
  leftOut: { small: ["refresh", "done"] },
  async load(ctx) {
    const r = await connector.call("notion-query-data-sources", { data: { mode: "view", view_url: VIEW, page_size: 40, filter_properties: ["Task name", "Status", "Due"] } }), all = rowsOf(r);
    ctx.state.tasks = all.slice(0, KEEP); ctx.state.more = all.length > KEEP || !!r.data.has_more; ctx.state.at = ctx.now;
  },
  timeline(ctx) { return [ctx.state.armed?.until, ctx.loadError && ctx.state.at + LATE + 1000, new Date(ctx.now).setHours(24, 0, 1)].filter(x => x > ctx.now).sort((x, y) => x - y).map(at => ({ at, state: { armed: null } })); },
  actions: {
    async refresh(ctx) { await widget.load(ctx); },
    // The first call can send nothing and throw with confirm: true: then the same button says "Tap again".
    async done(ctx, a) { const s = ctx.state;
      if (!s.tasks.some(x => x.id === a.id)) return;
      try { await connector.call("notion-update-page", { page_id: a.id, command: "update_properties", properties: { Status: "Done" } }); }
      catch (e) { if (!e.confirm) throw e; s.armed = { id: a.id, until: ctx.now + 20000 }; return; }
      s.tasks = s.tasks.filter(x => x.id !== a.id); s.armed = null;
      if (s.more) await widget.load(ctx).catch(() => {});
    },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, s = ctx.state, small = f === "small", medium = f === "medium", wide = f === "extraWide", today = dayOf(ctx.now, ctx.timeZone), loc = ctx.locale;
    const left = x => dayOf(x.due, ctx.timeZone) - today;
    // Late by up to 2 weeks first, then by date, then no date, then long overdue.
    const rank = x => { const n = left(x); return isNaN(n) ? 1e6 : n < -14 ? 2e6 + n : n; };
    const list = [...s.tasks].sort((x, y) => rank(x) - rank(y)), n = list.length + (s.more ? "+" : "");
    const again = o => round("arrow-clockwise", "Refresh", "refresh", {}, o);
    const clock = formatOf(loc, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone });
    const when = x => { const k = left(x), at = x.timed ? " " + clock.format(new Date(x.due)) : "";
      return isNaN(k) ? "No date" : k < 0 ? count(-k, "day") + " late" : k === 0 ? "Today" + at : k === 1 ? "Tomorrow" + at : sayDay(today + k, loc, k < 7 ? { weekday: "short" } : { month: "short", day: "numeric" }) + at; };
    // The psalter page: a deep red band, the count in big dark figures, a word under it.
    const page = (num, word, o = {}) => VStack({ spacing: 0, width: 72, background: PAPER, cornerRadius: 12, ...o }, Rectangle({ fill: BAND, height: 8 }),
      Text(String(num), { font: 34, weight: "bold", design: "serif", color: GROUND, height: 44, lineLimit: 1, minScale: 0.7, contentTransition: "numericText", accentable: true, padding: { horizontal: 6 } }),
      HStack({ spacing: 4, height: 22, padding: { bottom: 4 } }, cross(13, BAND), Text(word, { font: 15, design: "serif", italic: true, color: DARK, lineLimit: 1 })));
    if (!list.length) { const [big, note] = s.more || (ctx.loadError && ctx.now - s.at > LATE) ? ["Not loaded", "To-do"] : !s.at ? ["One moment", "To-do"] : ["All done", "No open tasks"];
      return VStack({ ...root, align: "leading", spacing: 0 }, HStack({ align: "top", ...LEFT }, page(s.at && !s.more ? 0 : "–", "to do"), Spacer({ minLength: 0 }), again({ frameAlign: "topTrailing" })), Spacer({ minLength: 0 }),
        VStack({ align: "leading", spacing: 2 }, second(note, 15), t(big, small ? 17 : 28, "bold", { minScale: 0.8 }))); }
    const xl = f === "extraLarge", two = medium && list.every(x => x.name.length < 30), size = small || (medium && !two) ? 15 : 13;
    const due = (x, o) => t(when(x), size, "regular", { ...P, color: left(x) < 0 ? RED : GRAY, ...o });
    const armed = x => s.armed?.id === x.id && s.armed.until > ctx.now;
    const key = x => { const word = armed(x) ? "Tap again" : "Done";
      // From large on a Toggle: a Button on each row runs the iPhone out of memory.
      if (!small && !medium) return Toggle({ isOn: false, style: "check", action: "done", args: { id: x.id }, font: 17, width: 108, height: 44, frameAlign: "trailing", padding: { trailing: 4 } }, t(word, size, "semibold"));
      return (armed(x) ? main : quiet)(word, "done", { id: x.id }, { width: 104, height: 36, padding: 0, font: size }); };
    const title = (x, o) => t(x.name, size, "semibold", { ...P, lineLimit: 2, textAlign: "leading", ...LEFT, ...o });
    const words = (x, height) => Link(x.open, VStack({ align: "leading", spacing: medium ? 6 : 4, height, ...LEFT }, title(x), due(x, { minScale: 0.75 })));
    // The page beside the list takes 88 pt in medium; extraLarge and extraWide hold the page and the split above or beside.
    const room = ctx.height - (xl ? 156 : 64), h = small || (medium && !two) ? room : Math.min(96, Math.floor(room / Math.min(xl ? 5 : two ? 2 : 4, list.length)));
    const row = x => small ? VStack({ align: "leading", spacing: 4, height: h, padding: { bottom: 4 }, ...LEFT }, title(x, { lineLimit: 3, padding: { trailing: 4 } }), Spacer({ minLength: 0 }), due(x, LEFT))
      : HStack({ spacing: 12, align: medium ? "bottom" : "center" }, words(x, h), key(x));
    const pages = List({ id: "tasks", spacing: 0, padding: { leading: 4 } }, Header({ height: 32, padding: { trailing: small ? 0 : 36 } }, HStack({ spacing: 8, ...LEFT }, medium ? null : cross(small || two ? 15 : 17), t(small ? n + " to do" : medium ? "Next up" : count(n, "open task"), small || medium || two ? 15 : 17, "semibold", { contentTransition: "numericText", accentable: !medium, ...LEFT }))), list.map(row));
    const all = ZStack({ align: "topTrailing", ...FULL }, pages, small ? null : again({ width: 36, padding: { trailing: 4 }, frameAlign: "trailing" }));
    if (small || f === "large") return VStack({ ...root, padding: 0 }, all);
    if (medium) return HStack({ ...root, padding: 0, align: "top", spacing: 16, frameAlign: "topLeading" }, page(n, "to do", { fixedSize: true }), ZStack({ ...FULL }, all));
    // How the tasks spread over late, today and later, beside the page.
    const split = [["Late", k => k < 0], ["Today", k => k === 0], ["Later", k => !(k <= 0)]].map(([word, test], i) => { const k = list.filter(x => test(left(x))).length;
      return VStack({ align: "leading", spacing: 2, ...LEFT }, second(word, 15), t(k + (s.more ? "+" : ""), 28, "bold", { color: !i && k ? RED : PAPER, ...P })); });
    const top = HStack({ align: "center", spacing: 16, height: 80, ...LEFT }, page(n, "to do", { cornerRadius: "concentric", padding: { top: 3, leading: 3 } }), HStack({ spacing: 8, ...LEFT }, split));
    if (wide) return HStack({ ...root, padding: 0, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 0, ...FULL }, top, Spacer({ minLength: 0 })), all);
    return VStack({ ...root, padding: 0, spacing: 12 }, top, all);
  },
  lockScreen: {
    circular: ctx => VStack({ spacing: 2 }, cross(17, "#FFFFFF"), Text(String(ctx.state.at ? ctx.state.tasks.length + (ctx.state.more ? "+" : "") : "–"), { font: 20, weight: "semibold", design: "serif", lineLimit: 1, minScale: 0.6 })),
    rectangular: ctx => { const s = ctx.state, x = s.tasks[0];
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, HStack({ spacing: 4 }, cross(13, "#FFFFFF"), Text(s.at ? s.tasks.length + (s.more ? "+" : "") + " to do" : "To-do", { font: 15, weight: "semibold", design: "serif", lineLimit: 1 })),
        Text(x ? x.name : s.at ? "All done" : "Not loaded yet", { font: 15, design: "serif", lineLimit: 2, privacy: true })); },
    inline: ctx => Text("☦ " + (ctx.state.at ? count(ctx.state.tasks.length + (ctx.state.more ? "+" : ""), "task") + " to do" : "To-do"), { design: "serif", lineLimit: 1 }),
  },
};
