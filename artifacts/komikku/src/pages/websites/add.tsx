import { useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Plus, Globe } from "lucide-react";
import { useCreateWebsite, getListWebsitesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageTransition } from "@/components/layout/PageTransition";
import { useToast } from "@/hooks/use-toast";

export default function WebsiteAdd() {
  const [name, setName] = useState("");
  const [, setLocation] = useLocation();
  const createWebsite = useCreateWebsite();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createWebsite.mutate(
      { data: { name: name.trim() } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListWebsitesQueryKey() });
          toast({ title: "Website added" });
          setLocation("/websites");
        },
        onError: () => {
          toast({ title: "Failed to add website", variant: "destructive" });
        },
      }
    );
  };

  return (
    <PageTransition className="min-h-screen p-4 md:p-8 flex items-start justify-center pt-16">
      <div className="glass-panel rounded-[24px] p-8 md:p-10 w-full max-w-lg">
        <div className="flex items-center gap-3 mb-8">
          <Link href="/websites">
            <button className="glass-button-ghost p-2 rounded-xl text-violet-200 hover:text-white" data-testid="link-back-websites">
              <ArrowLeft size={20} />
            </button>
          </Link>
          <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-white to-violet-300">
            Add Website
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-white/70 mb-2">
              Website Name <span className="text-violet-400">*</span>
            </label>
            <div className="relative">
              <Globe size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-violet-300/60" />
              <input
                type="text"
                data-testid="input-website-name"
                placeholder="e.g. GitHub, Notion, Figma..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="glass-input w-full pl-9 pr-4 py-3 rounded-xl text-sm focus:outline-none"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            data-testid="button-submit-website"
            disabled={!name.trim() || createWebsite.isPending}
            className="w-full glass-button py-3 rounded-xl flex items-center justify-center gap-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus size={18} />
            {createWebsite.isPending ? "Adding..." : "Add Website"}
          </button>
        </form>
      </div>
    </PageTransition>
  );
}
