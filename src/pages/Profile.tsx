import { useMemo, useState } from "react";
import Footer from "../components/Footer";
import Topbar from "../components/Topbar";
import AchievementModal from "../components/AchievementModal";
import StatModal from "../components/StatsModal";
import { useProfile } from "../context/ProfileContext";
import { Lock, Check, Clock, Footprints } from "lucide-react";
import {
  ADVANCEMENT_META,
  CATEGORY_COLOR,
  CATEGORY_LABEL,
  type AdvancementCategory,
  shortKey,
} from "../lib/advancements";
import {
  STAT_CARDS,
  STAT_CATEGORY_COLOR,
  STAT_CATEGORY_LABEL,
  type StatCategory,
  formatPlaytime,
  formatDistance,
  formatCount,
  totalDistanceCm,
  type RawStats,
  type DistanceUnit,
} from "../lib/stats";

const TABS: ("all" | AdvancementCategory)[] = [
  "all",
  "story",
  "nether",
  "end",
  "adventure",
  "husbandry",
];
const STAT_TABS: ("all" | StatCategory)[] = [
  "all",
  "general",
  "movement",
  "combat",
  "blocks",
];
const VIEWS = ["achievements", "stats"] as const;
type View = (typeof VIEWS)[number];

const Profile = () => {
  const { profile, loading } = useProfile();
  const [view, setView] = useState<View>("achievements");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [selectedStatId, setSelectedStatId] = useState<string | null>(null);
  const [tab, setTab] = useState<"all" | AdvancementCategory>("all");
  const [statTab, setStatTab] = useState<"all" | StatCategory>("all");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "done" | "undone">("all");
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>("km");

  const entries = useMemo(() => {
    if (!profile) return [];
    return Object.keys(ADVANCEMENT_META).map((key) => {
      const rawKey = `minecraft:${key}`;
      const data = profile.advancements[rawKey] as
        | { done: boolean; criteria: Record<string, string> }
        | undefined;
      return [rawKey, data ?? { done: false, criteria: {} }] as [
        string,
        { done: boolean; criteria: Record<string, string> },
      ];
    });
  }, [profile]);

  const overallDone = entries.filter(([, v]) => (v as any).done).length;
  const overallTotal = entries.length;

  const filtered = useMemo(() => {
    return entries.filter(([key, value]) => {
      const meta = ADVANCEMENT_META[shortKey(key)];
      const done = (value as any).done;
      if (tab !== "all" && meta?.category !== tab) return false;
      if (status === "done" && !done) return false;
      if (status === "undone" && done) return false;
      if (search) {
        const title = meta?.title ?? key.split("/").pop() ?? "";
        if (!title.toLowerCase().includes(search.toLowerCase())) return false;
      }
      return true;
    });
  }, [entries, tab, status, search]);

  const rawStats: RawStats = profile?.stats?.stats ?? {};
  const playTimeTicks = rawStats["minecraft:custom"]?.["minecraft:play_time"];
  const distanceCm = totalDistanceCm(rawStats["minecraft:custom"]);

  const filteredStatCards = useMemo(() => {
    return STAT_CARDS.filter(
      (c) => statTab === "all" || c.category === statTab,
    );
  }, [statTab]);

  return (
    <div className="min-h-screen w-full flex flex-col max-[880px]:pt-20">
      <Topbar />

      <main className="flex-1 w-full px-6 pt-6 pb-10 ">
        <div className="w-full max-w-6xl mx-auto flex flex-col md:flex-row gap-2">
          {/* Profile Section */}
          <div className="w-full md:w-1/3 p-6 text-white flex flex-col items-center border border-(--border-light) bg-(--bg) h-fit">
            {loading ? (
              <div className="w-full flex flex-col items-center animate-pulse">
                <div className="h-20 w-20 bg-(--panel-raised) border border-(--border-light) mb-3" />
                <div className="h-4 w-28 bg-(--panel-raised) rounded mb-6" />
                <div className="w-full flex flex-col gap-4">
                  <div className="h-10 bg-(--panel-raised) w-full rounded" />
                  <div className="h-10 bg-(--panel-raised) w-full rounded" />
                  <div className="h-3 bg-(--panel-raised) w-full rounded" />
                </div>
              </div>
            ) : !profile ? (
              <div className="py-10 text-center font-mono text-xs text-red-400">
                Profile not found.
              </div>
            ) : (
              <>
                <div className="h-20 w-20 border border-(--border-light) mb-3">
                  <img
                    src={`https://mc-heads.net/avatar/${profile.uuid}/80`}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="font-semibold font-pixel text-[13px]">
                  {profile.name}
                </span>

                {/* Progress bar — now directly under the name */}
                <div className="w-full mt-4">
                  <div className="flex items-center justify-between font-mono text-[11px] text-(--text-muted) mb-1">
                    <span>Advancements</span>
                    <span
                      style={{
                        color:
                          overallDone === overallTotal
                            ? "var(--gold)"
                            : "var(--text)",
                      }}
                    >
                      {overallDone}/{overallTotal}
                    </span>
                  </div>
                  <div className="h-2 bg-black border border-black">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${(overallDone / overallTotal) * 100}%`,
                        background:
                          "repeating-linear-gradient(90deg, var(--gold), var(--gold) 6px, var(--gold-dim) 6px, var(--gold-dim) 12px)",
                      }}
                    />
                  </div>
                </div>

                <div className="w-full mt-6 font-mono text-[13px]">
                  <div className="px-3 py-4 flex items-center justify-between border-b border-(--border-light)">
                    <span>UUID</span>
                    <span className="text-right break-all ml-4">
                      {profile.uuid}
                    </span>
                  </div>
                  <div className="px-3 py-4 flex items-center justify-between border-b border-(--border-light)">
                    <span className="flex items-center gap-2 text-(--text-muted)">
                      <Clock className="h-3.5 w-3.5" />
                      Play Time
                    </span>
                    <span>{formatPlaytime(playTimeTicks)}</span>
                  </div>
                  <div className="px-3 py-4 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-(--text-muted)">
                      <Footprints className="h-3.5 w-3.5" />
                      Distance Traveled
                    </span>
                    <div className="flex items-center gap-2">
                      <span>{formatDistance(distanceCm, distanceUnit)}</span>
                      <div className="flex border border-(--border-light) overflow-hidden">
                        {(["blocks", "km"] as DistanceUnit[]).map((u) => (
                          <button
                            key={u}
                            onClick={() => setDistanceUnit(u)}
                            className="text-[10px] font-mono px-2 py-1"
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
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right Section */}
          <div className="w-full md:w-2/3 p-6 text-white border border-(--border-light) bg-(--bg)">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <div className="flex gap-1 border border-(--border) p-0.5">
                {VIEWS.map((v) => {
                  const active = view === v;
                  return (
                    <button
                      key={v}
                      onClick={() => setView(v)}
                      disabled={loading}
                      className={`font-pixel text-[11px] px-3 py-1.5 transition-colors capitalize ${
                        active ? "text-(--text)" : "text-(--text-muted)"
                      }`}
                      style={
                        active
                          ? {
                              background: "var(--panel-raised)",
                              borderBottom: "2px solid var(--gold)",
                            }
                          : undefined
                      }
                    >
                      {v}
                    </button>
                  );
                })}
              </div>
              {!loading && (
                <span className="font-mono text-[12px] text-(--text-muted)">
                  {view === "achievements"
                    ? `${overallDone}/${overallTotal}`
                    : `${filteredStatCards.length} stats`}
                </span>
              )}
            </div>

            {view === "achievements" ? (
              <>
                {/* Category tabs */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {TABS.map((t) => {
                    const active = tab === t;
                    const color =
                      t === "all" ? "var(--gold)" : CATEGORY_COLOR[t];
                    return (
                      <button
                        key={t}
                        onClick={() => setTab(t)}
                        disabled={loading}
                        className={`text-[11px] font-mono px-3 py-1.5 border transition-colors ${
                          active
                            ? "text-(--text)"
                            : "text-(--text-muted) border-(--border)"
                        }`}
                        style={
                          active
                            ? {
                                borderColor: color,
                                background: "var(--panel-raised)",
                              }
                            : undefined
                        }
                      >
                        {t === "all" ? "All" : CATEGORY_LABEL[t]}
                      </button>
                    );
                  })}
                </div>

                {/* Search + status filter */}
                <div className="flex gap-2 mb-5 flex-wrap">
                  <input
                    type="text"
                    disabled={loading}
                    placeholder="Search achievements..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="flex-1 min-w-45 bg-(--panel-raised) border border-(--border-light) px-3 py-2 text-sm text-(--text) placeholder:text-(--text-dim)"
                  />
                  <select
                    disabled={loading}
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="bg-(--panel-raised) border border-(--border-light) px-3 py-2 text-sm text-(--text)"
                  >
                    <option value="all">All statuses</option>
                    <option value="done">Done only</option>
                    <option value="undone">Undone only</option>
                  </select>
                </div>

                {/* Skeleton Grid loading / Main Grid */}
                {loading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div
                        key={i}
                        className="border border-(--border) p-4 flex flex-col justify-between h-24 bg-(--panel-raised)"
                      >
                        <div className="flex justify-between items-center">
                          <div className="h-4 w-2/3 bg-(--border-light) rounded" />
                          <div className="h-4 w-4 bg-(--border-light) rounded" />
                        </div>
                        <div className="h-3 w-1/3 bg-(--border-light) rounded mt-2" />
                        <div className="h-2 w-1/4 bg-(--border-light) rounded mt-2" />
                      </div>
                    ))}
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="text-(--text-dim) text-sm py-10 text-center">
                    No achievements match this filter.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 overflow-y-auto max-h-[60vh] scrollbar-none [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    {filtered.map(([key, value]) => {
                      const meta = ADVANCEMENT_META[shortKey(key)];
                      const done = (value as any).done;
                      const accent = meta
                        ? CATEGORY_COLOR[meta.category]
                        : "var(--border-light)";
                      return (
                        <button
                          key={key}
                          onClick={() => setSelectedKey(key)}
                          className="text-left border p-4 transition-colors"
                          style={{
                            borderColor: done
                              ? "var(--gold-dim)"
                              : "var(--border)",
                            opacity: done ? 1 : 0.65,
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-sm">
                              {meta?.title ?? key.split("/").pop()}
                            </span>
                            <span
                              style={{
                                color: done ? "var(--gold)" : "var(--text-dim)",
                              }}
                            >
                              {done ? <Check /> : <Lock />}
                            </span>
                          </div>
                          {meta && (
                            <span
                              className="inline-block mt-2 text-[10px] uppercase tracking-wide font-mono border px-1.5 py-0.5"
                              style={{ color: accent, borderColor: accent }}
                            >
                              {CATEGORY_LABEL[meta.category]}
                            </span>
                          )}
                          <p className="text-xs opacity-60 mt-1">
                            {done ? "Earned" : "Locked"}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Stat category tabs */}
                <div className="flex flex-wrap gap-2 mb-5">
                  {STAT_TABS.map((t) => {
                    const active = statTab === t;
                    const color =
                      t === "all" ? "var(--gold)" : STAT_CATEGORY_COLOR[t];
                    return (
                      <button
                        key={t}
                        onClick={() => setStatTab(t)}
                        disabled={loading}
                        className={`text-[11px] font-mono px-3 py-1.5 border transition-colors ${
                          active
                            ? "text-(--text)"
                            : "text-(--text-muted) border-(--border)"
                        }`}
                        style={
                          active
                            ? {
                                borderColor: color,
                                background: "var(--panel-raised)",
                              }
                            : undefined
                        }
                      >
                        {t === "all" ? "All" : STAT_CATEGORY_LABEL[t]}
                      </button>
                    );
                  })}
                </div>

                {loading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div
                        key={i}
                        className="border border-(--border) p-4 flex flex-col justify-between h-24 bg-(--panel-raised)"
                      >
                        <div className="flex justify-between items-center">
                          <div className="h-4 w-2/3 bg-(--border-light) rounded" />
                          <div className="h-4 w-4 bg-(--border-light) rounded" />
                        </div>
                        <div className="h-3 w-1/3 bg-(--border-light) rounded mt-2" />
                      </div>
                    ))}
                  </div>
                ) : filteredStatCards.length === 0 ? (
                  <div className="text-(--text-dim) text-sm py-10 text-center">
                    No stats in this category.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 overflow-y-auto max-h-[60vh] scrollbar-none [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    {filteredStatCards.map((c) => {
                      const value = c.getValue(rawStats);
                      const display =
                        c.kind === "time"
                          ? formatPlaytime(value)
                          : c.kind === "distance"
                            ? formatDistance(value, distanceUnit)
                            : formatCount(value);
                      const accent = STAT_CATEGORY_COLOR[c.category];
                      return (
                        <button
                          key={c.id}
                          onClick={() => setSelectedStatId(c.id)}
                          className="text-left border p-4 transition-colors border-(--border) hover:border-(--border-light)"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-sm">
                              {c.title}
                            </span>
                            <c.icon
                              className="h-4 w-4"
                              style={{ color: accent }}
                            />
                          </div>
                          <span
                            className="inline-block mt-2 text-[10px] uppercase tracking-wide font-mono border px-1.5 py-0.5"
                            style={{ color: accent, borderColor: accent }}
                          >
                            {STAT_CATEGORY_LABEL[c.category]}
                          </span>
                          <p
                            className="font-mono text-lg mt-2"
                            style={{ color: accent }}
                          >
                            {display}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {selectedKey && profile && (
        <AchievementModal
          rawKey={selectedKey}
          data={
            (profile.advancements[selectedKey] as any) ?? {
              done: false,
              criteria: {},
            }
          }
          onClose={() => setSelectedKey(null)}
        />
      )}

      {selectedStatId && profile && (
        <StatModal
          statId={selectedStatId}
          stats={rawStats}
          onClose={() => setSelectedStatId(null)}
        />
      )}

      <Footer />
    </div>
  );
};

export default Profile;
