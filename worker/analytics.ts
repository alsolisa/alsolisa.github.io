import { computePercentile, type WorkerEnv } from "./security";

type AnalyticsEvent = {
  event_date: string;
  daily_visitor_hash: string;
  session_id: string;
  event_type: string;
  path: string;
  channel: string;
  active_seconds: number | null;
  source_channel: string | null;
  device_type: string | null;
  coarse_region: string | null;
  is_return_estimate: number;
};

type PageStats = { uv: Set<string>; pv: number; clicks: number; interactions: number; active: number[] };
type DayStats = { visitors: Set<string>; sessions: Set<string>; returning: Set<string>; views: number };

const interactionEvents = new Set(["section_view", "package_view", "ranking_expand", "speedtest_start", "speedtest_complete"]);
const eventLimit = 50_000;

function count(map: Map<string, number>, key: string) {
  map.set(key, (map.get(key) || 0) + 1);
}

function ranked(counts: Map<string, number>) {
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 12);
}

export async function readAnalytics(env: WorkerEnv, sinceDate: string, filter: URLSearchParams) {
  const conditions = ["event_date >= ?"];
  const values: string[] = [sinceDate];
  for (const [parameter, column] of Object.entries({ path: "path", channel: "channel", source: "source_channel", device: "device_type" })) {
    const value = filter.get(parameter)?.trim();
    if (value && value.length <= 160) {
      conditions.push(column + " = ?");
      values.push(value);
    }
  }
  const visitors = filter.get("visitors");
  if (visitors === "new" || visitors === "returning") conditions.push("COALESCE(is_return_estimate, 0) = " + (visitors === "new" ? "0" : "1"));
  const projected = "event_date, daily_visitor_hash, session_id, event_type, path, channel, active_seconds, source_channel, device_type, coarse_region, is_return_estimate";
  const query = "SELECT " + projected + " FROM analytics_events WHERE " + conditions.join(" AND ") +
    " ORDER BY id DESC LIMIT " + (eventLimit + 1);
  const result = await env.DB!.prepare(query).bind(...values).all<AnalyticsEvent>();
  const rows = result.results || [];
  return { partial: rows.length > eventLimit, ...summarizeAnalytics(rows.slice(0, eventLimit).reverse()) };
}

export function summarizeAnalytics(rows: AnalyticsEvent[]) {
  const days = new Map<string, DayStats>();
  const pages = new Map<string, PageStats>();
  const sources = new Map<string, number>();
  const devices = new Map<string, number>();
  const regions = new Map<string, number>();
  const interactions = new Map<string, number>();
  const sessions = new Map<string, { first: string; last: string }>();
  const reading = new Map<string, { path: string; seconds: number }>();
  let pageViews = 0;

  for (const row of rows) {
    const visit = row.event_date + "|" + row.session_id;
    let page = pages.get(row.path);
    if (!page) {
      page = { uv: new Set(), pv: 0, clicks: 0, interactions: 0, active: [] };
      pages.set(row.path, page);
    }
    if (row.event_type === "page_view") {
      let day = days.get(row.event_date);
      if (!day) {
        day = { visitors: new Set(), sessions: new Set(), returning: new Set(), views: 0 };
        days.set(row.event_date, day);
      }
      day.visitors.add(row.daily_visitor_hash);
      day.sessions.add(visit);
      if (row.is_return_estimate === 1) day.returning.add(row.daily_visitor_hash);
      day.views++;
      page.uv.add(row.event_date + "|" + row.daily_visitor_hash);
      page.pv++;
      pageViews++;
      count(sources, row.source_channel || "direct");
      count(devices, row.device_type || "unknown");
      count(regions, row.coarse_region || "unknown");
      const itinerary = sessions.get(visit);
      if (itinerary) itinerary.last = row.path;
      else sessions.set(visit, { first: row.path, last: row.path });
    } else if (row.event_type === "active_time" && row.active_seconds && row.active_seconds > 0) {
      const pathVisit = visit + "|" + row.path;
      const duration = reading.get(pathVisit);
      if (duration) duration.seconds += row.active_seconds;
      else reading.set(pathVisit, { path: row.path, seconds: row.active_seconds });
    } else if (row.event_type === "outbound_click" || row.event_type === "download_click") {
      page.clicks++;
    } else if (interactionEvents.has(row.event_type)) {
      page.interactions++;
      count(interactions, row.event_type);
    }
  }

  const entries = new Map<string, number>();
  const exits = new Map<string, number>();
  for (const itinerary of sessions.values()) {
    count(entries, itinerary.first);
    count(exits, itinerary.last);
  }
  const activeTimes: number[] = [];
  for (const duration of reading.values()) {
    activeTimes.push(duration.seconds);
    pages.get(duration.path)?.active.push(duration.seconds);
  }
  activeTimes.sort((a, b) => a - b);
  const daily = [...days]
    .sort(([first], [second]) => second.localeCompare(first))
    .map(([date, data]) => ({
      date,
      visitors: data.visitors.size,
      sessions: data.sessions.size,
      pageViews: data.views,
      newVisitors: data.visitors.size - data.returning.size,
      returningVisitors: data.returning.size,
    }));
  return {
    overview: {
      uniqueVisitorsEstimate: daily.reduce((sum, day) => sum + day.visitors, 0),
      sessionsEstimate: sessions.size,
      pageViews,
      medianActiveSeconds: computePercentile(activeTimes, 50),
      p75ActiveSeconds: computePercentile(activeTimes, 75),
    },
    daily,
    pages: [...pages]
      .sort(([, first], [, second]) => second.pv - first.pv)
      .slice(0, 30)
      .map(([path, page]) => ({
        path, uv: page.uv.size, pv: page.pv, clicks: page.clicks, interactions: page.interactions,
        medianSeconds: computePercentile(page.active.sort((a, b) => a - b), 50),
      })),
    sources: ranked(sources),
    devices: ranked(devices),
    regions: ranked(regions),
    entries: ranked(entries),
    exits: ranked(exits),
    interactions: ranked(interactions),
  };
}
