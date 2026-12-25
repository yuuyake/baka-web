"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, Trash2, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/use-toast";
import { WatchEntry } from "@/types";

export default function HistoryPage() {
  const [items, setItems] = useState<WatchEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await api.history();
        setItems(data);
      } catch (e: any) {
        toast("Failed to load history", e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [toast]);

  const clear = async (provider: string, aid: string) => {
    try {
      await api.clearHistory(provider, aid);
      setItems(items.filter((i) => !(i.provider === provider && i.aid === aid)));
      toast("Removed from history");
    } catch (e: any) {
      toast("Failed to remove", e.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg p-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="font-display font-bold text-2xl text-text mb-6">Watch History</h1>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex gap-4">
                <Skeleton className="w-24 h-24 rounded-2xl" />
                <div className="flex-1 space-y-3">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              </div>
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
          <h1 className="font-display font-bold text-2xl text-text">Watch History</h1>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-surface flex items-center justify-center text-muted mx-auto mb-4">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <h2 className="font-medium text-text">No watch history yet</h2>
            <p className="text-secondary">Start watching anime to see your history here.</p>
            <button onClick={() => navigate("/")} className="mt-4 text-accent hover:text-accent-hover underline">
              Browse anime
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div key={`${item.provider}-${item.aid}-${item.episode_label}`} className="flex items-center gap-4 bg-card border border-border rounded-xl p-4">
                <div className="relative w-24 h-24 flex-shrink-0 rounded-xl overflow-hidden">
                  <img
                    src={item.cover || "https://placehold.co/200x280?text=Anime"}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium text-text truncate">{item.title}</h3>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        clear(item.provider, item.aid);
                      }}
                      className="p-1 text-secondary hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-xs text-secondary mb-1">{item.episode_label}</div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-accent" />
                    <span className="text-xs text-secondary">Continue watching</span>
                  </div>
                </div>
                <button
                  onClick={() =>
                    navigate('/player/' + item.provider + '/' + item.aid + '?title=' + encodeURIComponent(item.title) + '&label=' + encodeURIComponent(item.episode_label))
                  }
                  className="p-2 text-accent hover:text-accent-hover"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
