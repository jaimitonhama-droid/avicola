"use client";

import { useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

interface VideoGalleryCardProps {
  title: string;
  caption: string;
  youtubeId?: string;
  mp4Url?: string;
}

export function VideoGalleryCard({
  title,
  caption,
  youtubeId,
  mp4Url,
}: VideoGalleryCardProps) {
  const [started, setStarted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  function togglePlayPause() {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;

    const func = isPaused ? "playVideo" : "pauseVideo";
    win.postMessage(
      JSON.stringify({ event: "command", func, args: "" }),
      "*"
    );
    setIsPaused((prev) => !prev);
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E8DFCE] bg-white">
      <div
        style={{
          position: "relative",
          width: "100%",
          paddingTop: "56.25%",
          overflow: "hidden",
          backgroundColor: "#E4DEC9",
        }}
      >
        {!started ? (
          <button
            type="button"
            onClick={() => {
              setStarted(true);
              setIsPaused(false);
            }}
            aria-label={`Reproduzir vídeo: ${title}`}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              display: "block",
              padding: 0,
              border: 0,
              cursor: "pointer",
            }}
            className="group"
          >
            {youtubeId ? (
              <img
                src={`https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`}
                alt={title}
                loading="lazy"
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  display: "block",
                }}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#E4DEC9] text-xs text-[#5B665E]">
                {title}
              </div>
            )}

            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                backgroundColor: "rgba(24, 34, 27, 0.22)",
              }}
            />

            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <span className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E8DFCE] bg-[#FBF7EF]/95 px-5 py-2.5 text-xs font-bold text-[#2F6B3A] shadow-lg transition-transform group-hover:scale-105">
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Assistir vídeo</span>
              </span>
            </div>
          </button>
        ) : mp4Url ? (
          <video
            src={mp4Url}
            controls
            autoPlay
            playsInline
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
        ) : (
          <>
            {/* Iframe com zoom de 164% para cortar barras do YouTube também no telemóvel */}
            <iframe
              ref={iframeRef}
              width="164%"
              height="164%"
              src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&controls=0&enablejsapi=1&rel=0&playsinline=1&iv_load_policy=3`}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              style={{
                position: "absolute",
                top: "-32%",
                left: "-32%",
                width: "164%",
                height: "164%",
                border: 0,
                display: "block",
              }}
            />

            {/* Espelho / película à frente: evita hover do YouTube e controla Play/Pause próprio */}
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={isPaused ? "Continuar vídeo" : "Pausar vídeo"}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                border: 0,
                padding: 0,
                cursor: "pointer",
                backgroundColor: isPaused
                  ? "rgba(24, 34, 27, 0.58)"
                  : "rgba(47, 107, 58, 0.04)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
              className="group"
            >
              {isPaused ? (
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-[#E8DFCE] bg-[#2F6B3A] text-white shadow-lg">
                  <Play className="ml-0.5 h-6 w-6 fill-current" />
                </span>
              ) : (
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#18221B]/50 text-white opacity-0 transition-opacity group-hover:opacity-100">
                  <Pause className="h-5 w-5" />
                </span>
              )}
            </button>
          </>
        )}
      </div>

      <div className="p-4">
        <h3 className="text-sm font-bold text-[#18221B]">{title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[#5B665E]">
          {caption}
        </p>
      </div>
    </div>
  );
}
