"use client";

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { LayoutDashboard, Heart, History, Settings, Film, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

const NAV_ITEMS = [
  { href: "/", icon: LayoutDashboard, label: "Home" },
  { href: "/watchlist", icon: Heart, label: "Watchlist" },
  { href: "/history", icon: History, label: "History" },
  { href: "/settings", icon: Settings, label: "Settings" },
  { href: "/system", icon: Film, label: "System" },
];

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <motion.div
      initial={{ x: "-100%" }}
      animate={{ x: open ? 0 : "-100%" }}
      exit={{ x: "-100%" }}
      transition={{ type: "spring", damping: 25, stiffness: 300 }}
      className={cn(
        "fixed inset-y-0 left-0 w-64 bg-surface border-r border-border z-50 flex flex-col shadow-xl",
        collapsed && "hidden",
      )}
    >
      <div className="flex items-center justify-between p-6 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
            <span className="text-white font-bold text-sm">B</span>
          </div>
          <span className="font-display font-bold text-xl tracking-tight text-text">baka-web</span>
        </div>
        <button onClick={() => setOpen(false)} className="p-2 hover:bg-surface rounded-md text-secondary">
          <X className="w-5 h-5" />
        </button>
      </div>
      <nav className="flex-1 px-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.href}
              onClick={() => {
                navigate(item.href);
                setOpen(false);
              }}
              className="flex items-center gap-3 w-full px-4 py-3 rounded-lg text-sm font-medium transition-colors text-secondary hover:text-text hover:bg-surface"
            >
              <Icon className="w-5 h-5" />
              {item.label}
            </button>
          );
        })}
      </nav>
    </motion.div>
  );
}

export function SidebarTrigger() {
  return (
    <button className="p-2 mr-2 text-secondary hover:text-text lg:hidden">
      <Menu className="w-6 h-6" />
    </button>
  );
}
