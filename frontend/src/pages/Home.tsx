"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Search, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { AnimeCard } from "@/components/AnimeCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/use-toast";
import { SearchResult } from "@/types";

interface SectionProps {
  title: string;
  children: React.ReactNode;
  seeAll?: string;
}

export function Section({ title, children, seeAll }: SectionProps) {
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-bold text-xl text-text">{title}</h2>
        {seeAll && (
          <a href={seeAll} className="text-sm text-accent hover:text-accent-hover font-medium">
            See all <ArrowRight className="w-3 h-3 ml-1 inline" />
          </a>
        )}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">{children}</div>
    </div>
  );
}

export default function Home() {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await api.search("naruto", undefined, false, false, 12);
        if (!cancelled) {
          setResults(data);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "Failed to load home page");
          toast("Failed to load home page", e.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [toast]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const input = form.elements.namedItem("q") as HTMLInputElement | undefined;
    if (input?.value) navigate("/search?q=" + encodeURIComponent(input.value));
  };

  const goToAnime = (provider: string, aid: string, title: string) => {
    navigate("/anime/" + provider + "/" + aid + "?title=" + encodeURIComponent(title));
  };

  const trendingItems = results.slice(1, 7);
  const popularItems = results.slice(7, 13);

  const trendingContent = loading
    ? [...Array(6)].map((_, i) => <Skeleton key={i} className="h-[320px]" />)
    : trendingItems.map((anime) => (
        <AnimeCard
          key={anime.aid}
          anime={anime}
          cover={anime.cover || undefined}
          onClick={() => goToAnime(anime.provider, anime.aid, anime.title)}
        />
      ));

  const popularContent = loading
    ? [...Array(6)].map((_, i) => <Skeleton key={i} className="h-[320px]" />)
    : popularItems.map((anime) => (
        <AnimeCard
          key={anime.aid}
          anime={anime}
          cover={anime.cover || undefined}
          onClick={() => goToAnime(anime.provider, anime.aid, anime.title)}
        />
      ));

  return (
    <div className="min-h-screen bg-bg">
      <div className="max-w-7xl mx-auto p-6">
        {results.length > 0 && (
          <div className="relative mb-10 rounded-2xl overflow-hidden h-[500px] w-full">
            <img
              src={results[0].cover || "https://placehold.co/1200x675?text=Featured"}
              alt={results[0].title}
              className="absolute inset-0 w-full h-full object-cover"
              loading="lazy"
              onError={(e) => {
                (e.target as HTMLImageElement).src = "https://placehold.co/1200x675?text=Featured";
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
            <div className="absolute bottom-0 left-0 p-8 w-full">
              <div className="flex items-center gap-2 mb-3">
                <span className="px-2 py-1 rounded bg-accent text-white text-xs font-medium">Featured</span>
                {results[0].year && <span className="text-xs text-secondary">{results[0].year}</span>}
              </div>
              <h1 className="font-display font-bold text-4xl text-text mb-2">{results[0].title}</h1>
              <p className="text-secondary text-lg mb-6 max-w-2xl">
                Watch {results[0].title} now on baka-web.
              </p>
              <button
                onClick={() => goToAnime(results[0].provider, results[0].aid, results[0].title)}
                className="flex items-center gap-2 bg-accent text-white px-6 py-3 rounded-xl font-semibold hover:bg-accent-hover transition-colors"
              >
                <Play className="w-5 h-5" /> Watch Now
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSearch} className="mb-10">
          <div className="relative max-w-2xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary" />
            <input
              name="q"
              type="text"
              placeholder="Search anime…"
              className="w-full bg-surface border border-border rounded-xl px-4 pl-11 py-3.5 text-text focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all"
            />
          </div>
        </form>

        <Section title="Trending" seeAll="/search?q=naruto">
          {trendingContent}
        </Section>

        <Section title="Popular" seeAll="/search?q=naruto">
          {popularContent}
        </Section>

        {error && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-4 text-red-400 text-sm">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
