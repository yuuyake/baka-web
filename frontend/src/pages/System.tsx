"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";

export default function SystemPage() {
  const [info, setInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await api.system();
        setInfo(data);
      } catch (e: any) {
        toast("Failed to load diagnostics", e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [toast]);

  if (loading) {
    return (
      <div className="min-h-screen bg-bg p-6">
        <div className="max-w-4xl mx-auto">
          <h1 className="font-display font-bold text-2xl text-text mb-6">System</h1>
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-6 animate-pulse">
                <div className="h-4 w-1/3 bg-surface rounded mb-4" />
                <div className="h-4 w-full bg-surface rounded" />
                <div className="h-4 w-1/2 bg-surface rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const health: any[] = info?.provider_health || [];

  return (
    <div className="min-h-screen bg-bg p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate("/")}
            className="p-2 hover:bg-surface rounded-lg text-secondary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <h1 className="font-display font-bold text-2xl text-text">System</h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center text-accent">
                <span className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-secondary">Version</p>
                <p className="font-medium text-text">{info?.version || "—"}</p>
              </div>
            </div>
          </div>
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center text-accent">
                <span className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-secondary">Trackers</p>
                <p className="font-medium text-text">
                  {info?.trackers?.length ? info.trackers.join(", ") : "None connected"}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center text-accent">
                <span className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-secondary">Providers</p>
                <p className="font-medium text-text">{health.length}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="border-b border-border px-6 py-4">
            <h2 className="font-medium text-text">Provider Health</h2>
            <p className="text-xs text-secondary mt-1">
              Runs search → episodes → stream against every provider (same as `baka-cli --doctor`).
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-6 py-3 text-xs font-medium text-secondary uppercase">Provider</th>
                  <th className="px-6 py-3 text-xs font-medium text-secondary uppercase">Search</th>
                  <th className="px-6 py-3 text-xs font-medium text-secondary uppercase">Episodes</th>
                  <th className="px-6 py-3 text-xs font-medium text-secondary uppercase">Stream</th>
                  <th className="px-6 py-3 text-xs font-medium text-secondary uppercase">Notes</th>
                </tr>
              </thead>
              <tbody>
                {health.map((h) => (
                  <tr key={h.name} className="border-b border-border/50">
                    <td className="px-6 py-4">
                      <span className="font-medium text-text">{h.name}</span>
                    </td>
                    <td className="px-6 py-4 text-xs">
                      <span className={h.search.includes("ok") ? "text-green-400" : "text-red-400"}>
                        {h.search}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs">
                      <span className={h.episodes.includes("ok") ? "text-green-400" : "text-red-400"}>
                        {h.episodes}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs">
                      <span className={h.stream.includes("ok") ? "text-green-400" : "text-red-400"}>
                        {h.stream}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-secondary">{h.notes || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-8 flex items-center gap-3">
          <button
            onClick={() => {
              setLoading(true);
              api.system().then((d) => { setInfo(d); setLoading(false); }).catch(() => setLoading(false));
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-surface border border-border text-text hover:bg-muted transition-colors"
          >
            <span className="w-4 h-4" /> Refresh
          </button>
        </div>
      </div>
    </div>
  );
}
