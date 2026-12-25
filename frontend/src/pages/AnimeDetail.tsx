"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { X, Play } from "lucide-react";
import { api } from "@/lib/api";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/use-toast";
import { AnimeDetail, Episode } from "@/types";

export default function AnimeDetailPage() {
  const { provider, aid } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [anime, setAnime] = useState<AnimeDetail | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!provider || !aid) return;
    setLoading(true);
    setError(null);
    try {
      const [detail, eps] = await Promise.all([
        api.detail(provider, aid),
        api.episodes(provider, aid),
      ]);
      setAnime(detail);
      setEpisodes(eps);
    } catch (e: any) {
      setError(e.message || "Failed to load anime");
      toast("Failed to load anime", e.message);
    } finally {
      setLoading(false);
    }
  }, [provider, aid, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="min-h-screen bg-bg p-6">
        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7">
              <Skeleton className="h-[400px] w-full rounded-2xl" />
            </div>
            <div className="lg:col-span-5">
              <Skeleton className="h-12 w-full rounded-lg" />
              <div className="space-y-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !anime) {
    return (
      <div className="min-h-screen bg-bg p-6 flex flex-col items-center justify-center text-center">
        <p className="text-secondary">{error || "Anime not found"}</p>
        <button onClick={() => navigate("/")} className="mt-4 text-accent hover:text-accent-hover underline">
          Back to home
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className="max-w-7xl mx-auto p-6">
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate("/")}
            className="p-2 hover:bg-surface rounded-lg text-secondary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <h1 className="font-display font-bold text-2xl text-text">{anime.title}</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 relative">
            <div className="relative h-[400px] rounded-2xl overflow-hidden mb-4">
              <img
                src={anime.cover || "https://placehold.co/800x450?text=Anime"}
                alt={anime.title}
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 right-6">
                <h2 className="font-display font-bold text-3xl text-text">{anime.title}</h2>
                {anime.romaji && anime.romaji !== anime.title && (
                  <p className="text-secondary text-sm">{anime.romaji}</p>
                )}
              </div>
            </div>
            <button
              onClick={() =>
                navigate('/player/' + provider + '/' + aid + '/' + (episodes[0]?.ep_id || "") + '?title=' + encodeURIComponent(anime.title) + '&label=Episode 1')
              }
              className="w-full flex items-center justify-center gap-2 bg-accent text-white px-6 py-4 rounded-xl font-semibold text-lg hover:bg-accent-hover transition-colors"
            >
              <Play className="w-5 h-5" /> Watch Episode 1
            </button>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="font-semibold text-text mb-4">About</h3>
              <p className="text-secondary leading-relaxed">{anime.synopsis || "No synopsis available."}</p>
            </div>

            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="font-semibold text-text mb-4">Details</h3>
              <div className="space-y-3">
                {anime.score && (
                  <div className="flex items-center gap-3">
                    <span className="text-secondary">Score</span>
                    <span className="ml-auto font-medium text-text">{anime.score / 10}</span>
                  </div>
                )}
                {anime.studio && (
                  <div className="flex items-center gap-3">
                    <span className="text-secondary">Studio</span>
                    <span className="ml-auto text-text">{anime.studio}</span>
                  </div>
                )}
                {anime.year && (
                  <div className="flex items-center gap-3">
                    <span className="text-secondary">Year</span>
                    <span className="ml-auto text-text">{anime.year}</span>
                  </div>
                )}
                {anime.status && (
                  <div className="flex items-center gap-3">
                    <span className="text-secondary">Status</span>
                    <span className="ml-auto text-text">{anime.status}</span>
                  </div>
                )}
                {anime.format && (
                  <div className="flex items-center gap-3">
                    <span className="text-secondary">Format</span>
                    <span className="ml-auto text-text">{anime.format}</span>
                  </div>
                )}
                {anime.episodes && (
                  <div className="flex items-center gap-3">
                    <span className="text-secondary">Episodes</span>
                    <span className="ml-auto text-text">{anime.episodes}</span>
                  </div>
                )}
                {anime.duration && (
                  <div className="flex items-center gap-3">
                    <span className="text-secondary">Duration</span>
                    <span className="ml-auto text-text">{anime.duration} min</span>
                  </div>
                )}
              </div>
            </div>

            {anime.genres.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {anime.genres.map((g) => (
                  <span key={g} className="px-3 py-1.5 rounded-lg bg-surface border border-border text-xs text-secondary">
                    {g}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-xl text-text">Episodes</h2>
            <span className="text-secondary text-sm">{episodes.length} episodes</span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12 gap-3">
            {episodes.map((ep) => (
              <button
                key={ep.ep_id}
                onClick={() =>
                  navigate(
                    `/player/${provider}/${aid}/${ep.ep_id}?title=${encodeURIComponent(anime.title)}&label=${encodeURIComponent(ep.label)}`,
                  )
                }
                className="aspect-square bg-surface border border-border rounded-lg flex flex-col items-center justify-center gap-1 px-2 py-2 text-xs hover:bg-accent hover:text-white hover:border-accent transition-colors"
              >
                <span className="font-medium">{ep.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
