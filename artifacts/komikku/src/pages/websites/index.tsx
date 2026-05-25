import { useState } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Globe, Trash2, Plus, Pencil, Check, X } from "lucide-react";
import {
  useListWebsites,
  useDeleteWebsite,
  useUpdateWebsite,
  getListWebsitesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageTransition } from "@/components/layout/PageTransition";
import { useToast } from "@/hooks/use-toast";

export default function WebsitesList() {
  const { data: websites = [], isLoading } = useListWebsites();
  const deleteWebsite = useDeleteWebsite();
  const updateWebsite = useUpdateWebsite();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");

  const handleDelete = async (id: number, name: string) => {
    deleteWebsite.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListWebsitesQueryKey() });
          toast({ title: `"${name}" removed` });
        },
      }
    );
  };

  const startEdit = (id: number, name: string) => {
    setEditingId(id);
    setEditingName(name);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingName("");
  };

  const saveEdit = (id: number) => {
    const trimmed = editingName.trim();
    if (!trimmed) { cancelEdit(); return; }
    updateWebsite.mutate(
      { id, data: { name: trimmed } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListWebsitesQueryKey() });
          toast({ title: "Website updated" });
          cancelEdit();
        },
        onError: () => toast({ title: "Failed to update website", variant: "destructive" }),
      }
    );
  };

  const handleEditKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, id: number) => {
    if (e.key === "Enter") { e.preventDefault(); saveEdit(id); }
    if (e.key === "Escape") cancelEdit();
  };

  return (
    <PageTransition className="min-h-screen p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/" data-testid="link-back-home">
            <button className="glass-button-ghost p-2 rounded-xl text-violet-200 hover:text-white">
              <ArrowLeft size={20} />
            </button>
          </Link>
          <h1 className="text-2xl md:text-3xl font-bold neon-title flex-1">
            Websites Library
          </h1>
          <Link href="/websites/add">
            <button className="glass-button px-4 py-2 rounded-xl flex items-center gap-2 text-sm" data-testid="button-add-website">
              <Plus size={16} /> Add New
            </button>
          </Link>
        </div>

        <div className="glass-panel rounded-2xl overflow-hidden">
          {isLoading ? (
            <div className="p-8 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-14 glass-card rounded-xl animate-pulse" />
              ))}
            </div>
          ) : websites.length === 0 ? (
            <div className="p-16 text-center">
              <Globe size={48} className="text-violet-300/30 mx-auto mb-4" />
              <p className="text-white/50 text-lg">No websites yet</p>
              <Link href="/websites/add">
                <button className="mt-4 glass-button px-6 py-2 rounded-xl text-sm">Add your first website</button>
              </Link>
            </div>
          ) : (
            <motion.ul
              className="divide-y divide-white/5"
              initial="hidden"
              animate="visible"
              variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
            >
              {websites.map((site) => (
                <motion.li
                  key={site.id}
                  variants={{ hidden: { opacity: 0, x: -20 }, visible: { opacity: 1, x: 0 } }}
                  className="flex items-center justify-between px-6 py-4 transition-colors"
                  data-testid={`item-website-${site.id}`}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="p-2 rounded-lg bg-violet-500/20 text-violet-300 shrink-0">
                      <Globe size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <AnimatePresence mode="wait">
                        {editingId === site.id ? (
                          <motion.div
                            key="editing"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex items-center gap-2"
                          >
                            <input
                              autoFocus
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              onKeyDown={(e) => handleEditKeyDown(e, site.id)}
                              className="glass-input px-3 py-1.5 rounded-xl text-sm focus:outline-none flex-1 min-w-0"
                              data-testid={`input-edit-website-${site.id}`}
                            />
                            <button
                              onClick={() => saveEdit(site.id)}
                              disabled={updateWebsite.isPending}
                              className="p-1.5 rounded-lg text-cyan-400 hover:text-cyan-300 transition-colors"
                              data-testid={`button-save-website-${site.id}`}
                            >
                              <Check size={16} />
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="p-1.5 rounded-lg text-white/40 hover:text-white transition-colors"
                            >
                              <X size={16} />
                            </button>
                          </motion.div>
                        ) : (
                          <motion.div key="display" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <p className="font-medium text-white truncate">{site.name}</p>
                            <p className="text-xs text-white/40">
                              Added {new Date(site.createdAt).toLocaleDateString()}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {editingId !== site.id && (
                    <div className="flex items-center gap-1 ml-3 shrink-0">
                      <button
                        data-testid={`button-edit-website-${site.id}`}
                        onClick={() => startEdit(site.id, site.name)}
                        className="p-2 rounded-lg text-violet-400/60 hover:text-violet-300 transition-colors"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        data-testid={`button-delete-website-${site.id}`}
                        onClick={() => handleDelete(site.id, site.name)}
                        disabled={deleteWebsite.isPending}
                        className="p-2 rounded-lg text-red-400/60 hover:text-red-400 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </motion.li>
              ))}
            </motion.ul>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
