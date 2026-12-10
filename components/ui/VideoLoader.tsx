"use client";

import React, { useState, useEffect, useRef } from "react";

export const VideoLoader: React.FC = () => {
  const [isVisible, setIsVisible] = useState(true);
  const [isFading, setIsFading] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleFinish = () => {
    setIsFading(true);
    setTimeout(() => {
      setIsVisible(false);
    }, 500);
  };

  useEffect(() => {
    if (isVisible) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isVisible]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn("Autoplay was prevented or video couldn't play:", err);
        });
      }
    }

    const safetyTimeout = setTimeout(() => {
      handleFinish();
    }, 10000);

    return () => clearTimeout(safetyTimeout);
  }, []);

  if (!isVisible) return null;

  return (
    <div
      className={`fixed inset-0 z-[99999] flex h-[100dvh] w-full items-center justify-center bg-black transition-opacity duration-500 ease-out ${
        isFading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <video
        ref={videoRef}
        src="/loading.mp4"
        poster="/logo.jpeg"
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={handleFinish}
        onError={handleFinish}
        className="h-full w-full object-cover"
      />

      <button
        type="button"
        onClick={handleFinish}
        className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10 min-h-[36px] rounded-lg border border-white/25 bg-black/75 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:border-white/50 hover:bg-black"
      >
        Skip
      </button>
    </div>
  );
};
