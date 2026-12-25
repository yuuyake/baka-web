"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  ChevronLeft,
  AlertCircle,
  Subtitles,
} from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";

const QUALITIES = [360, 480, 720, 1080];

export default function PlayerPage() {
  const { provider, aid, epId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const title = searchParams.get("title") || "";
  const label = searchParams.get("label") || "Episode";
  const epNum = label.replace(/\D/g, "") || "1";

  const [stream, setStream] = useState<{ url: string; headers: Record<string, string>; subtitle?: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quality, setQuality] = useState(720);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isBuffering, setIsBuffering] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadStream = useCallback(async () => {
    if (!provider || !aid || !epId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.stream(provider, aid, epId, quality, false);
      setStream({ url: data.url, headers: data.headers, subtitle: data.subtitle });
    } catch (e: any) {
      setError(e.message || "Failed to load stream");
      toast("Playback error", e.message || "Try switching source or quality.");
    } finally {
      setLoading(false);
    }
  }, [provider, aid, epId, quality, toast]);

  useEffect(() => {
    loadStream();
  }, [loadStream]);

  const retry = () => {
    loadStream();
  };

  const handleLoadedMetadata = () => {
    const v = videoRef.current;
    if (v) setDuration(v.duration);
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (v) setCurrentTime(v.currentTime);
  };

  const handlePlay = () => setIsPaused(false);
  const handlePause = () => setIsPaused(true);
  const handleWaiting = () => setIsBuffering(true);
  const handleCanPlay = () => setIsBuffering(false);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play();
    else v.pause();
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    if (isMuted) {
      v.muted = false;
      setIsMuted(false);
      setVolume(volume);
    } else {
      v.muted = true;
      setIsMuted(true);
    }
  };

  const setVolumeLevel = (val: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = false;
    v.volume = val;
    setVolume(val);
    setIsMuted(false);
  };

  const seek = (delta: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(duration, v.currentTime + delta));
  };

  const toggleFullscreen = () => {
    const v = videoRef.current;
    if (!v) return;
    if (!document.fullscreenElement) {
      v.requestFullscreen?.();
      setFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setFullscreen(false);
    }
  };

  const resetControlsTimer = () => {
    if (controlsTimer.current) clearTimeout(controlsTimer.current);
    setShowControls(true);
    if (!isPaused && !isBuffering) {
      controlsTimer.current = setTimeout(() => setShowControls(false), 3000);
    }
  };

  useEffect(() => {
    const container = document.getElementById("player-container");
    const handler = () => resetControlsTimer();
    container?.addEventListener("mousemove", handler);
    return () => container?.removeEventListener("mousemove", handler);
  }, []);

  const goBack = () => {
    navigate('/anime/' + provider + '/' + aid + '?title=' + encodeURIComponent(title));
  };

  const prevEpisode = () => {
    const n = parseInt(epNum) - 1;
    if (n < 1) return;
    navigate('/player/' + provider + '/' + aid + '/' + epId + '?title=' + encodeURIComponent(title) + '&label=Episode ' + n);
  };

  const nextEpisode = () => {
    const n = parseInt(epNum) + 1;
    navigate('/player/' + provider + '/' + aid + '/' + epId + '?title=' + encodeURIComponent(title) + '&label=Episode ' + n);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex flex-col items-center justify-center">
        <div className="w-10 h-10 text-accent rounded-full border-2 border-current border-t-transparent animate-spin" />
        <p className="mt-4 text-secondary">Loading stream…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-bg flex flex-col items-center justify-center text-center p-6">
        <div className="bg-card border border-border rounded-2xl p-8 max-w-md w-full">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="font-semibold text-text mb-2">Playback error</h2>
          <p className="text-secondary mb-6">{error}</p>
          <div className="flex gap-3">
            <button onClick={retry} className="flex-1 bg-accent text-white py-3 rounded-xl font-semibold hover:bg-accent-hover">
              Retry
            </button>
            <button onClick={goBack} className="px-6 py-3 rounded-xl bg-surface border border-border text-text hover:bg-muted">
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!stream) return null;

  return (
    <div className="min-h-screen bg-black">
      <div id="player-container" className="relative w-full h-full flex flex-col">
        <div className="flex-1 flex items-center justify-center bg-black relative">
          <video
            ref={videoRef}
            className="w-full h-full object-fill"
            src={stream.url}
            crossOrigin="anonymous"
            autoPlay
            controls={false}
            onLoadedMetadata={handleLoadedMetadata}
            onTimeUpdate={handleTimeUpdate}
            onPlay={handlePlay}
            onPause={handlePause}
            onWaiting={handleWaiting}
            onCanPlay={handleCanPlay}
            onClick={togglePlay}
          />
          {stream.subtitle && subtitlesEnabled && (
            <track kind="subtitles" src={stream.subtitle} label="English" default />
          )}

          <div
            className="absolute inset-0 flex items-center justify-center group"
            onMouseMove={resetControlsTimer}
            onMouseLeave={() => {
              if (!isPaused && !isBuffering) setShowControls(false);
            }}
          >
            <div className="flex items-center justify-center">
              <div
                className="w-14 h-14 rounded-full bg-black/60 backdrop-blur flex items-center justify-center hover:bg-black/80 transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  togglePlay();
                }}
              >
                {isBuffering ? (
                  <div className="w-6 h-6 text-white rounded-full border-2 border-current border-t-transparent animate-spin" />
                ) : (
                  <Play className="w-6 h-6 text-white ml-1" />
                )}
              </div>
            </div>

            {!isPaused && !isBuffering && showControls && (
              <div className="absolute left-1/2 -translate-x-1/2 bottom-24 z-20">
                <button
                  onClick={() => seek(-10)}
                  className="w-10 h-10 rounded-full bg-black/60 backdrop-blur flex items-center justify-center text-white hover:bg-black/80 transition-colors"
                >
                  <SkipBack className="w-5 h-5" />
                </button>
              </div>
            )}
            {!isPaused && !isBuffering && showControls && (
              <div className="absolute right-1/2 -translate-x-1/2 bottom-24 z-20">
                <button
                  onClick={() => seek(10)}
                  className="w-10 h-10 rounded-full bg-black/60 backdrop-blur flex items-center justify-center text-white hover:bg-black/80 transition-colors"
                >
                  <SkipForward className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>

          <div
            className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 via-transparent to-transparent z-20"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-secondary">
                  {Math.floor(currentTime / 60)}:{String(Math.floor(currentTime % 60)).padStart(2, "0")}
                </span>
                <div className="flex-1 h-1 bg-gray-700 rounded overflow-hidden group/cursor cursor-pointer" onMouseMove={resetControlsTimer}>
                  <div className="h-full bg-accent" style={{ width: duration ? (currentTime / duration) * 100 : 0 }} />
                </div>
                <span className="text-xs text-secondary">
                  {duration ? Math.floor(duration / 60) + ":" + String(Math.floor(duration % 60)).padStart(2, "0") : "--:--"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <button
                    onClick={togglePlay}
                    className="w-10 h-10 rounded-full bg-white/10 backdrop-blur flex items-center justify-center text-white hover:bg-white/20 transition-colors"
                  >
                    {isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
                  </button>
                  <button
                    onClick={prevEpisode}
                    className="w-8 h-8 rounded-full bg-white/10 backdrop-blur flex items-center justify-center text-white hover:bg-white/20 transition-colors opacity-50"
                    disabled={parseInt(epNum) <= 1}
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                  <button
                    onClick={nextEpisode}
                    className="w-8 h-8 rounded-full bg-white/10 backdrop-blur flex items-center justify-center text-white hover:bg-white/20 transition-colors"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-4">
                  <button
                    onClick={toggleMute}
                    className="w-8 h-8 rounded-full bg-white/10 backdrop-blur flex items-center justify-center text-white hover:bg-white/20 transition-colors"
                  >
                    {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <div className="w-24 h-1 bg-gray-700 rounded overflow-hidden relative group">
                    <div className="h-full bg-accent" style={{ width: volume * 100 }} />
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={volume}
                      onChange={(e) => setVolumeLevel(parseFloat(e.target.value))}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer accent-accent"
                    />
                  </div>
                  <button
                    onClick={() => setSubtitlesEnabled((s) => !s)}
                    className={`w-8 h-8 rounded-full bg-white/10 backdrop-blur flex items-center justify-center text-white hover:bg-white/20 transition-colors ${subtitlesEnabled ? "bg-accent" : ""}`}
                  >
                    <Subtitles className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      const idx = QUALITIES.findIndex((q) => q === quality);
                      const next = QUALITIES[(idx + 1) % QUALITIES.length];
                      setQuality(next);
                      loadStream();
                    }}
                    className="w-8 h-8 rounded-full bg-white/10 backdrop-blur flex items-center justify-center text-white hover:bg-white/20 transition-colors"
                  >
                    <span className="text-[10px] font-medium">{quality}p</span>
                  </button>
                  <button
                    onClick={toggleFullscreen}
                    className="w-8 h-8 rounded-full bg-white/10 backdrop-blur flex items-center justify-center text-white hover:bg-white/20 transition-colors"
                  >
                    {fullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="h-16 bg-black/80 backdrop-blur border-t border-white/10 flex items-center justify-between px-6 z-10">
          <div className="flex items-center gap-3" onClick={goBack}>
            <ChevronLeft className="w-4 h-4 text-secondary" />
            <div>
              <div className="text-sm font-medium text-text">{title}</div>
              <div className="text-xs text-secondary">{label}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-secondary">
            <div className="flex items-center gap-1">
              <span>{Math.floor(currentTime / 60)}:{String(Math.floor(currentTime % 60)).padStart(2, "0")}</span>
            </div>
            <span className="px-2 py-0.5 rounded bg-white/10">{quality}p</span>
            <span>SUB</span>
          </div>
        </div>
      </div>
    </div>
  );
}
