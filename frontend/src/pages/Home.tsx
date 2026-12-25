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
  const [featured, setFeatured] = useState<SearchResult | null>(null);
  const [trending, setTrending] = useState<SearchResult[]>([]);
  const [popular, setPopular] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const results = await api.search("naruto", undefined, false, false, 20);
        if (!cancelled) {
          setFeatured(results[0] || null);
          setTrending(results.slice(0, 6));
          setPopular(results.slice(0, 6));
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || "Failed to load home data");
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
    if (input?.value) navigate(`/search?q=${encodeURIComponent(input.value)}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg p-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="font-display font-bold text-3xl text-text mb-8">Home</h1>
          <Section title="Featured">
            <Skeleton className="h-[500px] w-full" />
          </Section>
          <Section title="Trending">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-[320px]" />
            ))}
          </Section>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className="max-w-7xl mx-auto p-6">
        {featured && (
          <div className="relative mb-10 rounded-2xl overflow-hidden h-[500px] w-full">
            <img
              src={featured.cover || "https://placehold.co/1200x675?text=Featured"}
              alt={featured.title}
              className="absolute inset-0 w-full h-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
            <div className="absolute bottom-0 left-0 p-8 w-full">
              <div className="flex items-center gap-2 mb-3">
                <span className="px-2 py-1 rounded bg-accent text-white text-xs font-medium">Featured</span>
                {featured.year && <span className="text-xs text-secondary">{featured.year}</span>}
              </div>
              <h1 className="font-display font-bold text-4xl text-text mb-2">{featured.title}</h1>
              <p className="text-secondary text-lg mb-6 max-w-2xl">
                Discover {featured.title} and more on baka-web.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() =>
                    navigate(`/anime/${featured.provider}/${featured.aid}?title=${encodeURIComponent(featured.title)}`)
                  }
                  className="flex items-center gap-2 bg-accent text-white px-6 py-3 rounded-xl font-semibold hover:bg-accent-hover transition-colors"
                >
                  <Play className="w-5 h-5" /> Watch
                </button>
                <button
                  onClick={() =>
                    navigate(`/anime/${featured.provider}/${featured.aid}?title=${encodeURIComponent(featured.title)}`)
                  }
                  className="px-6 py-3 rounded-xl bg-surface border border-border text-text hover:bg-muted transition-colors font-medium"
                >
                  Details
                </button>
              </div>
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
          {trending.map((anime) => (
            <AnimeCard
              key={anime.aid}
              anime={anime}
              cover={anime.cover || undefined}
              onClick={() =>
                navigate(`/anime/${anime.provider}/${anime.aid}?title=${encodeURIComponent(anime.title)}`)
              }
            />
          ))}
        </Section>

        <Section title="Popular" seeAll="/search?q=naruto">
          {popular.map((anime) => (
            <AnimeCard
              key={anime.aid}
              anime={anime}
              cover={anime.cover || undefined}
              onClick={() =>
                navigate(`/anime/${anime.provider}/${anime.aid}?title=${encodeURIComponent(anime.title)}`)
              }
            />
          ))}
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
