import type { SearchResult, AnimeDetail, Episode, StreamResponse, SettingInfo, TrackerStatus, ProgressEntry, SystemInfo, WatchEntry } from "@/types";

const API_BASE = (import.meta as any).env?.VITE_API_BASE || "https://id1213.onrender.com/api";

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...opts?.headers },
    ...opts,
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {}
    throw new ApiError(res.status, detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  // Anime
  search: (q: string, provider?: string, all = false, enrich = true, limit = 20) =>
    request<SearchResult[]>(`/search?q=${encodeURIComponent(q)}&provider=${provider || ""}&all=${all}&enrich=${enrich}&limit=${limit}`),
  providers: () => request<string[]>(`/providers`),
  detail: (provider: string, aid: string, title?: string) =>
    request<AnimeDetail>(`/anime/${encodeURIComponent(provider)}/${encodeURIComponent(aid)}?title=${encodeURIComponent(title || "")}`),
  episodes: (provider: string, aid: string) =>
    request<Episode[]>(`/episodes/${encodeURIComponent(provider)}/${encodeURIComponent(aid)}`),
  stream: (provider: string, aid: string, epId: string, quality = 720, dub = false) =>
    request<StreamResponse>(
      `/stream/${encodeURIComponent(provider)}/${encodeURIComponent(aid)}?ep_id=${encodeURIComponent(epId)}&quality=${quality}&dub=${dub}`,
    ),

  // Home
  home: (limit = 12) => request<SearchResult[]>(`/home?limit=${limit}`),

  // Settings
  settings: () => request<SettingInfo[]>(`/settings`),
  setting: (key: string) => request<SettingInfo>(`/settings/${encodeURIComponent(key)}`),
  setSetting: (key: string, value: any) =>
    request<{ key: string; value: any }>(`/settings/${encodeURIComponent(key)}`, {
      method: "PUT",
      body: JSON.stringify({ value }),
    }),
  config: () => request<any>(`/config`),

  // Trackers
  trackers: () => request<TrackerStatus[]>(`/trackers`),
  loginTracker: (tracker: string, token?: string) =>
    request<{ status: string; tracker: string }>("/trackers/login", {
      method: "POST",
      body: JSON.stringify({ tracker, token }),
    }),
  logoutTracker: (tracker: string) =>
    request<{ status: string; tracker: string }>(`/trackers/logout/${encodeURIComponent(tracker)}`, {
      method: "POST",
    }),
  trackerStatus: () => request<any[]>(`/trackers/status`),
  progress: (provider: string, aid: string) =>
    request<ProgressEntry[]>(`/trackers/progress/${encodeURIComponent(provider)}/${encodeURIComponent(aid)}`),
  updateProgress: (provider: string, aid: string, episode: number) =>
    request<{ status: string; episode: number }>(`/trackers/progress/${encodeURIComponent(provider)}/${encodeURIComponent(aid)}`, {
      method: "POST",
      body: JSON.stringify({ episode }),
    }),

  // System
  system: () => request<SystemInfo>(`/system/info`),
  version: () => request<{ version: string }>(`/system/version`),

  // History
  history: () => request<WatchEntry[]>(`/history`),
  addHistory: (entry: WatchEntry) => request<{ status: string }>("/history", { method: "POST", body: JSON.stringify(entry) }),
  clearHistory: (provider: string, aid: string) =>
    request<{ status: string }>(`/history/${encodeURIComponent(provider)}/${encodeURIComponent(aid)}`, { method: "DELETE" }),
  continueWatching: () => request<WatchEntry[]>(`/continue-watching`),

  health: () => request<{ status: string }>(`/health`),
};

export { ApiError };
