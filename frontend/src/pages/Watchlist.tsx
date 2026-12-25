"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, Play } from "lucide-react";
import { api } from "@/lib/api";
import { AnimeCard } from "@/components/AnimeCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/use-toast";
import { SearchResult } from "@/types";

export default function WatchlistPage() {
  const [items, setItems] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const stored = localStorage.getItem("baka-watchlist");
        setItems(stored ? JSON.parse(stored) : []);
      } catch (e: any) {
        setItems([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [toast]);

  const toggleWatchlist = (anime: SearchResult) => {
    const current = localStorage.getItem("baka-watchlist");
    const list: SearchResult[] = current ? JSON.parse(current) : [];
    const exists = list.find((a) => a.aid === anime.aid && a.provider === anime.provider);
    if (exists) {
      const next = list.filter((a) => !(a.aid === anime.aid && a.provider === anime.provider));
      localStorage.setItem("baka-watchlist", JSON.stringify(next));
      setItems(next);
      toast("Removed from watchlist");
    } else {
      const next = [...list, anime];
      localStorage.setItem("baka-watchlist", JSON.stringify(next));
      setItems(next);
      toast("Added to watchlist");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg p-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="font-display font-bold text-2xl text-text mb-6">Watchlist</h1>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-[320px]" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate("/")}
            className="p-2 hover:bg-surface rounded-lg text-secondary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <h1 className="font-display font-bold text-2xl text-text">Watchlist</h1>
          <span className="ml-auto text-xs text-secondary">{items.length} saved</span>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-surface flex items-center justify-center text-muted mx-auto mb-4">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 31v-2a4 4 0 014-4h10a4 4 0 014 4v2m4-6v4a4 4 0 00-4 4H4a4 4 0 01-4-4v-4m16-4V9a4 4 0 00-4-4h-4a4 4 0 00-4 4v1m4 4h.01" /></svg>
            </div>
            <h2 className="font-medium text-text">Your watchlist is empty</h2>
            <p className="text-secondary">Add anime to your watchlist to keep track of what you want to watch.</p>
            <button onClick={() => navigate("/")} className="mt-4 text-accent hover:text-accent-hover underline">
              Browse anime
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {items.map((anime) => (
              <div key={`${anime.provider}-${anime.aid}`} className="relative">
                <AnimeCard
                  anime={anime}
                  onClick={() =>
                    navigate(`/anime/${anime.provider}/${anime.aid}?title=${encodeURIComponent(anime.title)}`)
                  }
                />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleWatchlist(anime);
                  }}
                  className="absolute top-2 right-2 w-8 h-8 rounded-full bg-red-500/90 flex items-center justify-center text-white hover:bg-red-600 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
