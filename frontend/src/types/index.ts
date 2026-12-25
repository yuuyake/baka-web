export interface SearchResult {
  provider: string;
  title: string;
  aid: string;
  year?: string | null;
  episodes?: string | null;
  cover?: string | null;
  score?: number | null;
}

export interface AnimeDetail {
  title: string;
  romaji?: string | null;
  english?: string | null;
  synopsis?: string | null;
  genres: string[];
  score?: number | null;
  studio?: string | null;
  year?: number | null;
  status?: string | null;
  format?: string | null;
  episodes?: number | null;
  duration?: number | null;
  cover?: string | null;
  url?: string | null;
  id?: number | null;
}

export interface Episode {
  label: string;
  ep_id: string;
  number?: number | null;
}

export interface StreamResponse {
  url: string;
  headers: Record<string, string>;
  subtitle?: string | null;
  provider: string;
  quality: number;
  dub: boolean;
}

export interface ProviderHealth {
  name: string;
  search: string;
  episodes: string;
  stream: string;
  notes: string;
}

export interface SystemInfo {
  version: string;
  provider_health: ProviderHealth[];
  config_path: string;
  trackers: string[];
}

export interface TrackerStatus {
  name: string;
  logged_in: boolean;
  user?: string | null;
}

export interface WatchEntry {
  provider: string;
  aid: string;
  title: string;
  episode_label: string;
  episode_number?: number | null;
  cover?: string | null;
  updated_at: number;
}

export interface ProgressEntry {
  tracker: string;
  anime_id: string;
  title: string;
  progress: number;
  total?: number | null;
}

export interface SettingInfo {
  key: string;
  value: any;
  default: any;
  kind: string;
  choices?: any[] | null;
  description: string;
}
