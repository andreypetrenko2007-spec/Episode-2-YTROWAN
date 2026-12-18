// Verse & Weather: Ljubljana weather and a verse of the day, in the red angel style.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const draw = (d, w, h, paint) => Path({ d, width: w, height: h, ...paint });
const line = (color, lineWidth = 2) => ({ stroke: color, lineWidth, lineCap: "round" });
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
const onGrid = s => s.match(/[A-Z][^A-Z]*/g).map(c => [c[0], ...(c.slice(1).match(/[\d.]+/g) || []).map((v, i) => (c[0] === "A" && i > 2 ? +v : v / 20))]);
const SKY_GLYPHS = { low: "M5 17.4C3.3 17.4 2 16.1 2 14.4C2 12.9 3.1 11.6 4.6 11.4C5.3 9.6 7 8.4 9 8.4C11.4 8.4 13.3 10.1 13.7 12.4C14.9 12.7 15.8 13.7 15.8 14.9C15.8 16.3 14.7 17.4 13.3 17.4Z", mid: "M5.6 15.6C3.7 15.6 2.2 14.1 2.2 12.2C2.2 10.5 3.5 9 5.2 8.8C6 6.4 7.9 4.6 10.2 4.6C12.9 4.6 15.1 6.8 15.5 9.6C16.9 9.9 17.8 11.2 17.8 12.6C17.8 14.3 16.6 15.6 15 15.6Z", high: "M5.6 12.4C3.7 12.4 2.2 10.9 2.2 9C2.2 7.3 3.5 5.8 5.2 5.6C6 3.6 7.9 2.2 10.2 2.2C12.9 2.2 15.1 4.2 15.5 6.8C16.9 7.1 17.8 8.2 17.8 9.6C17.8 11.2 16.6 12.4 15 12.4Z",
  sun: "M9.4 6.8C9.9 5.2 11.4 4.2 13 4.2C15.1 4.2 16.8 5.9 16.8 8C16.8 9.1 16.3 10.1 15.6 10.8C15.3 10.7 15.1 10.6 14.9 10.6C14 8.4 11.9 6.9 9.4 6.8Z", rays: "M13 1L13 2.2M17.9 3.1L17.1 3.9M20 8L18.8 8M8.1 3.1L8.9 3.9", moon: "M10.4 6.9C10.5 4.6 11.9 2.7 13.9 2C13.5 4.9 15.6 7.6 18.6 7.7C18.1 9.3 16.9 10.5 15.4 11C15.2 10.9 15.1 10.8 14.9 10.7C14.1 8.7 12.4 7.3 10.4 6.9Z",
  rain: "M6.4 14.6L5.4 17.8M10.4 14.6L9.4 17.8M14.4 14.6L13.4 17.8", drizzle: "M6 14.8L5.7 15.8M10 16.6L9.7 17.6M14 14.8L13.7 15.8", snow: "M6 15.2L6 15.3M10 15.2L10 15.3M14 15.2L14 15.3M8 17.8L8 17.9M12 17.8L12 17.9", fog: "M4 14.9L14 14.9M6 17.6L16 17.6", storm: "M10.8 13.2L7.6 16.6L9.8 16.6L9 19.4L12.6 15.6L10.2 15.6Z" };
const skyGlyph = (kind, font, cloud, sun, wet = cloud, night = false) => { const s = font * 1.2, fill = (k, c) => draw(onGrid(SKY_GLYPHS[k]), s, s, { fill: c }), rule = (k, c, w = 13) => draw(onGrid(SKY_GLYPHS[k]), s, s, line(c, s / w));
  return kind === "clear" ? Icon(night ? "moon" : "sun", { style: "fill", font, color: sun, label: kind }) : ZStack({ width: s, height: s, label: kind }, kind === "partly" ? [fill("low", cloud), fill(night ? "moon" : "sun", sun), night ? null : rule("rays", sun, 16)] : kind === "cloud" ? fill("mid", cloud) : [fill("high", cloud), kind === "storm" ? fill(kind, sun) : rule(kind, kind === "rain" || kind === "drizzle" ? wet : cloud, kind === "snow" ? 11 : 13)]); };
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

// The place, the palette and the verses.
const CITY = "Ljubljana", ZONE = "Europe/Ljubljana";
const GROUND = "#1C0405", INK = "#F2E6DC", GRAY = "#F2E6DCB3", MUTED = "#F2E6DC8C", RED = "#E8352A", WELL = "#F2E6DC1F", RULE = "#F2E6DC1A";
const VERSES = [
  ["For he shall give his angels charge over thee, to keep thee in all thy ways.", "Psalm 91:11"],
  ["Be still, and know that I am God.", "Psalm 46:10"],
  ["The Lord is my shepherd; I shall not want.", "Psalm 23:1"],
  ["Watch ye, stand fast in the faith, quit you like men, be strong.", "1 Corinthians 16:13"],
  ["The Lord is my light and my salvation; whom shall I fear?", "Psalm 27:1"],
  ["Be strong and of a good courage; be not afraid.", "Joshua 1:9"],
  ["God is our refuge and strength, a very present help in trouble.", "Psalm 46:1"],
  ["Put on the whole armour of God.", "Ephesians 6:11"],
  ["Thy word is a lamp unto my feet, and a light unto my path.", "Psalm 119:105"],
  ["The angel of the Lord encampeth round about them that fear him.", "Psalm 34:7"],
  ["I can do all things through Christ which strengtheneth me.", "Philippians 4:13"],
  ["Trust in the Lord with all thine heart.", "Proverbs 3:5"],
  ["Be of good cheer; I have overcome the world.", "John 16:33"],
  ["They that wait upon the Lord shall renew their strength.", "Isaiah 40:31"],
  ["Fear thou not; for I am with thee.", "Isaiah 41:10"],
  ["The light shineth in darkness; and the darkness comprehended it not.", "John 1:5"],
  ["Blessed are the pure in heart: for they shall see God.", "Matthew 5:8"],
  ["Lord Jesus Christ, Son of God, have mercy on me, a sinner.", "The Jesus Prayer"],
  ["Christ is risen from the dead, trampling down death by death.", "Paschal troparion"],
  ["I am the light of the world.", "John 8:12"],
  ["Come unto me, all ye that labour and are heavy laden.", "Matthew 11:28"],
];
const verseOf = ctx => { const n = VERSES.length; return VERSES[((dayOf(ctx.now, ctx.timeZone) % n) + n) % n]; };
// The Orthodox cross: beam, title bar, main bar and the footrest, its left end higher.
const CROSS = [["M", 0.42, 0], ["L", 0.58, 0], ["L", 0.58, 1], ["L", 0.42, 1], ["Z"], ["M", 0.24, 0.12], ["L", 0.76, 0.12], ["L", 0.76, 0.2], ["L", 0.24, 0.2], ["Z"],
  ["M", 0, 0.3], ["L", 1, 0.3], ["L", 1, 0.39], ["L", 0, 0.39], ["Z"], ["M", 0.18, 0.62], ["L", 0.82, 0.74], ["L", 0.82, 0.83], ["L", 0.18, 0.71], ["Z"]];
const cross = h => draw(CROSS, Math.round(h * 0.62), h, { fill: RED, label: "Orthodox cross" });

const wet = c => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95, white = c => (c >= 71 && c <= 77) || c === 85 || c === 86;
const word = c => (c === 0 ? "Clear" : c === 1 ? "Mostly clear" : c === 2 ? "Partly cloudy" : c === 3 ? "Overcast" : c <= 48 ? "Fog" : c <= 57 ? "Drizzle" : c <= 67 ? "Rain" : c <= 77 ? "Snow" : c <= 82 ? "Showers" : c <= 86 ? "Snow showers" : "Thunderstorm");
const kindOf = c => (c === 0 ? "clear" : c <= 2 ? "partly" : c === 3 ? "cloud" : c <= 48 ? "fog" : c <= 57 ? "drizzle" : white(c) ? "snow" : c >= 95 ? "storm" : "rain");
const skyOf = (c, day, size = 17) => skyGlyph(kindOf(c), size, INK, RED, GRAY, !day);
const ICONS = { clear: "sun", partly: "cloud-sun", cloud: "cloud", fog: "cloud-fog", drizzle: "cloud-rain", rain: "cloud-rain", snow: "cloud-snow", storm: "cloud-lightning" };
const deg = v => Math.round(v) + "°";
// Now: the hour that has begun stands for "now" between 2 loads.
const cur = ctx => { const w = ctx.state.w; if (!w) return null; const at = w.hours.filter(h => h.at <= ctx.now).pop(), fresh = at && ctx.now - at.at < 3600000;
  const today = w.days.filter(d => d.at <= ctx.now).pop() ?? w.days[0];
  return { temp: fresh ? at.temp : w.temp, code: fresh ? at.code : w.code, day: fresh ? at.day : w.day, today, span: today ? "H:" + deg(today.hi) + " L:" + deg(today.lo) : "" }; };

widget = {
  layout: 2,
  initialState: { w: null },
  refreshMinutes: 30,
  async load(ctx) {
    const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=46.05&longitude=14.51&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code,is_day"
      + "&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=6&timezone=Europe%2FLjubljana&timeformat=unixtime&temperature_unit=" + ctx.units.temperature);
    if (!r.ok) throw new Error("HTTP " + r.status + " for forecast: " + (await r.text()).slice(0, 200));
    const d = await r.json();
    const hours = d.hourly.time.map((t, i) => ({ at: t * 1000, temp: d.hourly.temperature_2m[i], code: d.hourly.weather_code[i], day: d.hourly.is_day[i] === 1 })).filter(h => h.at >= ctx.now - 3600000).slice(0, 36);
    ctx.state.w = { temp: d.current.temperature_2m, code: d.current.weather_code, day: d.current.is_day === 1, hours,
      days: d.daily.time.map((t, i) => ({ at: t * 1000, hi: d.daily.temperature_2m_max[i], lo: d.daily.temperature_2m_min[i], code: d.daily.weather_code[i] })) };
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  leftOut: { small: ["refresh"] },
  timeline(ctx) { const next = Math.ceil((ctx.now + 1000) / 3600000) * 3600000, d = new Date(ctx.now), midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() + 1000;
    return [...Array.from({ length: 6 }, (_, i) => ({ at: next + i * 3600000, state: {} })), ...(midnight > next + 5 * 3600000 ? [{ at: midnight, state: {} }] : [])]; },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, w = ctx.state.w, c = cur(ctx), LEFT = { maxWidth: "infinity", frameAlign: "leading" }, digits = { monospacedDigit: true };
    const { t, second, hero, round, root } = system({ ground: GROUND, well: WELL, ink: INK, gray: GRAY, accent: RED, muted: MUTED });
    const [text, where] = verseOf(ctx), code = c ? c.code : 3, day = c ? c.day : true;
    const temp = c ? deg(c.temp) : "–°", sky = c ? word(code) : "Weather", span = c ? c.span : "No forecast yet";
    const again = round("arrow-clockwise", "Refresh", "refresh", {}, { frameAlign: "topTrailing" });
    const ref = font => HStack({ spacing: 8 }, cross(font + 3), second(where, font, { fixedSize: true }));
    const verse = (font, lines) => Text(text, { font, color: INK, lineLimit: lines, ...LEFT });
    const hour = ms => formatOf(ctx.units.hours === 12 ? ctx.locale : "en-GB", { ...(ctx.units.hours === 12 ? { hour: "numeric", hour12: true } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }), timeZone: ZONE }).format(new Date(ms)).replace(" ", "");
    const next = w ? w.hours.filter(h => h.at > ctx.now).slice(0, 6) : [];
    const strip = HStack({ spacing: 0, maxWidth: "infinity", height: 57 }, next.length ? next.map((h, i) => [i ? Spacer({ minLength: 0 }) : null, VStack({ spacing: 2, width: 36 },
      second(hour(h.at), 13, { fixedSize: true }), ZStack({ height: 21 }, skyOf(h.code, h.day)), t(deg(h.temp), 13, "semibold", { ...digits, fixedSize: true }))]) : second("Hours come with the forecast", 13, LEFT));
    const rule = Rectangle({ fill: RULE, height: 1, margin: { vertical: 16 } });
    const now = font => hero(CITY, temp, font);
    if (f === "small") return VStack({ ...root, align: "leading", spacing: 0 },
      HStack({ align: "top", ...LEFT }, now(34), Spacer({ minLength: 0 }), skyOf(code, day, 28)), Spacer({ minLength: 0 }),
      VStack({ align: "leading", spacing: 4, ...LEFT }, t(sky, 15, "semibold", { minScale: 0.8 }), second(span, 13, { ...digits, minScale: 0.8 })));
    if (f === "medium") return HStack({ ...root, align: "top", spacing: 16 },
      VStack({ align: "leading", spacing: 0, width: 112, maxHeight: "infinity" }, HStack({ align: "bottom", spacing: 4 }, now(28), skyOf(code, day, 28)), Spacer({ minLength: 0 }),
        VStack({ align: "leading", spacing: 8 }, t(sky, 15, "semibold", { minScale: 0.7 }), second(span, 13, { ...digits, minScale: 0.8 }))),
      VStack({ align: "leading", spacing: 4, ...FULL }, HStack({ height: 32, ...LEFT }, ref(13), Spacer({ minLength: 0 }), again), verse(13, 4), Spacer({ minLength: 0 })));
    const top = (button = true) => VStack({ align: "leading", spacing: 4, ...LEFT }, HStack({ align: "top", ...LEFT }, now(34), Spacer({ minLength: 0 }), button ? again : null),
      HStack({ spacing: 6, ...LEFT }, skyOf(code, day, 17), t(sky, 15, "semibold"), second(span, 15, digits)));
    const days = w ? w.days.filter(d => d.at >= (c.today?.at ?? 0)) : [];
    const low = Math.min(...days.map(d => d.lo)), high = Math.max(...days.map(d => d.hi)), right = { ...digits, width: 36, frameAlign: "trailing" };
    // The rows fill the room that is left: whole rows of 32 to 56 pt, and a line of 24 for the page buttons when not all days fit.
    const dayRows = room => { const fit = Math.max(1, Math.floor(room / 32)), more = days.length > fit, n = Math.max(1, Math.min(days.length, Math.floor((room - (more ? 24 : 0)) / 32))), rowH = Math.min(56, Math.floor((room - (more ? 24 : 0)) / n));
      const bar = (f === "extraWide" ? ctx.width / 2 - 36 : ctx.width) - 40 - 48 - 26 - 72 - 32, x = v => bar * (v - low) / Math.max(1, high - low);
      return List({ id: "days", spacing: 0 }, days.map((d, i) => HStack({ spacing: 8, height: rowH, maxWidth: "infinity" },
        t(i === 0 ? "Today" : formatOf(ctx.locale, { weekday: "short", timeZone: ZONE }).format(new Date(d.at + 43200000)), 15, "semibold", { width: 48, frameAlign: "leading" }),
        ZStack({ width: 26 }, skyOf(d.code, true)), second(deg(d.lo), 15, right),
        ZStack({ align: "leading", width: bar, height: 8 }, Capsule({ fill: WELL, width: bar, height: 8 }), Capsule({ fill: RED, width: Math.max(8, x(d.hi) - x(d.lo)), height: 8, offset: { x: x(d.lo) } })),
        t(deg(d.hi), 15, "semibold", right)))); };
    // The verse gets a fixed height for the lines that it needs, so a List under it cannot squeeze it.
    const colW = f === "extraWide" ? (ctx.width - 72) / 2 : ctx.width - 40;
    const linesOf = (font, max) => Math.min(max, Math.max(1, Math.ceil(text.length / (colW / (0.6 * font) * 0.8))));
    const tall = (font, n) => Math.ceil(n * font * 1.2 + (n - 1) * 3) + 2;
    const words = (font, max, button) => { const n = linesOf(font, max);
      return VStack({ align: "leading", spacing: 6, ...LEFT }, HStack({ height: 32, ...LEFT }, ref(15), Spacer({ minLength: 0 }), button ? again : null), Text(text, { font, color: INK, lineLimit: n, height: tall(font, n), ...LEFT, frameAlign: "topLeading" })); };
    const wordsH = (font, max) => 38 + tall(font, linesOf(font, max));
    const ROOM = ctx.height - 40, TOP = 86, STRIP = 57;
    const daysOr = room => (days.length ? dayRows(room) : second("Days come with the forecast", 15, { ...LEFT, height: room, frameAlign: "topLeading" }));
    const thin = Rectangle({ fill: RULE, height: 1, margin: { vertical: 12 } });
    if (f === "extraWide") return HStack({ ...root, align: "top", spacing: 32 },
      VStack({ align: "leading", spacing: 0, ...FULL }, top(false), Spacer({ height: 16 }), strip, thin, daysOr(ROOM - TOP - 16 - STRIP - 25)),
      VStack({ align: "leading", spacing: 0, ...FULL }, words(20, 7, true), Spacer({ minLength: 0 })));
    // Large: hero, the verse, then the days fill what the verse leaves. Extra large adds the hours.
    const name = (d, i) => (i === 0 ? "Today" : formatOf(ctx.locale, { weekday: "short", timeZone: ZONE }).format(new Date(d.at + 43200000)));
    const grid = HStack({ spacing: 0, maxWidth: "infinity", height: 85 }, days.length ? days.slice(0, 6).map((d, i) => [i ? Spacer({ minLength: 0 }) : null, VStack({ spacing: 4, width: 40 },
      second(name(d, i), 13, { fixedSize: true }), ZStack({ height: 21 }, skyOf(d.code, true)), t(deg(d.hi), 13, "semibold", { ...digits, fixedSize: true }), second(deg(d.lo), 13, { ...digits, fixedSize: true }))]) : second("Days come with the forecast", 13, LEFT));
    if (f === "large") return VStack({ ...root, align: "leading", spacing: 0 }, top(), Spacer({ height: 16 }), words(17, 3), Spacer({ minLength: 16 }), grid);
    return VStack({ ...root, align: "leading", spacing: 0 }, top(), Spacer({ height: 16 }), strip, rule, words(17, 4), rule, daysOr(ROOM - TOP - 16 - STRIP - 33 - wordsH(17, 4) - 33));
  },
  lockScreen: {
    circular: ctx => { const c = cur(ctx); return VStack({ spacing: 0 }, Icon(c ? ICONS[kindOf(c.code)] : "cloud", { font: 17, label: c ? word(c.code) : "Weather" }), Text(c ? deg(c.temp) : "–°", { font: 20, weight: "semibold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const c = cur(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text(CITY + " " + (c ? deg(c.temp) : "–°"), { font: 15, weight: "semibold", lineLimit: 1 }), Text(c ? word(c.code) : "No forecast yet", { font: 15, lineLimit: 1 }),
      Text(c ? c.span : verseOf(ctx)[1], { font: 15, lineLimit: 1, color: "secondary" })); },
    inline: ctx => { const c = cur(ctx); return Text(CITY + " " + (c ? deg(c.temp) : "weather"), { lineLimit: 1 }); },
  },
};
