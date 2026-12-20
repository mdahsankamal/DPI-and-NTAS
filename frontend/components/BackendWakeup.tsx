
"use client";

import { useEffect, useState } from "react";
import { Server, LoaderCircle, CheckCircle2 } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function BackendWakeup() {
  const [showModal, setShowModal] = useState(false);
  const [seconds, setSeconds] = useState(60);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!API_URL) return;

    let active = true;
    let checking = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    let countdown: ReturnType<typeof setInterval> | undefined;

    async function checkBackend(timeout: number) {
      if (checking || !active) return false;

      checking = true;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      try {
        const response = await fetch(`${API_URL}/health`, {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        return response.ok;
      } catch {
        return false;
      } finally {
        clearTimeout(timeoutId);
        checking = false;
      }
    }

    async function start() {
      // First, check whether the backend is already awake.
      const isAwake = await checkBackend(3000);

      if (!active) return;

      if (isAwake) {
        setConnected(true);
        setShowModal(false);
        return;
      }

      // Show the modal only if the initial check fails.
      setShowModal(true);
      setSeconds(60);

      // Continue checking the actual backend status.
      timer = setInterval(async () => {
        const isReady = await checkBackend(8000);

        if (isReady && active) {
          setConnected(true);
          setShowModal(false);

          if (timer) clearInterval(timer);
          if (countdown) clearInterval(countdown);
        }
      }, 3000);

      // Countdown is informational, not a success condition.
      countdown = setInterval(() => {
        setSeconds((previous) => Math.max(0, previous - 1));
      }, 1000);
    }

    start();

    return () => {
      active = false;
      if (timer) clearInterval(timer);
      if (countdown) clearInterval(countdown);
    };
  }, []);

  if (!showModal || connected) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border bg-background p-6 shadow-2xl">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Server className="h-6 w-6 text-primary" />
          </div>

          <div>
            <h2 className="text-lg font-semibold">
              Connecting to Backend
            </h2>
            <p className="text-sm text-muted-foreground">
              Backend server is starting
            </p>
          </div>
        </div>

        <div className="mb-5 text-center">
          <p className="text-4xl font-bold tabular-nums">
            00:{String(seconds).padStart(2, "0")}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Estimated waiting time
          </p>
        </div>

        <div className="mb-5 h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all duration-1000"
            style={{ width: `${((60 - seconds) / 60) * 100}%` }}
          />
        </div>

        <div className="flex items-center justify-center gap-2 rounded-lg bg-muted/50 p-3">
          <LoaderCircle className="h-4 w-4 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">
            Please wait while we establish a connection...
          </p>
        </div>

        {seconds === 0 && (
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Still connecting. Please wait, we're checking the server.
          </p>
        )}

        <div className="mt-5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <CheckCircle2 className="h-4 w-4" />
          Your dashboard is ready. Backend connection is being established.
        </div>
      </div>
    </div>
  );
}
