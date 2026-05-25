import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Plus, Image, Check, Edit2, X, AlertTriangle, Save } from "lucide-react";
import {
  useListGenres,
  useUpdateComic,
  useGetComic,
  useCreateGenre,
  useUpdateGenre,
  useDeleteGenre,
  getListComicsQueryKey,
  getListGenresQueryKey,
  getGetComicQueryKey,
  getGetGenreUsageQueryKey,
  useGetGenreUsage,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageTransition } from "@/components/layout/PageTransition";
import { useToast } from "@/hooks/use-toast";

interface Props {
  params: { id: string };
}

interface DeleteConfirmProps {
  genreId: number;
  genreName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function DeleteConfirm({ genreId, genreName, onConfirm, onCancel }: DeleteConfirmProps) {
  const { data: usage } = useGetGenreUsage(genreId, {
    query: { queryKey: getGetGenreUsageQueryKey(genreId) },
  });
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass-panel rounded-2xl p-5 mt-2 border-red-400/20"
    >
      <div className="flex items-start gap-3 mb-4">
        <AlertTriangle size={20} className="text-amber-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-white mb-1">Delete "{genreName}"?</p>
          <p className="text-xs text-white/60">
            This will remove this tag from{" "}
            <span className="text-amber-300 font-medium">{usage?.comicCount ?? 0} comic{usage?.comicCount !== 1 ? "s" : ""}</span>.
            This cannot be undone.
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        <button
          onClick={onCancel}
          className="flex-1 glass-button-ghost border border-white/10 py-2 rounded-xl text-sm hover:bg-white/5"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          className="flex-1 bg-red-500/20 border border-red-400/40 hover:bg-red-500/30 text-red-300 py-2 rounded-xl text-sm transition-colors font-medium"
        >
          Delete
        </button>
      </div>
    </motion.div>
  );
}

export default function ComicEdit({ params }: Props) {
  const id = parseInt(params.id, 10);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: comic, isLoading } = useGetComic(id, {
    query: { queryKey: getGetComicQueryKey(id) },
  });

  const [name, setName] = useState("");
  const [image1, setImage1] = useState("");
  const [image2, setImage2] = useState("");
  const [image3, setImage3] = useState("");
  const [isRead, setIsRead] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [selectedGenres, setSelectedGenres] = useState<number[]>([]);
  const [initialized, setInitialized] = useState(false);

  const [addingGenre, setAddingGenre] = useState(false);
  const [newGenreName, setNewGenreName] = useState("");
  const [editingGenreId, setEditingGenreId] = useState<number | null>(null);
  const [editingGenreName, setEditingGenreName] = useState("");
  const [deletingGenreId, setDeletingGenreId] = useState<number | null>(null);

  const { data: genres = [] } = useListGenres();
  const updateComic = useUpdateComic();
  const createGenre = useCreateGenre();
  const updateGenre = useUpdateGenre();
  const deleteGenre = useDeleteGenre();

  const newGenreRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (comic && !initialized) {
      setName(comic.name);
      setImage1(comic.image1Path ?? "");
      setImage2(comic.image2Path ?? "");
      setImage3(comic.image3Path ?? "");
      setIsRead(comic.isRead);
      setIsCompleted(comic.isCompleted);
      setSelectedGenres(comic.genres.map((g) => g.id));
      setInitialized(true);
    }
  }, [comic, initialized]);

  const toggleGenre = (genreId: number) => {
    setSelectedGenres((prev) =>
      prev.includes(genreId) ? prev.filter((g) => g !== genreId) : [...prev, genreId]
    );
  };

  const handleAddGenre = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const trimmed = newGenreName.trim();
    if (!trimmed) return;
    createGenre.mutate(
      { data: { name: trimmed } },
      {
        onSuccess: (genre) => {
          queryClient.invalidateQueries({ queryKey: getListGenresQueryKey() });
          setNewGenreName("");
          setAddingGenre(false);
          setSelectedGenres((prev) => [...prev, genre.id]);
          toast({ title: `Genre "${genre.name}" added` });
        },
        onError: () => toast({ title: "Failed to add genre", variant: "destructive" }),
      }
    );
  };

  const startEditGenre = (genreId: number, currentName: string) => {
    setDeletingGenreId(null);
    setEditingGenreId(genreId);
    setEditingGenreName(currentName);
  };

  const handleEditGenre = (e: React.KeyboardEvent<HTMLInputElement>, genreId: number) => {
    if (e.key === "Escape") { setEditingGenreId(null); return; }
    if (e.key !== "Enter") return;
    e.preventDefault();
    const trimmed = editingGenreName.trim();
    if (!trimmed) {
      setDeletingGenreId(genreId);
      setEditingGenreId(null);
      return;
    }
    updateGenre.mutate(
      { id: genreId, data: { name: trimmed } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListGenresQueryKey() });
          setEditingGenreId(null);
          toast({ title: "Genre updated" });
        },
        onError: () => toast({ title: "Failed to update genre", variant: "destructive" }),
      }
    );
  };

  const handleDeleteGenre = (genreId: number) => {
    deleteGenre.mutate(
      { id: genreId },
      {
        onSuccess: (result) => {
          queryClient.invalidateQueries({ queryKey: getListGenresQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListComicsQueryKey() });
          setSelectedGenres((prev) => prev.filter((g) => g !== genreId));
          setDeletingGenreId(null);
          toast({ title: `Genre deleted from ${result.affectedComics} comic${result.affectedComics !== 1 ? "s" : ""}` });
        },
        onError: () => toast({ title: "Failed to delete genre", variant: "destructive" }),
      }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateComic.mutate(
      {
        id,
        data: {
          name: name.trim(),
          isRead,
          isCompleted,
          image1Path: image1.trim() || null,
          image2Path: image2.trim() || null,
          image3Path: image3.trim() || null,
          genreIds: selectedGenres,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListComicsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetComicQueryKey(id) });
          toast({ title: "Changes saved" });
          setLocation(`/comics/${id}`);
        },
        onError: () => toast({ title: "Failed to save changes", variant: "destructive" }),
      }
    );
  };

  if (isLoading || !initialized) {
    return (
      <PageTransition className="min-h-screen p-4 md:p-8 flex items-start justify-center pt-16">
        <div className="glass-panel rounded-[24px] p-8 w-full max-w-2xl space-y-4 animate-pulse">
          <div className="h-8 glass-card rounded-xl w-1/2" />
          <div className="h-12 glass-card rounded-xl" />
          <div className="h-12 glass-card rounded-xl" />
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="min-h-screen p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Link href={`/comics/${id}`}>
            <button className="glass-button-ghost p-2 rounded-xl text-cyan-200 hover:text-white">
              <ArrowLeft size={20} />
            </button>
          </Link>
          <h1 className="text-2xl font-bold neon-title">Edit Comic</h1>
        </div>

        <form onSubmit={handleSubmit} className="glass-panel rounded-[24px] p-6 md:p-8 space-y-8">
          {/* Image Paths */}
          <section>
            <p className="text-xs font-semibold text-cyan-300/70 uppercase tracking-wider mb-4">Images (file paths)</p>
            <div className="space-y-3">
              {[
                { label: "Image 1 (Cover)", value: image1, onChange: setImage1 },
                { label: "Image 2", value: image2, onChange: setImage2 },
                { label: "Image 3", value: image3, onChange: setImage3 },
              ].map(({ label, value, onChange }) => (
                <div key={label} className="relative">
                  <Image size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-cyan-300/40" />
                  <input
                    type="text"
                    placeholder={`${label} path (e.g. /home/user/images/cover.jpg)`}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="glass-input w-full pl-9 pr-4 py-3 rounded-xl text-sm focus:outline-none"
                  />
                </div>
              ))}
              <p className="text-xs text-white/30">Enter absolute file paths to images on your local filesystem</p>
            </div>
          </section>

          {/* Name */}
          <section>
            <label className="block text-xs font-semibold text-cyan-300/70 uppercase tracking-wider mb-3">
              Comic Name <span className="text-cyan-400 normal-case font-normal">(required)</span>
            </label>
            <input
              type="text"
              placeholder="Enter comic title..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="glass-input w-full px-4 py-3 rounded-xl text-sm focus:outline-none"
              required
            />
          </section>

          {/* Status Toggles */}
          <section>
            <p className="text-xs font-semibold text-cyan-300/70 uppercase tracking-wider mb-4">Status</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsRead(!isRead)}
                className={`flex items-center gap-3 p-4 rounded-xl glass-card transition-all ${isRead ? "border-cyan-400/50" : ""}`}
              >
                {isRead ? <Check size={18} className="text-cyan-400" /> : <div className="w-[18px] h-[18px] rounded-full border border-white/20" />}
                <span className={`text-sm font-medium ${isRead ? "text-cyan-300" : "text-white/60"}`}>
                  {isRead ? "Read" : "Mark as Read"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setIsCompleted(!isCompleted)}
                className={`flex items-center gap-3 p-4 rounded-xl glass-card transition-all ${isCompleted ? "border-green-400/50" : ""}`}
              >
                {isCompleted ? <Check size={18} className="text-green-400" /> : <div className="w-[18px] h-[18px] rounded-full border border-white/20" />}
                <span className={`text-sm font-medium ${isCompleted ? "text-green-300" : "text-white/60"}`}>
                  {isCompleted ? "Completed" : "Mark Complete"}
                </span>
              </button>
            </div>
          </section>

          {/* Genre Tags */}
          <section>
            <p className="text-xs font-semibold text-cyan-300/70 uppercase tracking-wider mb-4">Genre Tags</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {genres.map((genre) => (
                <div key={genre.id} className="relative group">
                  {editingGenreId === genre.id ? (
                    <input
                      autoFocus
                      value={editingGenreName}
                      onChange={(e) => setEditingGenreName(e.target.value)}
                      onKeyDown={(e) => handleEditGenre(e, genre.id)}
                      onBlur={() => setEditingGenreId(null)}
                      className="glass-input px-3 py-1 rounded-full text-sm focus:outline-none w-32"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleGenre(genre.id)}
                      className={`glass-pill px-3 py-1.5 rounded-full text-sm font-medium transition-all flex items-center gap-1.5 ${selectedGenres.includes(genre.id) ? "active" : ""}`}
                    >
                      {selectedGenres.includes(genre.id) && <Check size={12} />}
                      {genre.name}
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => { e.stopPropagation(); startEditGenre(genre.id, genre.name); }}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); startEditGenre(genre.id, genre.name); } }}
                        className="ml-1 opacity-0 group-hover:opacity-60 hover:!opacity-100 transition-opacity text-cyan-300 cursor-pointer"
                      >
                        <Edit2 size={10} />
                      </span>
                    </button>
                  )}
                  {deletingGenreId === genre.id && (
                    <DeleteConfirm
                      genreId={genre.id}
                      genreName={genre.name}
                      onConfirm={() => handleDeleteGenre(genre.id)}
                      onCancel={() => setDeletingGenreId(null)}
                    />
                  )}
                </div>
              ))}
            </div>

            <AnimatePresence>
              {addingGenre ? (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex items-center gap-2"
                >
                  <input
                    ref={newGenreRef}
                    autoFocus
                    type="text"
                    placeholder="Genre name... (press Enter)"
                    value={newGenreName}
                    onChange={(e) => setNewGenreName(e.target.value)}
                    onKeyDown={handleAddGenre}
                    onBlur={() => { if (!newGenreName.trim()) setAddingGenre(false); }}
                    className="glass-input flex-1 px-4 py-2 rounded-xl text-sm focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => { setAddingGenre(false); setNewGenreName(""); }}
                    className="p-2 rounded-xl glass-button-ghost text-white/40 hover:text-white"
                  >
                    <X size={16} />
                  </button>
                </motion.div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingGenre(true)}
                  className="flex items-center gap-2 text-sm text-cyan-300/60 hover:text-cyan-300 transition-colors"
                >
                  <Plus size={15} /> Add another genre
                </button>
              )}
            </AnimatePresence>
          </section>

          {/* Submit */}
          <button
            type="submit"
            disabled={!name.trim() || updateComic.isPending}
            className="w-full glass-button py-3.5 rounded-xl flex items-center justify-center gap-2 font-semibold text-base disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save size={20} />
            {updateComic.isPending ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>
    </PageTransition>
  );
}
