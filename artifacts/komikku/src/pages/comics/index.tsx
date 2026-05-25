import { useState, useMemo } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Search, SlidersHorizontal, BookOpen, X, Check } from "lucide-react";
import {
  useListComics,
  useListGenres,
  getListComicsQueryKey,
} from "@workspace/api-client-react";
import { PageTransition } from "@/components/layout/PageTransition";

const SORT_OPTIONS = [
  { key: "alphabetical", label: "Alphabetically" },
  { key: "genre", label: "By Genre" },
  { key: "readStatus", label: "By Read Status" },
  { key: "completedStatus", label: "By Completed Status" },
  { key: "recentlyAdded", label: "Most Recently Added" },
] as const;

type SortKey = typeof SORT_OPTIONS[number]["key"];

function ImageOrPlaceholder({ path, alt }: { path: string | null | undefined; alt: string }) {
  if (!path) {
    return (
      <div className="w-full h-full flex items-center justify-center glass-card rounded-lg">
        <BookOpen size={32} className="text-cyan-300/40" />
      </div>
    );
  }
  return (
    <img
      src={`/api/images?path=${encodeURIComponent(path)}`}
      alt={alt}
      className="w-full h-full object-cover rounded-lg"
      onError={(e) => {
        (e.target as HTMLImageElement).style.display = "none";
      }}
    />
  );
}

type ReadFilter = "read" | "unread" | null;
type CompletedFilter = "completed" | "ongoing" | null;

export default function ComicsList() {
  const [search, setSearch] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [activeSorts, setActiveSorts] = useState<SortKey[]>([]);
  const [genreFilter, setGenreFilter] = useState<number[]>([]);
  const [readFilter, setReadFilter] = useState<ReadFilter>(null);
  const [completedFilter, setCompletedFilter] = useState<CompletedFilter>(null);

  const primarySort = activeSorts[0];

  const { data: comics = [], isLoading } = useListComics(
    {
      search: search || undefined,
      sortBy: primarySort,
      readStatus: readFilter ?? undefined,
      completedStatus: completedFilter ?? undefined,
    },
    {
      query: {
        queryKey: getListComicsQueryKey({
          search: search || undefined,
          sortBy: primarySort,
          readStatus: readFilter ?? undefined,
          completedStatus: completedFilter ?? undefined,
        }),
      },
    }
  );

  const { data: genres = [] } = useListGenres();

  const filtered = useMemo(() => {
    if (genreFilter.length === 0) return comics;
    return comics.filter((c) =>
      genreFilter.some((gid) => c.genres.some((g) => g.id === gid))
    );
  }, [comics, genreFilter]);

  const activeFilterCount =
    activeSorts.length + genreFilter.length + (readFilter ? 1 : 0) + (completedFilter ? 1 : 0);

  const toggleSort = (key: SortKey) => {
    setActiveSorts((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const toggleGenreFilter = (id: number) => {
    setGenreFilter((prev) => prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]);
  };

  const cycleReadFilter = (value: ReadFilter) => {
    setReadFilter((prev) => prev === value ? null : value);
  };

  const cycleCompletedFilter = (value: CompletedFilter) => {
    setCompletedFilter((prev) => prev === value ? null : value);
  };

  return (
    <PageTransition className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link href="/" data-testid="link-back-home">
            <button className="glass-button-ghost p-2 rounded-xl flex items-center gap-2 text-cyan-200 hover:text-white">
              <ArrowLeft size={20} />
            </button>
          </Link>
          <h1 className="text-2xl md:text-3xl font-bold neon-title">
            Comics Library
          </h1>
        </div>

        {/* Toolbar */}
        <div className="glass-panel rounded-2xl p-4 mb-6 flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="flex-1 min-w-[200px] relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-cyan-300/60" />
            <input
              type="search"
              data-testid="input-search-comics"
              placeholder="Search comics..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="glass-input w-full pl-9 pr-3 py-2 rounded-xl text-sm focus:outline-none"
            />
          </div>

          {/* Filter button */}
          <div className="relative">
            <button
              data-testid="button-filter"
              onClick={() => setShowFilter((v) => !v)}
              className={`glass-button px-4 py-2 rounded-xl flex items-center gap-2 text-sm font-medium ${activeFilterCount > 0 ? "border-cyan-400/60 text-cyan-200" : ""}`}
            >
              <SlidersHorizontal size={16} />
              Filter
              {activeFilterCount > 0 && (
                <span className="ml-1 bg-cyan-400/30 text-cyan-200 rounded-full px-1.5 py-0 text-xs">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {showFilter && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="absolute top-full right-0 mt-2 w-64 glass-panel rounded-2xl p-4 z-20"
                >
                  {/* Sort */}
                  <div className="mb-4">
                    <p className="text-xs font-semibold text-cyan-300/70 uppercase tracking-wider mb-2">Sort By</p>
                    {SORT_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        data-testid={`filter-sort-${opt.key}`}
                        onClick={() => toggleSort(opt.key)}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm hover:bg-white/10 transition-colors mb-1 text-left"
                      >
                        <span className={activeSorts.includes(opt.key) ? "text-cyan-200" : "text-white/80"}>{opt.label}</span>
                        {activeSorts.includes(opt.key) && <Check size={14} className="text-cyan-400" />}
                      </button>
                    ))}
                  </div>

                  {/* Read Status */}
                  <div className="mb-4">
                    <p className="text-xs font-semibold text-cyan-300/70 uppercase tracking-wider mb-2">Read Status</p>
                    <div className="flex gap-2">
                      {(["read", "unread"] as const).map((val) => (
                        <button
                          key={val}
                          onClick={() => cycleReadFilter(val)}
                          className={`flex-1 px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-center gap-1.5 ${readFilter === val ? "glass-pill active" : "glass-pill"}`}
                        >
                          {readFilter === val && <Check size={12} />}
                          {val.charAt(0).toUpperCase() + val.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Completed Status */}
                  <div className="mb-4">
                    <p className="text-xs font-semibold text-cyan-300/70 uppercase tracking-wider mb-2">Completion</p>
                    <div className="flex gap-2">
                      {(["completed", "ongoing"] as const).map((val) => (
                        <button
                          key={val}
                          onClick={() => cycleCompletedFilter(val)}
                          className={`flex-1 px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-center gap-1.5 ${completedFilter === val ? "glass-pill active" : "glass-pill"}`}
                        >
                          {completedFilter === val && <Check size={12} />}
                          {val.charAt(0).toUpperCase() + val.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Genre */}
                  {genres.length > 0 && (
                    <div className="mb-1">
                      <p className="text-xs font-semibold text-cyan-300/70 uppercase tracking-wider mb-2">Filter by Genre</p>
                      <div className="flex flex-wrap gap-2">
                        {genres.map((g) => (
                          <button
                            key={g.id}
                            onClick={() => toggleGenreFilter(g.id)}
                            className={`glass-pill px-3 py-1 rounded-full text-xs font-medium transition-all ${genreFilter.includes(g.id) ? "active" : ""}`}
                          >
                            {g.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeFilterCount > 0 && (
                    <button
                      onClick={() => { setActiveSorts([]); setGenreFilter([]); setReadFilter(null); setCompletedFilter(null); }}
                      className="mt-3 w-full text-xs text-red-300/70 hover:text-red-300 flex items-center gap-1 justify-center"
                    >
                      <X size={12} /> Clear all
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Count */}
          <div className="glass-pill px-4 py-2 rounded-full text-sm font-medium" data-testid="text-comic-count">
            {filtered.length} {filtered.length === 1 ? "comic" : "comics"}
          </div>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="glass-card rounded-2xl aspect-[3/4] animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="glass-panel rounded-2xl p-16 text-center">
            <BookOpen size={48} className="text-cyan-300/30 mx-auto mb-4" />
            <p className="text-white/50 text-lg">No comics found</p>
            <Link href="/comics/add">
              <button className="mt-4 glass-button px-6 py-2 rounded-xl text-sm">Add your first comic</button>
            </Link>
          </div>
        ) : (
          <motion.div
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
            initial="hidden"
            animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.04 } } }}
          >
            {filtered.map((comic) => (
              <motion.div
                key={comic.id}
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  visible: { opacity: 1, y: 0 },
                }}
              >
                <Link href={`/comics/${comic.id}`}>
                  <div
                    className="glass-card rounded-2xl overflow-hidden cursor-pointer group"
                    data-testid={`card-comic-${comic.id}`}
                  >
                    <div className="aspect-[3/4] relative overflow-hidden">
                      <ImageOrPlaceholder path={comic.image1Path} alt={comic.name} />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                      <div className="absolute bottom-0 left-0 right-0 p-3">
                        <p className="text-[10px] text-cyan-300/70 font-mono mb-1">#{comic.index}</p>
                        <p className="text-sm font-semibold text-white leading-tight line-clamp-2">{comic.name}</p>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </PageTransition>
  );
}
