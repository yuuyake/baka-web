"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";
import { SettingInfo } from "@/types";

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await api.settings();
        setSettings(data);
      } catch (e: any) {
        toast("Failed to load settings", e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [toast]);

  const updateSetting = async (key: string, value: any) => {
    setSaving((prev) => new Set([...prev, key]));
    try {
      const res = await api.setSetting(key, value);
      setSettings((prev) => prev.map((s) => (s.key === key ? { ...s, value: res.value } : s)));
      toast("Setting saved");
    } catch (e: any) {
      toast("Failed to save", e.message);
    } finally {
      setSaving((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  };

  const kindLabel = (kind: string) => {
    switch (kind) {
      case "bool": return "Toggle";
      case "choice": return "Select";
      case "number": return "Number";
      case "text": return "Text";
      default: return kind;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg p-6">
        <div className="max-w-3xl mx-auto">
          <h1 className="font-display font-bold text-2xl text-text mb-6">Settings</h1>
          <div className="space-y-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-6 animate-pulse">
                <div className="h-4 w-1/3 bg-surface rounded mb-4" />
                <div className="h-4 w-full bg-surface rounded" />
                <div className="h-4 w-2/3 bg-surface rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg p-6">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate("/")}
            className="p-2 hover:bg-surface rounded-lg text-secondary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <h1 className="font-display font-bold text-2xl text-text">Settings</h1>
        </div>

        <div className="space-y-6">
          {settings.map((setting) => (
            <div key={setting.key} className="bg-card border border-border rounded-xl p-6">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-medium text-text">{setting.key}</h3>
                  <p className="text-xs text-secondary">{setting.description}</p>
                </div>
                <span className="text-xs text-muted uppercase tracking-wider">{kindLabel(setting.kind)}</span>
              </div>
              {setting.kind === "bool" ? (
                <button
                  onClick={() => updateSetting(setting.key, !setting.value)}
                  disabled={saving.has(setting.key)}
                  className="flex items-center gap-2 w-full px-4 py-2 rounded-lg bg-surface border border-border text-text hover:bg-muted transition-colors"
                >
                  {setting.value ? <span className="text-accent">On</span> : <span className="text-secondary">Off</span>}
                  <span className="ml-auto text-xs text-muted">{saving.has(setting.key) ? "Saving…" : ""}</span>
                </button>
              ) : setting.kind === "choice" && setting.choices ? (
                <select
                  value={String(setting.value)}
                  onChange={(e) => {
                    const val = e.target.value;
                    const parsed = (setting.choices as any[]).includes(Number(val)) ? Number(val) : val;
                    updateSetting(setting.key, parsed);
                  }}
                  disabled={saving.has(setting.key)}
                  className="w-full px-4 py-2 rounded-lg bg-surface border border-border text-text focus:outline-none focus:border-accent"
                >
                  {(setting.choices as any[]).map((c) => (
                    <option key={String(c)} value={String(c)}>
                      {c}
                    </option>
                  ))}
                </select>
              ) : setting.kind === "number" ? (
                <input
                  type="number"
                  value={setting.value ?? ""}
                  onChange={(e) => updateSetting(setting.key, e.target.value ? Number(e.target.value) : 0)}
                  disabled={saving.has(setting.key)}
                  className="w-full px-4 py-2 rounded-lg bg-surface border border-border text-text focus:outline-none focus:border-accent"
                />
              ) : (
                <input
                  type="text"
                  value={String(setting.value ?? "")}
                  onChange={(e) => updateSetting(setting.key, e.target.value)}
                  disabled={saving.has(setting.key)}
                  className="w-full px-4 py-2 rounded-lg bg-surface border border-border text-text focus:outline-none focus:border-accent"
                />
              )}
            </div>
          ))}
        </div>

        <div className="mt-8 pt-6 border-t border-border">
          <h3 className="font-medium text-text mb-4">Configuration file</h3>
          <p className="text-xs text-secondary mb-4">
            Tokens and credentials are stored server-side in ~/.config/baka-cli/config.json and are never sent to the frontend.
          </p>
          <button
            onClick={() =>
              toast("Edit ~/.config/baka-cli/config.json directly on the server.")
            }
            className="text-xs text-accent hover:text-accent-hover underline flex items-center gap-1"
          >
            <span className="w-3 h-3" /> Edit config file
          </button>
        </div>
      </div>
    </div>
  );
}
