"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/cn";

function fmt(t: number) {
  if (!Number.isFinite(t) || t < 0) return "0:00";
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Paprastas, prieinamas garso grotuvas failams perklausyti svetainėje. */
export function AudioPlayer({ src, title, className }: { src: string; title: string; className?: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    el.volume = volume;
    el.muted = muted;
  }, [volume, muted]);

  const toggle = async () => {
    const el = audio.current;
    if (!el) return;
    if (el.paused) {
      // Sustabdome kitus grotuvus puslapyje.
      document.querySelectorAll("audio").forEach((a) => a !== el && a.pause());
      setLoading(true);
      try {
        await el.play();
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    } else {
      el.pause();
    }
  };

  const pct = duration ? (time / duration) * 100 : 0;

  return (
    <div className={cn("flex items-center gap-3 rounded-xl border border-border bg-surface-2 px-3 py-2.5", className)}>
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onError={() => setError(true)}
      />
      <button
        type="button"
        onClick={toggle}
        disabled={error}
        aria-label={playing ? `Pristabdyti: ${title}` : `Groti: ${title}`}
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-white shadow-sm transition-colors hover:bg-accent-hover disabled:bg-border-strong"
      >
        {playing ? <Pause className="size-4" fill="currentColor" aria-hidden /> : <Play className={cn("ml-0.5 size-4", loading && "animate-pulse")} fill="currentColor" aria-hidden />}
      </button>
      <div className="min-w-0 flex-1">
        {error ? (
          <p className="text-xs text-muted">Naršyklė negali groti šio formato – atsisiųskite failą.</p>
        ) : (
          <>
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={time}
              onChange={(e) => {
                const el = audio.current;
                if (el) el.currentTime = Number(e.target.value);
              }}
              className="range block h-5"
              style={{ ["--range-pct" as string]: `${pct}%` }}
              aria-label={`Takelio eiga: ${title}`}
              aria-valuetext={`${fmt(time)} iš ${fmt(duration)}`}
            />
            <div className="flex justify-between text-[0.7rem] text-muted tabular-nums">
              <span>{fmt(time)}</span>
              <span>{fmt(duration)}</span>
            </div>
          </>
        )}
      </div>
      <div className="hidden items-center gap-1.5 sm:flex">
        <button type="button" onClick={() => setMuted((m) => !m)} className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface-3 hover:text-ink" aria-label={muted ? "Įjungti garsą" : "Išjungti garsą"}>
          {muted || volume === 0 ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={muted ? 0 : volume}
          onChange={(e) => {
            setVolume(Number(e.target.value));
            setMuted(false);
          }}
          className="range w-20"
          style={{ ["--range-pct" as string]: `${(muted ? 0 : volume) * 100}%` }}
          aria-label="Garsumas"
        />
      </div>
    </div>
  );
}
