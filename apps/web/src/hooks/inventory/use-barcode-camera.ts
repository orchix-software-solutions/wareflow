import { useEffect, useRef, useState, type RefObject } from "react";

// Native browser API (Chrome/Edge on Android, macOS, Windows). Not in TS's DOM lib yet.
interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<Array<{ rawValue: string }>>;
}
declare global {
  interface Window {
    BarcodeDetector?: new () => BarcodeDetectorLike;
  }
}

export type CameraStatus = "idle" | "starting" | "scanning" | "unsupported" | "denied";

/**
 * Streams the rear camera into `videoRef` while `active`, and calls `onDetect`
 * once with the first code read. No library: uses the browser's BarcodeDetector.
 */
export function useBarcodeCamera(
  videoRef: RefObject<HTMLVideoElement | null>,
  active: boolean,
  onDetect: (code: string) => void,
): CameraStatus {
  const [status, setStatus] = useState<CameraStatus>("idle");
  const onDetectRef = useRef(onDetect);
  onDetectRef.current = onDetect;

  useEffect(() => {
    if (!active) {
      setStatus("idle");
      return;
    }
    if (!window.BarcodeDetector || !navigator.mediaDevices?.getUserMedia) {
      setStatus("unsupported");
      return;
    }

    const detector = new window.BarcodeDetector();
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    setStatus("starting");

    const tick = async () => {
      if (stopped || !videoRef.current) return;
      try {
        const [hit] = await detector.detect(videoRef.current);
        if (hit?.rawValue) {
          stopped = true;
          onDetectRef.current(hit.rawValue);
          return;
        }
      } catch {
        // frame not ready yet
      }
      timer = setTimeout(tick, 250);
    };

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then((s) => {
        if (stopped) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          void videoRef.current.play();
        }
        setStatus("scanning");
        tick();
      })
      .catch(() => setStatus("denied"));

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [active, videoRef]);

  return status;
}
