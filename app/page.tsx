"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "../lib/supabaseClient";

const MOODS = [
  { label: "Calm", color: "#22c55e" },
  { label: "Heavy", color: "#64748b" },
  { label: "Happy", color: "#eab308" },
  { label: "Sad", color: "#3b82f6" },
  { label: "Angry", color: "#ef4444" },
];

const DEMO_STORAGE_KEY = "app365_demo_entries";

/* ---------- TYPES ---------- */
type Entry = {
  date: string;
  content: string;
  mood: string | null;
};

/* ---------- DATE HELPERS ---------- */
function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/* ---------- MAIN PAGE ---------- */
export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [todayEntry, setTodayEntry] = useState("");
  const [selectedEntry, setSelectedEntry] = useState<Entry | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [mood, setMood] = useState("Calm");
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const today = formatLocalDate(new Date());

  /* ---------- INIT USER + DATA ---------- */
  useEffect(() => {
    const client = supabase;
    if (!client) {
      return;
    }

    let active = true;

    const loadEntries = async (userId: string) => {
      const { data, error } = await client
        .from("entries")
        .select("date, content, mood")
        .eq("user_id", userId);

      if (!active) return;

      if (error) {
        setStatusMessage(error.message);
        return;
      }

      setEntries((data as Entry[]) ?? []);
    };

    const init = async () => {
      const {
        data: { user: currentUser },
      } = await client.auth.getUser();

      if (!active) return;

      if (!currentUser) {
        setLoading(false);
        return;
      }

      setUser(currentUser);
      await loadEntries(currentUser.id);
      if (active) {
        setLoading(false);
      }
    };

    init();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        await loadEntries(nextUser.id);
      } else {
        setEntries([]);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const enterDemoMode = () => {
    try {
      const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
      const saved = raw ? (JSON.parse(raw) as Entry[]) : [];
      setEntries(Array.isArray(saved) ? saved : []);
    } catch {
      setEntries([]);
    }
    setStatusMessage(null);
    setDemoMode(true);
  };

  const signOut = async () => {
    if (demoMode) {
      setDemoMode(false);
      setEntries([]);
      setSelectedEntry(null);
      return;
    }

    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setEntries([]);
    setSelectedEntry(null);
  };

  if (loading) {
    return <p style={{ padding: 40 }}>Loading…</p>;
  }

  if (!user && !demoMode) {
    return <Auth onStartDemo={enterDemoMode} />;
  }

  /* ---------- HELPERS ---------- */
  const entryMap = new Map(entries.map((e) => [e.date, e]));

  const calculateStreak = () => {
    let streak = 0;
    const cursor = parseLocalDate(today);

    if (!entryMap.has(today)) {
      cursor.setDate(cursor.getDate() - 1);
    }

    while (true) {
      const dateStr = formatLocalDate(cursor);
      if (entryMap.has(dateStr)) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }

    return streak;
  };

  const streak = calculateStreak();

  const submitToday = async () => {
    const trimmed = todayEntry.trim();
    if (!trimmed || saving) return;

    setStatusMessage(null);
    setSaving(true);

    try {
      if (demoMode || !supabase || !user) {
        if (entryMap.has(today)) {
          setStatusMessage("Already written today.");
          return;
        }
        const nextEntries = [...entries, { date: today, content: trimmed, mood }];
        setEntries(nextEntries);
        try {
          window.localStorage.setItem(
            DEMO_STORAGE_KEY,
            JSON.stringify(nextEntries)
          );
        } catch {
          // Ignore storage quota errors in demo mode
        }
        setTodayEntry("");
        return;
      }

      const { error } = await supabase.from("entries").insert({
        user_id: user.id,
        date: today,
        content: trimmed,
        mood,
      });

      if (error) {
        setStatusMessage("Already written today.");
        return;
      }

      setEntries([...entries, { date: today, content: trimmed, mood }]);
      setTodayEntry("");
    } finally {
      setSaving(false);
    }
  };

  /* ---------- BUILD YEAR GRID ---------- */
  const currentYear = new Date().getFullYear();
  const totalDays = isLeapYear(currentYear) ? 366 : 365;
  const start = new Date(currentYear, 0, 1);
  const days = Array.from({ length: totalDays }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return formatLocalDate(d);
  });

  /* ---------- UI ---------- */
  return (
    <main style={{ padding: 24, maxWidth: 480, margin: "0 auto" }}>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700 }}>365</h1>
          {demoMode && (
            <span style={{ fontSize: 12, color: "#64748b" }}>
              Local Demo Mode (saved in this browser)
            </span>
          )}
        </div>
        <button
          onClick={signOut}
          style={{
            padding: "6px 12px",
            borderRadius: 6,
            border: "1px solid #cbd5e1",
            cursor: "pointer",
            fontSize: 13,
          }}
        >
          {demoMode ? "Exit Demo" : "Sign out"}
        </button>
      </header>

      {statusMessage && (
        <p style={{ marginBottom: 12, color: "#ef4444", fontSize: 14 }}>
          {statusMessage}
        </p>
      )}

      {/* TODAY INPUT */}
      {!entryMap.has(today) && (
        <div style={{ marginBottom: 20 }}>
          <textarea
            placeholder="Write today…"
            value={todayEntry}
            onChange={(e) => setTodayEntry(e.target.value)}
            style={{
              width: "100%",
              height: 80,
              padding: 10,
              borderRadius: 8,
              border: "1px solid #cbd5e1",
            }}
          />

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              marginTop: 8,
            }}
          >
            {MOODS.map((m) => (
              <button
                key={m.label}
                type="button"
                onClick={() => setMood(m.label)}
                style={{
                  padding: "6px 10px",
                  borderRadius: 999,
                  border:
                    mood === m.label ? "2px solid #000" : "1px solid #ccc",
                  backgroundColor: m.color,
                  color: "#000",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          <button
            onClick={submitToday}
            disabled={saving || !todayEntry.trim()}
            style={{
              marginTop: 10,
              padding: "8px 16px",
              borderRadius: 8,
              backgroundColor: "#2563eb",
              color: "#ffffff",
              fontWeight: 600,
              cursor: saving || !todayEntry.trim() ? "not-allowed" : "pointer",
              opacity: saving || !todayEntry.trim() ? 0.6 : 1,
            }}
          >
            {saving ? "Saving…" : "Save today"}
          </button>
        </div>
      )}

      {entryMap.has(today) && (
        <p style={{ marginBottom: 8 }}>Today is already written ✅</p>
      )}

      <p style={{ marginBottom: 16, fontWeight: 600 }}>
        {streak > 0 ? `🔥 ${streak} day streak` : "🧊 No active streak"}
      </p>

      {/* 365 CIRCULAR GRID */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gap: 8,
        }}
      >
        {days.map((date) => {
          const entry = entryMap.get(date);
          const isFuture = date > today;
          const isToday = date === today;
          const isPast = date < today;
          const dayNumber = parseLocalDate(date).getDate();
          const moodColor =
            entry && entry.mood
              ? MOODS.find((m) => m.label === entry.mood)?.color ?? "#22c55e"
              : "#22c55e";

          return (
            <div
              key={date}
              title={date}
              onClick={() => entry && setSelectedEntry(entry)}
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                backgroundColor: isFuture
                  ? "#be4444ff"
                  : entry
                  ? moodColor
                  : isPast
                  ? "#94a3b8"
                  : "#94a3b8",
                border: isToday ? "3px solid #2563eb" : "none",
                cursor: entry ? "pointer" : "default",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 12,
                fontWeight: 600,
                color: "#ffffff",
                userSelect: "none",
              }}
            >
              {dayNumber}
            </div>
          );
        })}
      </div>

      {/* READ ENTRY PANEL */}
      {selectedEntry && (
        <div
          style={{
            marginTop: 24,
            padding: 16,
            border: "1px solid #ddd",
            borderRadius: 8,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <strong style={{ color: "#2563eb" }}>{selectedEntry.date}</strong>
            {selectedEntry.mood && (
              <span style={{ fontSize: 12, fontWeight: 600 }}>
                {selectedEntry.mood}
              </span>
            )}
          </div>
          <p style={{ marginTop: 8 }}>{selectedEntry.content}</p>
          <button
            onClick={() => setSelectedEntry(null)}
            style={{
              marginTop: 12,
              padding: "6px 12px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              cursor: "pointer",
            }}
          >
            Close
          </button>
        </div>
      )}
    </main>
  );
}

/* ---------- AUTH ---------- */
function Auth({ onStartDemo }: { onStartDemo: () => void }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const signIn = async () => {
    if (!supabase) return;
    setMessage(null);
    const { error } = await supabase.auth.signInWithOtp({ email });
    if (error) setMessage(error.message);
    else setMessage("Check your email for the login link.");
  };

  return (
    <main style={{ padding: 40, maxWidth: 480, margin: "0 auto" }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>365</h1>
      <p style={{ color: "#64748b", marginBottom: 20 }}>
        One minute a day. No edits. No filters. Just you.
      </p>

      {isSupabaseConfigured ? (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input
            type="email"
            placeholder="Enter email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{
              padding: 8,
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              flex: 1,
              minWidth: 200,
            }}
          />
          <button
            onClick={signIn}
            style={{
              padding: "8px 16px",
              borderRadius: 6,
              backgroundColor: "#2563eb",
              color: "#ffffff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Login
          </button>
        </div>
      ) : (
        <div
          style={{
            padding: 16,
            borderRadius: 8,
            border: "1px solid #cbd5e1",
            marginBottom: 16,
          }}
        >
          <p style={{ fontWeight: 600, marginBottom: 6 }}>
            Supabase environment variables not set
          </p>
          <p style={{ fontSize: 14, color: "#64748b", marginBottom: 12 }}>
            Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{" "}
            <code>.env.local</code> (see <code>.env.example</code>) for email
            login &amp; cloud storage, or use Local Demo Mode right now.
          </p>
          <button
            onClick={onStartDemo}
            style={{
              padding: "8px 16px",
              borderRadius: 6,
              backgroundColor: "#2563eb",
              color: "#ffffff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Continue in Local Demo Mode
          </button>
        </div>
      )}

      {isSupabaseConfigured && (
        <div style={{ marginTop: 16 }}>
          <button
            onClick={onStartDemo}
            style={{
              padding: "6px 12px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              cursor: "pointer",
              fontSize: 13,
            }}
          >
            Continue in Local Demo Mode
          </button>
        </div>
      )}

      {message && (
        <p style={{ marginTop: 12, fontSize: 14, color: "#2563eb" }}>
          {message}
        </p>
      )}
    </main>
  );
}
