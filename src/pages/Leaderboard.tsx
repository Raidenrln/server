import { useState, useMemo } from "react";
import axios from "axios";
import Footer from "../components/Footer";
import Topbar from "../components/Topbar";
import { useProfile } from "../context/ProfileContext";
import {
  LEADERBOARDS,
  PERIODS,
  formatPeriodLabel,
  type LeaderboardPeriod,
  type DistanceUnit,
} from "../lib/leaderboards";

interface LeaderboardEntry {
  rank: number;
  uuid: string;
  name: string;
  value: number;
  periodTimestamp: number | null;
}

interface MeEntry extends LeaderboardEntry {
  inTop: boolean;
}

interface LeaderboardResponse {
  id: string;
  label: string;
  category: string;
  period: LeaderboardPeriod;
  supportsPeriod: boolean;
  top: LeaderboardEntry[];
  me: MeEntry | null;
}

const API_BASE = "http://192.168.0.101:3000/api";

const Leaderboard = () => {
  const { profile } = useProfile();

  // Extract unique categories in order
  const categories = useMemo(() => {
    return Array.from(new Set(LEADERBOARDS.map((lb) => lb.category)));
  }, []);

  // Default category is "Movement" (where Total Distance lives) and default ID is "totaldistance"
  const [selectedCategory, setSelectedCategory] = useState<string>("Movement");
  const [selectedId, setSelectedId] = useState<string>("totaldistance");
  const [period, setPeriod] = useState<LeaderboardPeriod>("all");
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>("km");
  const [cache, setCache] = useState<Record<string, LeaderboardResponse>>({});
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Filter boards available in the active category tab
  const categoryBoards = useMemo(() => {
    return LEADERBOARDS.filter((lb) => lb.category === selectedCategory);
  }, [selectedCategory]);

  const cacheKey = selectedId ? `${selectedId}:${period}` : null;
  const data = cacheKey ? cache[cacheKey] : null;
  const selectedDef = selectedId
    ? (LEADERBOARDS.find((l) => l.id === selectedId) ?? null)
    : null;
  const isLoading = cacheKey ? loadingKey === cacheKey : false;

  const load = async (id: string, p: LeaderboardPeriod) => {
    const key = `${id}:${p}`;
    if (cache[key]) return;
    setLoadingKey(key);
    setError(null);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get<LeaderboardResponse>(
        `${API_BASE}/leaderboards/${id}`,
        {
          params: { period: p },
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        },
      );
      setCache((prev) => ({ ...prev, [key]: response.data }));
    } catch (err) {
      console.error(err);
      setError("Couldn't load this leaderboard.");
    } finally {
      setLoadingKey(null);
    }
  };

  // Automatically fetch Total Distance on component mount

  // When changing category tabs, switch active leaderboard to the first item in that category
  const handleCategorySelect = (cat: string) => {
    setSelectedCategory(cat);
    const firstInCat = LEADERBOARDS.find((lb) => lb.category === cat);
    if (firstInCat) {
      selectLeaderboard(firstInCat.id);
    }
  };

  const selectLeaderboard = (id: string) => {
    const def = LEADERBOARDS.find((l) => l.id === id);
    const nextPeriod: LeaderboardPeriod = def?.supportsPeriod ? period : "all";
    setSelectedId(id);
    setPeriod(nextPeriod);
    load(id, nextPeriod);
  };

  const selectPeriod = (p: LeaderboardPeriod) => {
    if (!selectedId) return;
    setPeriod(p);
    load(selectedId, p);
  };

  const formatValue = (value: number) =>
    selectedDef
      ? selectedDef.format(value, distanceUnit)
      : value.toLocaleString();

  return (
    <div className="min-h-screen w-full flex flex-col">
      <Topbar />

      <main className="flex-1 w-full px-6 pt-6 pb-10 max-[880px]:pt-24">
        <div className="w-full max-w-4xl mx-auto">
          <h1 className="font-pixel text-[15px] text-(--text) mb-4">
            Leaderboards
          </h1>

          {/* Category Tabs Header - Flex Wrap enabled */}
          <div className="flex flex-wrap gap-2 border-b border-(--border-light) pb-3 mb-4">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => handleCategorySelect(cat)}
                  className="font-mono text-xs px-4 py-2 border transition-all"
                  style={{
                    borderColor: active ? "var(--gold)" : "var(--border)",
                    background: active ? "var(--panel-raised)" : "var(--bg)",
                    color: active ? "var(--gold)" : "var(--text-muted)",
                    fontWeight: active ? "600" : "400",
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Sub-boards within the active category (if category has multiple boards) */}
          {categoryBoards.length > 1 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {categoryBoards.map((lb) => {
                const active = selectedId === lb.id;
                return (
                  <button
                    key={lb.id}
                    onClick={() => selectLeaderboard(lb.id)}
                    className="flex items-center gap-2 text-xs px-3 py-1.5 border transition-colors"
                    style={{
                      borderColor: active ? "var(--gold)" : "var(--border)",
                      background: active
                        ? "var(--panel-raised)"
                        : "transparent",
                      color: active ? "var(--text)" : "var(--text-muted)",
                    }}
                  >
                    <lb.icon className="h-3.5 w-3.5" />
                    <span>{lb.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Selected Board Rankings Display */}
          {selectedId && selectedDef && (
            <div className="border border-(--border-light) bg-(--bg) p-6">
              <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <selectedDef.icon className="h-5 w-5 text-(--gold)" />
                  <h2 className="font-pixel text-[13px] text-(--text)">
                    {selectedDef.label}
                  </h2>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  {/* Distance unit toggle — only shows for Total Distance */}
                  {selectedDef.supportsUnit && (
                    <div className="flex border border-(--border-light) overflow-hidden">
                      {(["blocks", "km"] as DistanceUnit[]).map((u) => (
                        <button
                          key={u}
                          onClick={() => setDistanceUnit(u)}
                          className="text-[10px] font-mono px-2.5 py-1.5"
                          style={{
                            background:
                              distanceUnit === u
                                ? "var(--panel-raised)"
                                : "transparent",
                            color:
                              distanceUnit === u
                                ? "var(--gold)"
                                : "var(--text-dim)",
                          }}
                        >
                          {u === "km" ? "km" : "blk"}
                        </button>
                      ))}
                    </div>
                  )}

                  {selectedDef.supportsPeriod && (
                    <div className="flex gap-1 border border-(--border) p-0.5">
                      {PERIODS.map((p) => {
                        const activeP = period === p.id;
                        return (
                          <button
                            key={p.id}
                            onClick={() => selectPeriod(p.id)}
                            className={`font-mono text-[11px] px-3 py-1.5 transition-colors ${
                              activeP ? "text-(--text)" : "text-(--text-muted)"
                            }`}
                            style={
                              activeP
                                ? {
                                    background: "var(--panel-raised)",
                                    borderBottom: "2px solid var(--gold)",
                                  }
                                : undefined
                            }
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {isLoading ? (
                <div className="flex flex-col gap-2 animate-pulse">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-10 bg-(--panel-raised) border border-(--border)"
                    />
                  ))}
                </div>
              ) : error ? (
                <div className="text-sm text-red-400 py-6 text-center">
                  {error}
                </div>
              ) : data ? (
                <>
                  {data.period !== "all" && (
                    <p className="font-mono text-[11px] text-(--text-muted) mb-3">
                      {formatPeriodLabel(
                        data.period,
                        data.top[0]?.periodTimestamp ?? null,
                      ) ?? "This period"}
                    </p>
                  )}

                  {data.top.length === 0 ? (
                    <div className="text-(--text-dim) text-sm py-10 text-center">
                      No rankings yet.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      {data.top.map((entry) => {
                        const isMe = profile && entry.uuid === profile.uuid;
                        return (
                          <div
                            key={entry.uuid}
                            className="flex items-center gap-3 px-3 py-2 border"
                            style={{
                              borderColor: isMe
                                ? "var(--gold-dim)"
                                : "var(--border)",
                              background: isMe
                                ? "var(--panel-raised)"
                                : undefined,
                            }}
                          >
                            <span
                              className="font-mono text-xs w-6 text-center"
                              style={{
                                color:
                                  entry.rank <= 3
                                    ? "var(--gold)"
                                    : "var(--text-muted)",
                              }}
                            >
                              #{entry.rank}
                            </span>
                            <img
                              src={`https://mc-heads.net/avatar/${entry.uuid}/24`}
                              alt=""
                              className="h-6 w-6 border border-(--border-light)"
                            />
                            <span className="flex-1 text-sm text-(--text) truncate">
                              {entry.name}
                            </span>
                            <span className="font-mono text-sm text-(--text)">
                              {formatValue(entry.value)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Your own rank */}
                  <div className="mt-5 pt-4 border-t border-(--border-light)">
                    {data.me ? (
                      <div
                        className="flex items-center gap-3 px-3 py-2 border"
                        style={{
                          borderColor: "var(--gold-dim)",
                          background: "var(--panel-raised)",
                        }}
                      >
                        <span
                          className="font-mono text-xs w-6 text-center"
                          style={{ color: "var(--gold)" }}
                        >
                          #{data.me.rank}
                        </span>
                        <img
                          src={`https://mc-heads.net/avatar/${data.me.uuid}/24`}
                          alt=""
                          className="h-6 w-6 border border-(--border-light)"
                        />
                        <span className="flex-1 text-sm text-(--text) truncate">
                          {data.me.name}
                        </span>
                        <span className="font-mono text-sm text-(--text)">
                          {formatValue(data.me.value)}
                        </span>
                      </div>
                    ) : (
                      <p className="font-mono text-[11px] text-(--text-dim) text-center">
                        You don't have a rank on this leaderboard yet.
                      </p>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Leaderboard;
