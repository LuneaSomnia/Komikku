import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { PageTransition } from "@/components/layout/PageTransition";

export default function Home() {
  const [openTab, setOpenTab] = useState<'comics' | 'websites' | null>(null);

  const toggleTab = (tab: 'comics' | 'websites') => {
    setOpenTab(openTab === tab ? null : tab);
  };

  return (
    <PageTransition className="flex items-center justify-center min-h-screen">
      <div className="glass-panel p-8 md:p-12 rounded-[24px] max-w-2xl w-full mx-auto flex flex-col items-center">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-4 neon-title">
            Komikku
          </h1>
          <p className="text-blue-100/70 text-lg">Your sanctuary for stories</p>
        </div>

        <div className="flex flex-col md:flex-row gap-6 w-full justify-center">
          {/* Comics Tab */}
          <div className="relative flex-1">
            <button
              data-testid="tab-comics"
              onClick={() => toggleTab('comics')}
              className="w-full glass-card p-6 rounded-2xl flex flex-col items-center justify-center gap-4 transition-all duration-300 hover:scale-[1.02] cursor-pointer"
            >
              <div className="p-4 rounded-full bg-cyan-500/20 flex items-center justify-center">
                <span className="text-4xl leading-none" role="img" aria-label="Comics">🪶</span>
              </div>
              <div className="text-xl font-medium tracking-wide">Comics</div>
              <ChevronDown
                size={20}
                className={`text-cyan-300/50 transition-transform duration-300 ${openTab === 'comics' ? 'rotate-180' : ''}`}
              />
            </button>

            <AnimatePresence>
              {openTab === 'comics' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute top-full left-0 right-0 mt-4 p-2 glass-panel rounded-xl flex flex-col gap-2 z-10"
                >
                  <Link
                    href="/comics"
                    data-testid="link-view-comics"
                    className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 transition-colors text-white"
                  >
                    <span className="text-base leading-none" role="img" aria-label="Comics">🪶</span>
                    <span>View Library</span>
                  </Link>
                  <Link
                    href="/comics/add"
                    data-testid="link-add-comic"
                    className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 transition-colors text-white"
                  >
                    <Plus size={18} className="text-cyan-400" />
                    <span>Add New</span>
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Websites Tab */}
          <div className="relative flex-1">
            <button
              data-testid="tab-websites"
              onClick={() => toggleTab('websites')}
              className="w-full glass-card p-6 rounded-2xl flex flex-col items-center justify-center gap-4 transition-all duration-300 hover:scale-[1.02] cursor-pointer"
            >
              <div className="p-4 rounded-full bg-violet-500/20 flex items-center justify-center">
                <span className="text-4xl leading-none" role="img" aria-label="Websites">🎠</span>
              </div>
              <div className="text-xl font-medium tracking-wide">Websites</div>
              <ChevronDown
                size={20}
                className={`text-violet-300/50 transition-transform duration-300 ${openTab === 'websites' ? 'rotate-180' : ''}`}
              />
            </button>

            <AnimatePresence>
              {openTab === 'websites' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute top-full left-0 right-0 mt-4 p-2 glass-panel rounded-xl flex flex-col gap-2 z-10"
                >
                  <Link
                    href="/websites"
                    data-testid="link-view-websites"
                    className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 transition-colors text-white"
                  >
                    <span className="text-base leading-none" role="img" aria-label="Websites">🎠</span>
                    <span>View Library</span>
                  </Link>
                  <Link
                    href="/websites/add"
                    data-testid="link-add-website"
                    className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 transition-colors text-white"
                  >
                    <Plus size={18} className="text-violet-400" />
                    <span>Add New</span>
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
