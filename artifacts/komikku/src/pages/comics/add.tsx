import { useState, useRef } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Plus, Image, Check, Edit2, X, AlertTriangle } from "lucide-react";
import {
  useListGenres,
  useCreateComic,
  useCreateGenre,
  useUpdateGenre,
  useDeleteGenre,
  getListComicsQueryKey,
  getListGenresQueryKey,
  getGetGenreUsageQueryKey,
  useGetGenreUsage,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageTransition } from "@/components/layout/PageTransition";
import { useToast } from "@/hooks/use-toast";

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
          data-testid="button-confirm-delete-genre"
        >
          Delete
        </button>
      </div>
    </motion.div>
  );
}

export default function ComicAdd() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [name, setName] = useState("");
  const [image1, setImage1] = useState("");
  const [image2, setImage2] = useState("");
  const [image3, setImage3] = useState("");
  const [isRead, setIsRead] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [selectedGenres, setSelectedGenres] = useState<number[]>([]);

  const [addingGenre, setAddingGenre] = useState(false);
  const [newGenreName, setNewGenreName] = useState("");

  const [editingGenreId, setEditingGenreId] = useState<number | null>(null);
  const [editingGenreName, setEditingGenreName] = useState("");

  const [deletingGenreId, setDeletingGenreId] = useState<number | null>(null);

  const { data: genres = [] } = useListGenres();
  const createComic = useCreateComic();
  const createGenre = useCreateGenre();
  const updateGenre = useUpdateGenre();
  const deleteGenre = useDeleteGenre();

  const newGenreRef = useRef<HTMLInputElement>(null);

  const toggleGenre = (id: number) => {
    setSelectedGenres((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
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

  const startEditGenre = (id: number, currentName: string) => {
    setDeletingGenreId(null);
    setEditingGenreId(id);
    setEditingGenreName(currentName);
  };

  const handleEditGenre = (e: React.KeyboardEvent<HTMLInputElement>, id: number) => {
    if (e.key === "Escape") {
      setEditingGenreId(null);
      return;
    }
    if (e.key !== "Enter") return;
    e.preventDefault();
    const trimmed = editingGenreName.trim();
    if (!trimmed) {
      setDeletingGenreId(id);
      setEditingGenreId(null);
      return;
    }
    updateGenre.mutate(
      { id, data: { name: trimmed } },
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

  const handleDeleteGenre = (id: number) => {
    deleteGenre.mutate(
      { id },
      {
        onSuccess: (result) => {
          queryClient.invalidateQueries({ queryKey: getListGenresQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListComicsQueryKey() });
          setSelectedGenres((prev) => prev.filter((g) => g !== id));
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
    createComic.mutate(
      {
        data: {
          name: name.trim(),
          isRead,
          isCompleted,
          ...(image1.trim() ? { image1Path: image1.trim() } : {}),
          ...(image2.trim() ? { image2Path: image2.trim() } : {}),
          ...(image3.trim() ? { image3Path: image3.trim() } : {}),
          genreIds: selectedGenres,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListComicsQueryKey() });
          toast({ title: "Comic added to library" });
          setLocation("/comics");
        },
        onError: () => toast({ title: "Failed to add comic", variant: "destructive" }),
      }
    );
  };

  return (
    <PageTransition className="min-h-screen p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/comics">
            <button className="glass-button-ghost p-2 rounded-xl text-cyan-200 hover:text-white" data-testid="link-back-comics">
              <ArrowLeft size={20} />
            </button>
          </Link>
          <h1 className="text-2xl font-bold neon-title">
            Add Comic
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="glass-panel rounded-[24px] p-6 md:p-8 space-y-8">
          {/* Image Paths */}
          <section>
            <p className="text-xs font-semibold text-cyan-300/70 uppercase tracking-wider mb-4">Images (file paths)</p>
            <div className="space-y-3">
              {[
                { label: "Image 1 (Cover)", value: image1, onChange: setImage1, testId: "input-image1" },
                { label: "Image 2", value: image2, onChange: setImage2, testId: "input-image2" },
                { label: "Image 3", value: image3, onChange: setImage3, testId: "input-image3" },
              ].map(({ label, value, onChange, testId }) => (
                <div key={label} className="relative">
                  <Image size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-cyan-300/40" />
                  <input
                    type="text"
                    data-testid={testId}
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
              data-testid="input-comic-name"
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
                data-testid="toggle-is-read"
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
                data-testid="toggle-is-completed"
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
                      data-testid={`input-edit-genre-${genre.id}`}
                    />
                  ) : (
                    <button
                      type="button"
                      data-testid={`tag-genre-${genre.id}`}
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
                        data-testid={`button-edit-genre-${genre.id}`}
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

            {/* Add Genre */}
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
                    data-testid="input-new-genre"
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
                  data-testid="button-add-genre"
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
            data-testid="button-submit-comic"
            disabled={!name.trim() || createComic.isPending}
            className="w-full glass-button py-3.5 rounded-xl flex items-center justify-center gap-2 font-semibold text-base disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus size={20} />
            {createComic.isPending ? "Adding..." : "Add Comic to Library"}
          </button>
        </form>
      </div>
    </PageTransition>
  );
}
