"use client";

import * as Dialog from "@radix-ui/react-dialog";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ProductImage } from "@/lib/types";
import { EASE, imageSwap } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";

/**
 * Product gallery.
 *
 * Desktop is a large stage with a thumbnail rail; mobile is a snap-scrolling
 * track with a progress rail, because a thumbnail strip on a phone wastes the
 * space the photograph needs. Both share one index, so switching orientation
 * mid-session keeps the customer's place.
 *
 * Changing colourway on the purchase panel drives `activeColorId` here: the
 * stage crossfades to that colour's image rather than jumping, which is the
 * moment the piece feels like a real object with finishes.
 */
export function ProductGallery({
  images,
  productName,
  activeColorId,
}: {
  images: ProductImage[];
  productName: string;
  activeColorId: string | null;
}) {
  const { dict, L, t, isRtl } = useLocale();
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const suppressScrollSync = useRef(false);

  /* --- Colour selection drives the stage ---------------------------------- */
  useEffect(() => {
    if (!activeColorId) return;
    const match = images.findIndex((image) => image.colorId === activeColorId);
    if (match >= 0) setIndex(match);
  }, [activeColorId, images]);

  /* --- Keep the mobile track in step -------------------------------------- */
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    suppressScrollSync.current = true;
    track.scrollTo({
      left: index * track.clientWidth * (isRtl ? -1 : 1),
      behavior: "smooth",
    });

    const timer = setTimeout(() => {
      suppressScrollSync.current = false;
    }, 420);
    return () => clearTimeout(timer);
  }, [index, isRtl]);

  const onTrackScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track || suppressScrollSync.current) return;
    const next = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
    setIndex((current) => (current === next ? current : next));
  }, []);

  const go = useCallback(
    (delta: number) => {
      setIndex((current) => (current + delta + images.length) % images.length);
    },
    [images.length],
  );

  /* --- Arrow keys, scoped to the gallery ---------------------------------- */
  const onKeyDown = (event: React.KeyboardEvent) => {
    // In RTL the physical right arrow should still mean "the image drawn to the
    // right", so the mapping is reversed rather than the semantics.
    if (event.key === "ArrowRight") {
      event.preventDefault();
      go(isRtl ? -1 : 1);
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(isRtl ? 1 : -1);
    }
  };

  if (!images.length) return null;
  const current = images[Math.min(index, images.length - 1)];

  return (
    <div className="flex flex-col gap-4">
      {/* --- Desktop stage ------------------------------------------------ */}
      <div
        className="group/stage relative hidden aspect-4/5 overflow-hidden bg-canvas lg:block"
        tabIndex={0}
        onKeyDown={onKeyDown}
        role="group"
        aria-label={dict.product.gallery}
      >
        <AnimatePresence mode="sync">
          <motion.div
            key={current.id}
            variants={imageSwap}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute inset-0"
          >
            <Image
              src={current.url}
              alt={L(current.alt) || productName}
              fill
              priority={index === 0}
              sizes="(min-width: 1024px) 55vw, 100vw"
              className="object-cover"
            />
          </motion.div>
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setZoomed(true)}
          aria-label={dict.product.zoom}
          className={cn(
            "absolute end-5 top-5 flex size-11 items-center justify-center",
            "bg-paper/85 text-ink backdrop-blur-sm",
            "opacity-0 transition-opacity duration-300 group-hover/stage:opacity-100",
            "focus-visible:opacity-100",
          )}
        >
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
            <circle cx="6.5" cy="6.5" r="5" stroke="currentColor" strokeWidth="1.1" />
            <path d="M10 10L14 14M4.5 6.5h4M6.5 4.5v4" stroke="currentColor" strokeWidth="1.1" />
          </svg>
        </button>

        {/* Counter, and arrows on hover. */}
        {images.length > 1 ? (
          <>
            <div className="absolute bottom-5 start-5 flex items-center gap-3">
              <span className="numeral label-meta bg-paper/85 px-3 py-1.5 text-ink backdrop-blur-sm">
                {String(index + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}
              </span>
            </div>

            <GalleryArrow
              direction="prev"
              onClick={() => go(-1)}
              label={dict.product.previousImage}
            />
            <GalleryArrow
              direction="next"
              onClick={() => go(1)}
              label={dict.product.nextImage}
            />
          </>
        ) : null}
      </div>

      {/* --- Mobile track ------------------------------------------------- */}
      <div className="lg:hidden">
        <div
          ref={trackRef}
          onScroll={onTrackScroll}
          className="snap-gallery scrollbar-none flex overflow-x-auto"
          aria-label={dict.product.gallery}
        >
          {images.map((image, i) => (
            <div
              key={image.id}
              className="relative aspect-4/5 w-full shrink-0 snap-center bg-canvas"
              aria-label={t(dict.product.galleryImage, {
                index: i + 1,
                total: images.length,
              })}
            >
              <Image
                src={image.url}
                alt={L(image.alt) || productName}
                fill
                priority={i === 0}
                sizes="100vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>

        {/* Progress rail — segments rather than dots, to match the type. */}
        {images.length > 1 ? (
          <div className="mt-3 flex gap-1.5">
            {images.map((image, i) => (
              <button
                key={image.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={t(dict.product.galleryImage, {
                  index: i + 1,
                  total: images.length,
                })}
                aria-current={i === index}
                className="h-0.5 flex-1 bg-line"
              >
                <span
                  className={cn(
                    "block h-full origin-left bg-ink transition-transform duration-[420ms] rtl:origin-right",
                    "ease-[cubic-bezier(0.22,1,0.36,1)]",
                    i === index ? "scale-x-100" : "scale-x-0",
                  )}
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* --- Thumbnails --------------------------------------------------- */}
      {images.length > 1 ? (
        <div className="hidden grid-cols-5 gap-3 lg:grid">
          {images.slice(0, 5).map((image, i) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={t(dict.product.galleryImage, {
                index: i + 1,
                total: images.length,
              })}
              aria-current={i === index}
              className={cn(
                "relative aspect-square overflow-hidden bg-canvas",
                "after:absolute after:inset-0 after:border after:transition-colors after:duration-300",
                i === index ? "after:border-ink" : "after:border-transparent hover:after:border-line-strong",
              )}
            >
              <Image
                src={image.url}
                alt=""
                fill
                sizes="12vw"
                className={cn(
                  "object-cover transition-opacity duration-300",
                  i === index ? "opacity-100" : "opacity-60 hover:opacity-90",
                )}
              />
            </button>
          ))}
        </div>
      ) : null}

      <Lightbox
        open={zoomed}
        onClose={() => setZoomed(false)}
        image={current}
        productName={productName}
        onPrev={() => go(-1)}
        onNext={() => go(1)}
        hasMultiple={images.length > 1}
      />
    </div>
  );
}

/* ==========================================================================
   Pieces
   ========================================================================== */

function GalleryArrow({
  direction,
  onClick,
  label,
}: {
  direction: "prev" | "next";
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "absolute top-1/2 flex size-12 -translate-y-1/2 items-center justify-center",
        "bg-paper/85 text-ink backdrop-blur-sm",
        "opacity-0 transition-[opacity,transform] duration-300 group-hover/stage:opacity-100",
        "focus-visible:opacity-100",
        // Positioned physically: these arrows point at the image to their side,
        // which is a spatial relationship, not a directional one.
        direction === "prev"
          ? "left-5 hover:-translate-x-0.5"
          : "right-5 hover:translate-x-0.5",
      )}
    >
      <span className={cn("inline-block", direction === "prev" && "-scale-x-100")}>→</span>
    </button>
  );
}

function Lightbox({
  open,
  onClose,
  image,
  productName,
  onPrev,
  onNext,
  hasMultiple,
}: {
  open: boolean;
  onClose: () => void;
  image: ProductImage;
  productName: string;
  onPrev: () => void;
  onNext: () => void;
  hasMultiple: boolean;
}) {
  const { dict, L } = useLocale();

  return (
    <Dialog.Root open={open} onOpenChange={(next) => (next ? null : onClose())}>
      <AnimatePresence>
        {open ? (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.32 }}
                className="fixed inset-0 z-90 bg-ink/92"
              />
            </Dialog.Overlay>

            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.42, ease: EASE.outQuint }}
                className="fixed inset-0 z-100 flex items-center justify-center p-6 lg:p-16"
              >
                <Dialog.Title className="sr-only">{productName}</Dialog.Title>

                <div className="relative h-full w-full">
                  <Image
                    src={image.url}
                    alt={L(image.alt) || productName}
                    fill
                    sizes="100vw"
                    className="object-contain"
                  />
                </div>

                <Dialog.Close
                  aria-label={dict.product.closeZoom}
                  className="absolute end-6 top-6 flex size-12 items-center justify-center text-paper/70 transition-colors hover:text-paper"
                >
                  <svg width="18" height="18" viewBox="0 0 15 15" fill="none" aria-hidden="true">
                    <path d="M1 1L14 14M14 1L1 14" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                </Dialog.Close>

                {hasMultiple ? (
                  <>
                    <button
                      type="button"
                      onClick={onPrev}
                      aria-label={dict.product.previousImage}
                      className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl text-paper/60 transition-colors hover:text-paper"
                    >
                      <span className="inline-block -scale-x-100">→</span>
                    </button>
                    <button
                      type="button"
                      onClick={onNext}
                      aria-label={dict.product.nextImage}
                      className="absolute right-6 top-1/2 -translate-y-1/2 text-2xl text-paper/60 transition-colors hover:text-paper"
                    >
                      →
                    </button>
                  </>
                ) : null}
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}
