"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { CheckCircle2, Info, Sparkles, X, XCircle } from "lucide-react";
import { fetchUsers } from "@/lib/api";
import type { User } from "@/lib/types";

export interface ToastItem {
  id: number;
  message: string;
  tone: "success" | "error" | "info";
}

interface ComingSoonInfo {
  title: string;
  description: string;
}

interface AppContextValue {
  users: User[];
  currentUser: User | null;
  usersLoading: boolean;
  setCurrentUserId: (id: number) => void;
  showToast: (message: string, tone?: ToastItem["tone"]) => void;
  openComingSoon: (title: string, description: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE_KEY = "staylo_user_id";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [usersLoading, setUsersLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [comingSoon, setComingSoon] = useState<ComingSoonInfo | null>(null);

  useEffect(() => {
    let active = true;
    fetchUsers()
      .then((list) => {
        if (!active) return;
        setUsers(list);
        const saved = window.localStorage.getItem(STORAGE_KEY);
        const parsed = saved ? Number(saved) : NaN;
        const matched = list.find((u) => u.id === parsed);
        // Default to first seeded guest (Sofia Chen) so bookings & wishlist work immediately
        const fallback = list.find((u) => !u.is_host) ?? list[0] ?? null;
        if (matched) {
          setSelectedUserId(matched.id);
        } else if (fallback) {
          setSelectedUserId(fallback.id);
          window.localStorage.setItem(STORAGE_KEY, String(fallback.id));
        }
      })
      .catch(() => {
        // Users endpoint unavailable; stays null until reloaded
      })
      .finally(() => {
        if (active) setUsersLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const setCurrentUserId = useCallback((id: number) => {
    setSelectedUserId(id);
    window.localStorage.setItem(STORAGE_KEY, String(id));
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastItem["tone"] = "info") => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3600);
    },
    []
  );

  const openComingSoon = useCallback((title: string, description: string) => {
    setComingSoon({ title, description });
  }, []);

  const currentUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) ?? null,
    [users, selectedUserId]
  );

  const value = useMemo(
    () => ({
      users,
      currentUser,
      usersLoading,
      setCurrentUserId,
      showToast,
      openComingSoon,
    }),
    [users, currentUser, usersLoading, setCurrentUserId, showToast, openComingSoon]
  );

  return (
    <AppContext.Provider value={value}>
      {children}

      {/* Global Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center gap-3 rounded-xl bg-[#222222] text-white px-4 py-3 text-sm shadow-xl border border-white/10"
          >
            {toast.tone === "success" && (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            {toast.tone === "error" && (
              <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            {toast.tone === "info" && (
              <Info className="w-4 h-4 text-sky-400 shrink-0" />
            )}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() =>
                setToasts((prev) => prev.filter((item) => item.id !== toast.id))
              }
              className="text-white/60 hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Coming Soon Placeholder Modal */}
      {comingSoon && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setComingSoon(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#ebebeb] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#fff0f3] px-3 py-1 text-xs font-semibold text-[#ff385c]">
                <Sparkles className="w-3.5 h-3.5" />
                Coming Soon
              </div>
              <button
                type="button"
                onClick={() => setComingSoon(null)}
                className="rounded-full p-1.5 hover:bg-[#f7f7f7] text-[#222222]"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-[#222222]">
                {comingSoon.title}
              </h3>
              <p className="text-sm text-[#717171] leading-relaxed">
                {comingSoon.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setComingSoon(null)}
              className="w-full rounded-xl bg-[#222222] py-2.5 text-sm font-semibold text-white hover:bg-black transition"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used within AppProvider");
  }
  return ctx;
}
