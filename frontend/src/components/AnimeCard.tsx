import { motion } from "framer-motion";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { SearchResult } from "@/types";

interface AnimeCardProps {
  anime: SearchResult;
  cover?: string;
  onClick: () => void;
  className?: string;
}

export function AnimeCard({ anime, cover, onClick, className }: AnimeCardProps) {
  return (
    <motion.div
      whileHover={{ y: -6 }}
      whileTap={{ scale: 0.98 }}
      className={cn("group relative overflow-hidden rounded-xl bg-card border border-border cursor-pointer", className)}
      onClick={onClick}
    >
      <div className="relative aspect-[2/3] overflow-hidden">
        <img
          src={cover || "https://placehold.co/400x600?text=Anime"}
          alt={anime.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
          <div className="w-full h-10 rounded-lg bg-black/60 flex items-center justify-center gap-2">
            <Play className="w-5 h-5 text-white" />
            <span className="text-xs font-medium text-white">Watch</span>
          </div>
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-text leading-tight group-hover:text-accent transition-colors">{anime.title}</h3>
        {anime.year && (
          <p className="text-xs text-secondary mt-1">{anime.year}</p>
        )}
      </div>
    </motion.div>
  );
}
