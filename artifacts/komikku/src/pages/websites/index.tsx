import { Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowLeft, Globe, Trash2, Plus } from "lucide-react";
import { useListWebsites, useDeleteWebsite, getListWebsitesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageTransition } from "@/components/layout/PageTransition";
import { useToast } from "@/hooks/use-toast";

export default function WebsitesList() {
  const { data: websites = [], isLoading } = useListWebsites();
  const deleteWebsite = useDeleteWebsite();
  const queryClient = useQueryClient();
  const { toast } = useToast();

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

  return (
    <PageTransition className="min-h-screen p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/" data-testid="link-back-home">
            <button className="glass-button-ghost p-2 rounded-xl text-violet-200 hover:text-white">
              <ArrowLeft size={20} />
            </button>
          </Link>
          <h1 className="text-2xl md:text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-white to-violet-300 flex-1">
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
                  className="flex items-center justify-between px-6 py-4 hover:bg-white/5 transition-colors"
                  data-testid={`item-website-${site.id}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-violet-500/20 text-violet-300">
                      <Globe size={18} />
                    </div>
                    <div>
                      <p className="font-medium text-white">{site.name}</p>
                      <p className="text-xs text-white/40">
                        Added {new Date(site.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <button
                    data-testid={`button-delete-website-${site.id}`}
                    onClick={() => handleDelete(site.id, site.name)}
                    disabled={deleteWebsite.isPending}
                    className="p-2 rounded-lg text-red-400/60 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </motion.li>
              ))}
            </motion.ul>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
