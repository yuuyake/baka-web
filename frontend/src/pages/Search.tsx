"use client";

import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search, X, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { AnimeCard } from "@/components/AnimeCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/use-toast";
import { SearchResult } from "@/types";

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [provider, setProvider] = useState<string | undefined>(undefined);
  const [all, setAll] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  const search = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await api.search(q, provider, all);
      setResults(data);
    } catch (e: any) {
      setError(e.message || "Search failed");
      toast("Search failed", e.message);
    } finally {
      setLoading(false);
    }
  }, [provider, all, toast]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const timer = setTimeout(() => {
      search(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    search(query);
  };

  const providers = ["animepahe", "hianime", "allanime"];

  return (
    <div className="min-h-screen bg-bg p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate("/")}
            className="p-2 hover:bg-surface rounded-lg text-secondary transition-colors"
          >
            <ChevronRight className="w-5 h-5 rotate-180" />
          </button>
          <h1 className="font-display font-bold text-2xl text-text">Search</h1>
        </div>

        <form onSubmit={handleSubmit} className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary" />
            {query && (
              <X className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary cursor-pointer hover:text-text" onClick={() => setQuery("")} />
            )}
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              type="text"
              placeholder="Search anime…"
              className="w-full bg-surface border border-border rounded-xl px-4 pl-11 py-3.5 text-text focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all"
            />
          </div>
          <div className="flex items-center gap-3 mt-3 text-xs">
            <label className="flex items-center gap-2 cursor-pointer select-none text-secondary hover:text-text">
              <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} className="rounded bg-surface border-border" />
              All providers
            </label>
            <span className="text-muted">·</span>
            <select
              value={provider || ""}
              onChange={(e) => setProvider(e.target.value || undefined)}
              className="bg-surface border border-border rounded-lg px-3 py-1.5 text-secondary focus:outline-none focus:border-accent"
            >
              <option value="">Default provider</option>
              {providers.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </form>

        {loading && !results.length ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-8 h-8 text-accent animate-spin rounded-full border-2 border-current border-t-transparent" />
            <p className="mt-3 text-secondary">Searching…</p>
          </div>
        ) : error && !results.length ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-secondary mb-3">{error}</p>
            <button onClick={() => search(query)} className="text-accent hover:text-accent-hover underline">
              Try again
            </button>
          </div>
        ) : results.length === 0 && query.trim() ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-secondary">No results found for “{query}”</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {results.map((anime) => (
              <AnimeCard
                key={anime.aid}
                anime={anime}
                cover={anime.cover || undefined}
                onClick={() =>
                  navigate(`/anime/${anime.provider}/${anime.aid}?title=${encodeURIComponent(anime.title)}`)
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
