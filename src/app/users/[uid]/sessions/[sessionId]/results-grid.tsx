"use client";

import { useState, useCallback, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

interface ResultsGridProps {
  results: { index: number; imageUrl: string }[];
  starredIndex: number;
}

export function ResultsGrid({ results, starredIndex }: ResultsGridProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [errorIndices, setErrorIndices] = useState<Set<number>>(new Set());
  const [lightboxError, setLightboxError] = useState(false);

  const isOpen = selectedIndex !== null;

  const navigatePrev = useCallback(() => {
    setSelectedIndex((prev) => {
      if (prev === null) return null;
      return prev === 0 ? results.length - 1 : prev - 1;
    });
    setLightboxError(false);
  }, [results.length]);

  const navigateNext = useCallback(() => {
    setSelectedIndex((prev) => {
      if (prev === null) return null;
      return prev === results.length - 1 ? 0 : prev + 1;
    });
    setLightboxError(false);
  }, [results.length]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        navigatePrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        navigateNext();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, navigatePrev, navigateNext]);

  const handleGridImageError = (resultIndex: number) => {
    setErrorIndices((prev) => new Set(prev).add(resultIndex));
  };

  const handleOpen = (gridIndex: number) => {
    setSelectedIndex(gridIndex);
    setLightboxError(false);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setSelectedIndex(null);
    }
  };

  const currentResult = selectedIndex !== null ? results[selectedIndex] : null;

  return (
    <>
      {/* Image Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {results.map((result, gridIndex) => (
          <button
            key={result.index}
            type="button"
            onClick={() => handleOpen(gridIndex)}
            className={`group relative aspect-square overflow-hidden rounded-lg border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              result.index === starredIndex ? "ring-2 ring-yellow-400" : ""
            }`}
          >
            {result.imageUrl && !errorIndices.has(result.index) ? (
              <img
                src={result.imageUrl}
                alt={`Result ${result.index + 1}`}
                className="h-full w-full object-cover transition-transform group-hover:scale-105"
                loading="lazy"
                onError={() => handleGridImageError(result.index)}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                {errorIndices.has(result.index) ? "Image unavailable" : "No image"}
              </div>
            )}
            {result.index === starredIndex && (
              <div className="absolute top-1.5 right-1.5 rounded-full bg-yellow-400 px-1.5 py-0.5 text-xs font-bold text-yellow-900">
                ★
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Lightbox Dialog */}
      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent
          className="max-w-[95vw] max-h-[95vh] sm:max-w-[90vw] bg-black/95 border-none p-0"
          showCloseButton={true}
        >
          <DialogTitle className="sr-only">Image preview</DialogTitle>

          {currentResult && (
            <div className="relative flex flex-col items-center justify-center min-h-[50vh] max-h-[90vh] p-4">
              {/* Image */}
              {!lightboxError ? (
                <img
                  src={currentResult.imageUrl}
                  alt={`Result ${currentResult.index + 1}`}
                  className="max-w-[85vw] max-h-[80vh] object-contain"
                  onError={() => setLightboxError(true)}
                />
              ) : (
                <div className="flex items-center justify-center text-white/60 text-sm">
                  Image unavailable
                </div>
              )}

              {/* Navigation - Previous */}
              {results.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigatePrev();
                    }}
                    className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white/80 hover:bg-black/70 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>

                  {/* Navigation - Next */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigateNext();
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white/80 hover:bg-black/70 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Next image"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}

              {/* Image counter */}
              <div className="mt-3 text-sm text-white/60">
                {selectedIndex! + 1} of {results.length}
              </div>
              <div className="mt-1">
                <CopyButton value={currentResult.imageUrl} label="image URL" />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
