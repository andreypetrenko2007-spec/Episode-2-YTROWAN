// Calendar: the next events from Google Calendar, in the red angel style. A bone calendar page holds today's date.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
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

// The palette of the red angel wallpaper: blood red ground, bone ink and paper, a red accent, a deep red band on the page.
const GROUND = "#1C0405", PAPER = "#F2E6DC", GRAY = "#F2E6DCB3", MUTED = "#F2E6DC8C", RED = "#E8352A", BAND = "#A3101A", WELL = "#F2E6DC1F", TRACK = "#F2E6DC33", DARK = "#1C0405B3";
const { t, second, hero, round, root: base } = system({ ground: GROUND, well: WELL, ink: PAPER, gray: GRAY, accent: RED, muted: MUTED });
const EVERY = 30, LATE = (EVERY - 1) * 60000, TEN = 600000, HOUR = 3600000, KEEP = 30, LEFT = { maxWidth: "infinity", frameAlign: "leading" }, P = { privacy: true };
const EVENT = /^https:\/\/www\.google\.com\/calendar\/event\?/, safe = u => (EVENT.test(u) && !/[\\\s]/.test(u) ? String(u) : "");
const isoDay = day => new Date(day * DAY).toISOString().slice(0, 10);
// With no event Google leaves the list out. Another shape is a failure. Only events of the kind "default"; all-day events stay, marked.
const rowsOf = ({ data: d }) => { if (d && d.timeZone && d.events === undefined && !d.nextPageToken) return [];
  if (!d || !Array.isArray(d.events)) throw new Error("list_events gave another shape");
  return d.events.filter(e => e && e.status !== "cancelled" && /^default$/i.test(e.eventType || "default") && !e.attendees?.some?.(p => p?.self && p.responseStatus === "declined")).map(e => {
    const all = !e.start?.dateTime && /^\d{4}-\d{2}-\d{2}$/.test(e.start?.date || ""), a = all ? Date.parse(e.start.date + "T00:00:00") : Date.parse(e.start?.dateTime);
    const b = all ? (/^\d{4}-\d{2}-\d{2}$/.test(e.end?.date || "") ? Date.parse(e.end.date + "T00:00:00") : a + DAY) : Date.parse(e.end?.dateTime);
    return { title: String(e.summary || "Busy"), a, b, all, open: safe(e.htmlLink) }; }).filter(e => e.b > e.a).sort((x, y) => x.a - y.a); };
// The one under way stays. The next takes its place 10 min before it begins, but not in the first 10 min of the one under way.
const pick = (list, now) => { const timed = list.filter(e => !e.all), on = timed.findLast(e => e.a <= now && e.b > now), next = timed.find(e => e.a > now);
  return (on && !(next && next.a - now <= TEN && now - on.a >= TEN) ? on : next) ?? list.find(e => e.b > now); };

widget = {
  layout: 2,
  initialState: { events: [], more: false, at: 0, week: null }, refreshMinutes: EVERY,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const today = dayOf(ctx.now, ctx.timeZone);
    const r = await connector.call("list_events", { calendarId: "primary", startTime: isoDay(today) + "T00:00:00", endTime: isoDay(today + 8) + "T00:00:00", timeZone: ctx.timeZone, orderBy: "startTime", pageSize: 40 });
    const all = rowsOf(r), ahead = all.filter(e => e.b > ctx.now), n = Array(7).fill(0);
    for (const e of all) { const i = Math.max(today, dayOf(e.a, ctx.timeZone)) - today; if (i >= 0 && i < 7) n[i]++; }
    ctx.state.events = ahead.slice(0, KEEP); ctx.state.more = ahead.length > KEEP || !!r.data?.nextPageToken; ctx.state.week = { from: today, n }; ctx.state.at = ctx.now;
  },
  timeline(ctx) { const at = ctx.state.events.filter(e => e.b > ctx.now && !e.all).slice(0, 4).flatMap(e => [e.a - HOUR, e.a - TEN, e.a, e.a + TEN, e.b]);
    return [...new Set([...at, new Date(ctx.now).setHours(24, 0, 1), ctx.loadError ? ctx.state.at + LATE + 1000 : 0])].filter(x => x > ctx.now).sort((x, y) => x - y).slice(0, 24).map(at => ({ at, state: {} })); },
  relevantNow(ctx) { return ctx.state.events.some(e => !e.all && ctx.now >= e.a - TEN && ctx.now < e.a + TEN); },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, s = ctx.state, now = ctx.now, loc = ctx.locale, small = f === "small", day = x => dayOf(x, ctx.timeZone), today = day(now), it = pick(s.events, now);
    const again = round("arrow-clockwise", "Refresh", "refresh", {}, { frameAlign: "trailing" });
    // The calendar page: a deep red band with the weekday, the day in big dark digits, the month under it.
    const page = (d, w, num) => VStack({ spacing: 0, width: w, background: PAPER, cornerRadius: 12 },
      Text(sayDay(d, loc, { weekday: "short" }), { font: 15, weight: "semibold", color: PAPER, background: BAND, maxWidth: "infinity", height: 22, lineLimit: 1 }),
      Text(sayDay(d, loc, { day: "numeric" }), { font: num, weight: "bold", color: GROUND, height: Math.ceil(num * 1.25), lineLimit: 1 }),
      Text(sayDay(d, loc, { month: "short" }), { font: 15, color: DARK, height: 22, padding: { bottom: 4 }, lineLimit: 1 }));
    // This week: a red candle for each day, its height the number of events.
    const count = i => (s.week && today - s.week.from + i >= 0 && today - s.week.from + i < 7 ? s.week.n[today - s.week.from + i] : 0);
    const strip = H => { const top = Math.max(1, ...Array.from({ length: 7 }, (_, i) => count(i)));
      return HStack({ spacing: 0, maxWidth: "infinity", height: H + 66 }, Array.from({ length: 7 }, (_, i) => { const n = count(i);
        return [i ? Spacer({ minLength: 0 }) : null, VStack({ spacing: 4, width: 36, height: H + 66, background: i ? null : WELL, cornerRadius: 10 },
          second(sayDay(today + i, loc, { weekday: "short" }), 13, { fixedSize: true }), t(sayDay(today + i, loc, { day: "numeric" }), 15, "semibold"),
          ZStack({ align: "bottom", height: H, width: 12 }, Capsule({ fill: n ? RED : TRACK, width: 10, height: Math.max(10, n / top * H), ...P })),
          t(n, 13, "semibold", { color: n ? PAPER : MUTED, monospacedDigit: true, ...P }))]; })); };
    if (!it) { const [big, note] = s.more || (ctx.loadError && now - s.at > LATE) ? ["Not loaded", "Calendar"] : !s.at ? ["One moment", "Calendar"] : ["Week is clear", "No events"];
      if (small) return VStack({ ...base, align: "leading", spacing: 0 }, page(today, 56, 28), Spacer({ minLength: 0 }), hero(note, big, 17, { weight: "semibold", minScale: 0.8 }));
      const head = HStack({ align: "top", spacing: 16, ...LEFT }, page(today, 72, 34), VStack({ align: "leading", spacing: 0, height: 87, ...LEFT }, Spacer({ minLength: 0 }), hero(note, big, 28, { weight: "semibold", minScale: 0.8 })), again);
      if (f === "medium") return VStack({ ...base, align: "leading", spacing: 0 }, head, Spacer({ minLength: 0 }));
      return VStack({ ...base, align: "leading", spacing: 16 }, head, strip(ctx.height - 40 - 87 - 16 - 66)); }
    const clock = formatOf(loc, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone }), hm = x => clock.format(new Date(x));
    const span = e => (day(e.a) === day(e.b) ? clock.formatRange(new Date(e.a), new Date(e.b)) : hm(e.a)), soon = !it.all && it.a > now && it.a - now <= HOUR;
    const on = e => Math.max(today, day(e.a)), dayWord = e => (on(e) === today ? "Today" : on(e) === today + 1 ? "Tomorrow" : sayDay(on(e), loc, { weekday: "short" }));
    const when = (e, short) => (short === "day" ? dayWord(e) + " · " : "") + (e.all ? "All day" : e.a <= now ? "Until " + hm(e.b) : short ? hm(e.a) : span(e));
    const whenLine = (e, size, short) => (e === it && soon ? HStack({ spacing: 4, ...LEFT }, t("In", size, "regular", { color: RED, fixedSize: true, ...P }),
      Text({ date: e.a, style: "timer" }, { font: size, color: RED, lineLimit: 1, monospacedDigit: true, ...P })) : t(when(e, short), size, "regular", { color: e === it && !e.all ? RED : GRAY, ...P }));
    const link = (e, kid) => (e.open ? Link(e.open, kid) : kid);
    // A small page for the day that leads a row, only on the first row of each day.
    const tag = e => VStack({ spacing: 0, width: 76, background: PAPER, cornerRadius: 6 }, Rectangle({ fill: BAND, height: 5 }),
      Text(sayDay(on(e), loc, { weekday: "short", day: "numeric" }), { font: 13, weight: "bold", color: GROUND, height: 19, lineLimit: 1, padding: { horizontal: 12 } }));
    const rows = [it, ...s.events.filter(e => e.b > now && e !== it)], n = rows.length, plus = s.more ? "+" : "";
    if (small) return List({ ...base, id: "events", spacing: 0, padding: { horizontal: 4 } }, Header({ height: 32 }, t(n + plus + " next", 15, "semibold", LEFT)),
      rows.map(e => VStack({ align: "leading", spacing: 4, height: ctx.height - 64, ...LEFT }, t(e.title, 15, "semibold", { ...P, lineLimit: 2 }), whenLine(e, 13, true), Spacer({ minLength: 0 }),
        HStack({ spacing: 8, ...LEFT }, tag(e), Spacer({ minLength: 0 }), e.open ? Link(e.open, Icon("arrow-square-out", { font: 17, color: PAPER, width: 32, height: 32, label: "Open in Calendar" })) : null))));
    const listOf = (items, title) => ZStack({ align: "topTrailing", ...FULL }, List({ id: "events", spacing: 0 }, Header({ height: 32, padding: { trailing: 32 } }, t(title, 15, "semibold", { ...LEFT, minScale: 0.8 })), items), again);
    if (f === "medium") { const h = Math.floor((ctx.height - 68) / 2), todayN = count(0);
      return HStack({ ...base, padding: { horizontal: 4, bottom: 4 }, align: "top", spacing: 16 },
        VStack({ align: "leading", spacing: 8, width: 72, maxHeight: "infinity", padding: { top: 4 } }, page(today, 72, 34), second(todayN ? todayN + " today" : "Free today", 13)),
        listOf(rows.map(e => link(e, VStack({ align: "leading", spacing: 4, height: h, ...LEFT }, t(e.title, 13, "semibold", P), whenLine(e, 13, "day")))), n + plus + (n === 1 ? " event" : " events"))); }
    // Large and up: the page and the next event on top, its time on the label line; then the rest as rows, each led by its day and time on a small page.
    const red = (w, o = {}) => t(w, 15, "semibold", { color: RED, fixedSize: true, ...P, ...o });
    const label = it.all ? red(dayWord(it) + " · All day") : it.a <= now ? red("Now · until " + hm(it.b)) : soon ? HStack({ spacing: 4 }, red("Next · in"), Text({ date: it.a, style: "timer" }, { font: 15, weight: "semibold", color: RED, lineLimit: 1, monospacedDigit: true, fixedSize: true, ...P }))
      : red("Next · " + dayWord(it) + " " + hm(it.a));
    const top = button => HStack({ align: "top", spacing: 16, ...LEFT }, page(today, 72, 34), VStack({ align: "leading", spacing: 4, ...LEFT },
      HStack({ spacing: 4, height: 32, ...LEFT }, label, Spacer({ minLength: 0 }), button ? again : null),
      t(it.title, 20, "bold", { ...P, lineLimit: 2, accentable: true })));
    const rest = rows.slice(1), TOP = 87, ROOM = ctx.height - 40;
    const card = e => VStack({ spacing: 0, width: 76, background: PAPER, cornerRadius: 6 }, Rectangle({ fill: BAND, height: 5 }),
      Text(sayDay(on(e), loc, { weekday: "short", day: "numeric" }), { font: 13, weight: "bold", color: GROUND, height: 19, lineLimit: 1, padding: { horizontal: 12 } }));
    const rowsIn = room => { const k = Math.max(1, Math.floor(room / 48)), h = Math.min(64, Math.floor(room / Math.max(1, Math.min(k, rest.length))));
      return rest.map(e => link(e, HStack({ spacing: 12, height: h, ...LEFT }, card(e), VStack({ align: "leading", spacing: 6, ...LEFT }, t(e.title, 13, "semibold", P),
        t(e.all ? "All day" : e.a <= now ? "Until " + hm(e.b) : span(e), 13, "regular", { color: GRAY, ...P }))))); };
    const restList = room => (rest.length ? List({ id: "events", spacing: 0 }, rowsIn(room - 24)) : second("Nothing else this week", 15, { ...LEFT, height: 32 }));
    const restTitle = rest.length ? rest.length + plus + " more this week" : "Nothing else this week";
    if (f === "extraWide") return HStack({ ...base, align: "top", spacing: 32 },
      VStack({ align: "leading", spacing: 16, ...FULL }, top(false), strip(ROOM - TOP - 16 - 66)),
      rest.length ? listOf(rowsIn(ROOM - 32), restTitle) : ZStack({ align: "topTrailing", ...FULL }, second(restTitle, 15, { ...LEFT, height: 32, frameAlign: "topLeading" }), again));
    if (f === "large") return VStack({ ...base, align: "leading", spacing: 12 }, top(true), restList(ROOM - TOP - 12), rest.length ? null : Spacer({ minLength: 0 }));
    return VStack({ ...base, align: "leading", spacing: 16 }, top(true), restList(ROOM - TOP - 16 - 16 - 90), rest.length ? null : Spacer({ minLength: 0 }), strip(24));
  },
  lockScreen: {
    circular: ctx => { const it = pick(ctx.state.events, ctx.now), clock = formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone });
      return VStack({ spacing: 0 }, Icon("calendar", { font: 17, label: "Next event" }), Text(!it ? "–" : it.all ? "Day" : it.a <= ctx.now ? "Now" : clock.format(new Date(it.a)), { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const it = pick(ctx.state.events, ctx.now), today = dayOf(ctx.now, ctx.timeZone), clock = formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone });
      const d = it ? Math.max(today, dayOf(it.a, ctx.timeZone)) : today, word = d === today ? "Today" : d === today + 1 ? "Tomorrow" : sayDay(d, ctx.locale, { weekday: "short" });
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
        Text(it ? it.title : "No events", { font: 15, weight: "semibold", lineLimit: 1, privacy: true }),
        Text(!it ? "This week is clear" : word + " · " + (it.all ? "All day" : it.a <= ctx.now ? "Now · to " + clock.format(new Date(it.b)) : clock.format(new Date(it.a))), { font: 15, lineLimit: 1, privacy: true }),
        Text(sayDay(today, ctx.locale), { font: 15, lineLimit: 1, color: "secondary" })); },
    inline: ctx => { const it = pick(ctx.state.events, ctx.now), clock = formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone });
      return Text(!it ? "No events ahead" : (it.all ? "Today" : it.a <= ctx.now ? "Now" : clock.format(new Date(it.a))) + " " + it.title, { lineLimit: 1, privacy: true }); },
  },
};
