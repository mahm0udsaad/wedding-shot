"use client";

import {
  Camera,
  Check,
  ImagePlus,
  LoaderCircle,
  RotateCcw,
  X,
} from "lucide-react";
import { ChangeEvent, useCallback, useEffect, useRef, useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase-browser";
import type { WeddingTheme } from "@/lib/types";

type GuestCameraProps = {
  coupleNames: string;
  eventDate?: string;
  token: string;
  uploadOpen?: boolean;
  demo?: boolean;
  theme?: WeddingTheme;
};

type CameraState =
  | "starting"
  | "live"
  | "permission"
  | "preview"
  | "uploading"
  | "success";

const MAX_CAPTURE_WIDTH = 1800;

export default function GuestCamera({
  coupleNames,
  eventDate,
  token,
  uploadOpen = true,
  demo = false,
  theme = "midnight",
}: GuestCameraProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<CameraState>(
    uploadOpen ? "starting" : "permission",
  );
  const [photo, setPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState(
    uploadOpen ? "" : "Photo submissions are closed for this wedding.",
  );

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(async () => {
    if (!uploadOpen) return;

    stopCamera();
    setError("");
    setState("starting");

    if (!navigator.mediaDevices?.getUserMedia) {
      setState("permission");
      setError("Use your phone camera below to add a photo.");
      return;
    }

    let permissionTimer: number | undefined;

    try {
      permissionTimer = window.setTimeout(() => {
        if (!streamRef.current) {
          setState("permission");
          setError(
            "Camera permission is still waiting. Allow it, or use your phone camera below.",
          );
        }
      }, 7000);

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      });

      streamRef.current = stream;
      window.clearTimeout(permissionTimer);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setState("live");
    } catch {
      if (permissionTimer) window.clearTimeout(permissionTimer);
      setState("permission");
      setError("Camera access is off. Allow it, or use your phone camera below.");
    }
  }, [stopCamera, uploadOpen]);

  useEffect(() => {
    const timer = window.setTimeout(() => void startCamera(), 0);
    return () => {
      window.clearTimeout(timer);
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function showPreview(file: File) {
    stopCamera();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const nextUrl = URL.createObjectURL(file);
    setPhoto(file);
    setPreviewUrl(nextUrl);
    setState("preview");
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const scale = Math.min(1, MAX_CAPTURE_WIDTH / video.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) return;

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        showPreview(
          new File([blob], `wedding-photo-${Date.now()}.jpg`, {
            type: "image/jpeg",
          }),
        );
      },
      "image/jpeg",
      0.9,
    );
  }

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    if (!selected) return;
    if (!selected.type.startsWith("image/")) {
      setError("Please choose an image.");
      return;
    }
    showPreview(selected);
    event.target.value = "";
  }

  async function submitPhoto() {
    if (!photo) return;
    setState("uploading");
    setError("");

    if (demo) {
      window.setTimeout(() => setState("success"), 900);
      return;
    }

    try {
      const signedResponse = await fetch(`/api/weddings/${token}/upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: photo.name,
          fileType: photo.type,
          fileSize: photo.size,
        }),
      });
      const signedResult = await signedResponse.json();
      if (!signedResponse.ok) {
        throw new Error(signedResult.error || "Could not prepare the upload.");
      }

      const supabase = getSupabaseBrowser();
      const uploadResult = await supabase.storage
        .from("wedding-photos")
        .uploadToSignedUrl(
          signedResult.path,
          signedResult.signedToken,
          photo,
          { contentType: photo.type || "image/jpeg" },
        );

      if (uploadResult.error) throw uploadResult.error;

      const completeResponse = await fetch(
        `/api/weddings/${token}/upload/complete`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photoId: signedResult.photoId }),
        },
      );
      const completeResult = await completeResponse.json();
      if (!completeResponse.ok) {
        throw new Error(completeResult.error || "Could not finish the upload.");
      }

      setState("success");
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "The photo could not be uploaded. Please try again.",
      );
      setState("preview");
    }
  }

  function takeAnother() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPhoto(null);
    void startCamera();
  }

  return (
    <main className="camera-shell" data-theme={theme}>
      <header className="camera-header">
        <div>
          <p className="camera-date">{eventDate || "SHARE THE DAY"}</p>
          <h1>{coupleNames}</h1>
        </div>
        <span className="private-mark">PRIVATE GALLERY</span>
      </header>

      <section className="camera-stage" aria-live="polite">
        <video
          ref={videoRef}
          className={`camera-video ${state === "live" ? "is-visible" : ""}`}
          playsInline
          muted
          aria-label="Camera preview"
        />

        {state === "starting" && (
          <div className="camera-center">
            <LoaderCircle className="spin" size={30} aria-hidden="true" />
            <p>Opening your camera</p>
          </div>
        )}

        {state === "permission" && (
          <div className="camera-center permission-copy">
            <Camera size={38} strokeWidth={1.4} aria-hidden="true" />
            <h2>{uploadOpen ? "Camera needed" : "Thanks for being here"}</h2>
            <p>{error}</p>
            {uploadOpen && (
              <button className="button button-light" onClick={startCamera}>
                Allow camera
              </button>
            )}
          </div>
        )}

        {(state === "preview" || state === "uploading") && previewUrl && (
          <>
            {/* A local object URL is safe and intentionally not optimized. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="camera-preview" src={previewUrl} alt="Your photo" />
            {state === "uploading" && (
              <div className="upload-overlay">
                <LoaderCircle className="spin" size={34} aria-hidden="true" />
                <p>Adding your photo</p>
              </div>
            )}
          </>
        )}

        {state === "success" && (
          <div className="camera-center success-copy">
            <span className="success-icon">
              <Check size={34} aria-hidden="true" />
            </span>
            <p className="eyebrow light">PHOTO ADDED</p>
            <h2>You&apos;re part of their story.</h2>
            <p>Your photo is now safely with the wedding planner.</p>
            <button className="button button-light" onClick={takeAnother}>
              Take another
            </button>
          </div>
        )}
      </section>

      {state === "live" && (
        <div className="camera-controls">
          <button
            className="camera-secondary-action"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Choose an existing photo"
          >
            <ImagePlus size={22} aria-hidden="true" />
          </button>
          <button
            className="shutter"
            onClick={capturePhoto}
            aria-label="Take photo"
          >
            <span />
          </button>
          <span className="control-spacer" aria-hidden="true" />
        </div>
      )}

      {state === "preview" && (
        <div className="camera-review">
          <button className="button button-ghost-light" onClick={takeAnother}>
            <RotateCcw size={18} aria-hidden="true" /> Retake
          </button>
          <button className="button button-light" onClick={submitPhoto}>
            Use this photo
          </button>
        </div>
      )}

      {state === "permission" && uploadOpen && (
        <div className="camera-review single-action">
          <button
            className="button button-light"
            onClick={() => fileInputRef.current?.click()}
          >
            <ImagePlus size={18} aria-hidden="true" />
            Use phone camera
          </button>
        </div>
      )}

      {state === "preview" && error && (
        <div className="camera-error" role="alert">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Dismiss error">
            <X size={17} aria-hidden="true" />
          </button>
        </div>
      )}

      <input
        ref={fileInputRef}
        className="visually-hidden"
        type="file"
        accept="image/*"
        capture="environment"
        onChange={choosePhoto}
        tabIndex={-1}
      />
    </main>
  );
}
