import { useEffect, useState } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, BookOpen, CheckCircle2, Circle, Tag, Pencil } from "lucide-react";
import { useGetComic, getGetComicQueryKey } from "@workspace/api-client-react";
import { PageTransition } from "@/components/layout/PageTransition";

interface Props {
  params: { id: string };
}

function ImageCarousel({ images }: { images: string[] }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (images.length <= 1) return;
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % images.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [images.length]);

  if (images.length === 0) {
    return (
      <div className="w-full h-72 glass-card rounded-2xl flex items-center justify-center">
        <BookOpen size={48} className="text-cyan-300/30" />
      </div>
    );
  }

  return (
    <div className="relative w-full h-72 md:h-96 rounded-2xl overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.img
          key={current}
          src={`/api/images?path=${encodeURIComponent(images[current])}`}
          alt={`Image ${current + 1}`}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          className="absolute inset-0 w-full h-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
      {images.length > 1 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
          {images.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`w-2 h-2 rounded-full transition-all ${i === current ? "bg-cyan-400 scale-125" : "bg-white/40"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ComicDetail({ params }: Props) {
  const id = parseInt(params.id, 10);
  const { data: comic, isLoading } = useGetComic(id, {
    query: { queryKey: getGetComicQueryKey(id) },
  });

  if (isLoading) {
    return (
      <PageTransition className="min-h-screen p-4 md:p-8 flex items-start justify-center pt-16">
        <div className="glass-panel rounded-[24px] p-8 w-full max-w-2xl space-y-4 animate-pulse">
          <div className="h-72 glass-card rounded-2xl" />
          <div className="h-8 glass-card rounded-xl w-3/4" />
          <div className="h-4 glass-card rounded-xl w-1/2" />
        </div>
      </PageTransition>
    );
  }

  if (!comic) {
    return (
      <PageTransition className="min-h-screen p-4 md:p-8 flex items-center justify-center">
        <div className="glass-panel rounded-[24px] p-12 text-center">
          <p className="text-white/60 text-lg">Comic not found</p>
          <Link href="/comics">
            <button className="mt-4 glass-button px-6 py-2 rounded-xl text-sm">Back to library</button>
          </Link>
        </div>
      </PageTransition>
    );
  }

  const validImages = comic.images.filter(Boolean);

  return (
    <PageTransition className="min-h-screen p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/comics">
            <button className="glass-button-ghost p-2 rounded-xl text-cyan-200 hover:text-white" data-testid="link-back-comics">
              <ArrowLeft size={20} />
            </button>
          </Link>
          <span className="text-white/40 font-mono text-sm flex-1">#{comic.index}</span>
          <Link href={`/comics/${comic.id}/edit`}>
            <button className="glass-button px-4 py-2 rounded-xl flex items-center gap-2 text-sm" data-testid="button-edit-comic">
              <Pencil size={15} /> Edit
            </button>
          </Link>
        </div>

        <div className="glass-panel rounded-[24px] overflow-hidden">
          {/* Image Carousel */}
          <div className="p-4 pb-0">
            <ImageCarousel images={validImages} />
          </div>

          {/* Details */}
          <div className="p-6 space-y-6">
            <h1 className="text-2xl md:text-3xl font-bold text-white leading-tight" data-testid="text-comic-name">
              {comic.name}
            </h1>

            {/* Genre Tags */}
            {comic.genres.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Tag size={14} className="text-cyan-300/60" />
                  <span className="text-xs font-semibold text-cyan-300/60 uppercase tracking-wider">Genres</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {comic.genres.map((genre) => (
                    <span
                      key={genre.id}
                      className="glass-pill active px-3 py-1 rounded-full text-sm font-medium"
                      data-testid={`tag-genre-${genre.id}`}
                    >
                      {genre.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Status Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className={`glass-card rounded-xl p-4 flex items-center gap-3 ${comic.isRead ? "border-cyan-400/40" : ""}`}>
                {comic.isRead
                  ? <CheckCircle2 size={20} className="text-cyan-400" />
                  : <Circle size={20} className="text-white/30" />
                }
                <div>
                  <p className="text-xs text-white/40 uppercase tracking-wider">Read Status</p>
                  <p className={`font-semibold text-sm mt-0.5 ${comic.isRead ? "text-cyan-300" : "text-white/60"}`}>
                    {comic.isRead ? "Read" : "Unread"}
                  </p>
                </div>
              </div>

              <div className={`glass-card rounded-xl p-4 flex items-center gap-3 ${comic.isCompleted ? "border-green-400/40" : ""}`}>
                {comic.isCompleted
                  ? <CheckCircle2 size={20} className="text-green-400" />
                  : <Circle size={20} className="text-white/30" />
                }
                <div>
                  <p className="text-xs text-white/40 uppercase tracking-wider">Completion</p>
                  <p className={`font-semibold text-sm mt-0.5 ${comic.isCompleted ? "text-green-300" : "text-amber-300"}`}>
                    {comic.isCompleted ? "Completed" : "Ongoing"}
                  </p>
                </div>
              </div>
            </div>

            <p className="text-xs text-white/30 text-right">
              Added {new Date(comic.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
