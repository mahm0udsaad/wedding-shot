"use client";

import {
  ArrowDownToLine,
  Check,
  Copy,
  Image as ImageIcon,
  LoaderCircle,
  Palette,
  QrCode,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { FormEvent, useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import type { GalleryPhoto, Wedding, WeddingTheme } from "@/lib/types";

type PlannerPayload = {
  wedding: Wedding | null;
  photos: GalleryPhoto[];
  error?: string;
};

const THEMES: Array<{
  id: WeddingTheme;
  name: string;
  description: string;
}> = [
  { id: "classic", name: "Classic", description: "Ivory and warm ink" },
  { id: "garden", name: "Garden", description: "Soft sage and deep olive" },
  { id: "midnight", name: "Midnight", description: "Dark, cinematic contrast" },
];

type ThemePickerProps = {
  label: string;
  description: string;
  value: WeddingTheme;
  onChange: (theme: WeddingTheme) => void;
};

function ThemePicker({
  label,
  description,
  value,
  onChange,
}: ThemePickerProps) {
  return (
    <fieldset className="theme-picker">
      <legend>{label}</legend>
      <p>{description}</p>
      <div className="theme-options">
        {THEMES.map((theme) => (
          <button
            type="button"
            className={`theme-option ${value === theme.id ? "is-selected" : ""}`}
            data-preview-theme={theme.id}
            aria-pressed={value === theme.id}
            onClick={() => onChange(theme.id)}
            key={theme.id}
          >
            <span className="theme-swatch" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>
              <strong>{theme.name}</strong>
              <small>{theme.description}</small>
            </span>
            {value === theme.id && <Check size={17} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function PlannerDashboard() {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [wedding, setWedding] = useState<Wedding | null>(null);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [qrUrl, setQrUrl] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryPhoto | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [coupleNames, setCoupleNames] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [galleryTheme, setGalleryTheme] =
    useState<WeddingTheme>("classic");
  const [cameraTheme, setCameraTheme] =
    useState<WeddingTheme>("midnight");
  const [saved, setSaved] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const response = await fetch("/api/planner", { cache: "no-store" });
      const result = (await response.json()) as PlannerPayload;
      if (!response.ok) {
        throw new Error(result.error || "Could not load the gallery.");
      }
      setWedding(result.wedding);
      setPhotos(result.photos || []);
      if (result.wedding) {
        setCoupleNames(result.wedding.couple_names);
        setEventDate(result.wedding.event_date || "");
        setGalleryTheme(result.wedding.gallery_theme || "classic");
        setCameraTheme(result.wedding.camera_theme || "midnight");
      }
    } catch (dashboardError) {
      setError(
        dashboardError instanceof Error
          ? dashboardError.message
          : "Could not load the gallery.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadDashboard(), 0);
    return () => window.clearTimeout(timer);
  }, [loadDashboard]);

  useEffect(() => {
    if (!wedding) return;
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const guestUrl = `${siteUrl.replace(/\/$/, "")}/w/${wedding.public_token}`;
    void QRCode.toDataURL(guestUrl, {
      width: 760,
      margin: 2,
      color: { dark: "#151412", light: "#fffdf8" },
      errorCorrectionLevel: "H",
    }).then(setQrUrl);
  }, [wedding]);

  async function createWedding(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ coupleNames, eventDate }),
      });
      const result = (await response.json()) as PlannerPayload;
      if (!response.ok) {
        throw new Error(result.error || "Could not create the wedding.");
      }
      setWedding(result.wedding);
      if (result.wedding) {
        setGalleryTheme(result.wedding.gallery_theme || "classic");
        setCameraTheme(result.wedding.camera_theme || "midnight");
      }
    } catch (createError) {
      setError(
        createError instanceof Error
          ? createError.message
          : "Could not create the wedding.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function toggleUploads() {
    if (!wedding) return;
    setBusy(true);
    setError("");
    const nextValue = !wedding.is_upload_open;

    try {
      const response = await fetch(`/api/planner/weddings/${wedding.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isUploadOpen: nextValue }),
      });
      const result = (await response.json()) as PlannerPayload;
      if (!response.ok) {
        throw new Error(result.error || "Could not change upload status.");
      }
      if (result.wedding) setWedding(result.wedding);
    } catch (toggleError) {
      setError(
        toggleError instanceof Error
          ? toggleError.message
          : "Could not change upload status.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function saveSettings(event: FormEvent) {
    event.preventDefault();
    if (!wedding) return;
    setBusy(true);
    setError("");
    setSaved(false);

    try {
      const response = await fetch(`/api/planner/weddings/${wedding.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coupleNames,
          eventDate: eventDate || null,
          galleryTheme,
          cameraTheme,
        }),
      });
      const result = (await response.json()) as PlannerPayload;
      if (!response.ok) {
        throw new Error(result.error || "Could not save the wedding settings.");
      }
      if (result.wedding) {
        setWedding(result.wedding);
        setCoupleNames(result.wedding.couple_names);
      }
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2200);
    } catch (settingsError) {
      setError(
        settingsError instanceof Error
          ? settingsError.message
          : "Could not save the wedding settings.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function deletePhoto(photo: GalleryPhoto) {
    if (!window.confirm("Remove this photo permanently?")) return;
    setBusy(true);
    setError("");

    try {
      const response = await fetch(`/api/planner/photos/${photo.id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Could not delete the photo.");
      }
      setPhotos((current) => current.filter((item) => item.id !== photo.id));
      setSelectedPhoto(null);
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete the photo.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function copyGuestLink() {
    if (!wedding) return;
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const guestUrl = `${siteUrl.replace(/\/$/, "")}/w/${wedding.public_token}`;
    await navigator.clipboard.writeText(guestUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  function downloadQr() {
    if (!qrUrl || !wedding) return;
    const anchor = document.createElement("a");
    anchor.href = qrUrl;
    anchor.download = `${wedding.couple_names
      .replace(/\s+/g, "-")
      .toLowerCase()}-qr.png`;
    anchor.click();
  }

  if (loading) {
    return (
      <main className="dashboard-loading">
        <LoaderCircle className="spin" size={30} aria-hidden="true" />
        <p>Opening the gallery</p>
      </main>
    );
  }

  if (!wedding) {
    return (
      <main className="setup-page">
        <nav className="dashboard-nav">
          <span className="wordmark">WEDDING DROP</span>
          <span className="public-label">PUBLIC PLANNER PAGE</span>
        </nav>
        <section className="setup-card">
          <p className="eyebrow">YOUR GALLERY</p>
          <h1>Whose day are we collecting?</h1>
          <p>This is what guests will see when they scan the QR code.</p>
          <form onSubmit={createWedding}>
            <label>
              Couple&apos;s names
              <input
                value={coupleNames}
                onChange={(event) => setCoupleNames(event.target.value)}
                placeholder="Layla & Omar"
                maxLength={80}
                required
              />
            </label>
            <label>
              Wedding date
              <input
                type="date"
                value={eventDate}
                onChange={(event) => setEventDate(event.target.value)}
              />
            </label>
            {error && (
              <p className="form-message error-message" role="alert">
                {error}
              </p>
            )}
            <button className="button button-dark button-wide" disabled={busy}>
              {busy && (
                <LoaderCircle className="spin" size={18} aria-hidden="true" />
              )}
              Create gallery
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="dashboard" data-theme={galleryTheme}>
      <nav className="dashboard-nav">
        <span className="wordmark">WEDDING DROP</span>
        <span className="public-label">PUBLIC PLANNER PAGE</span>
      </nav>

      <header className="dashboard-header">
        <div>
          <p className="eyebrow">WEDDING GALLERY</p>
          <h1>{wedding.couple_names}</h1>
          <p className="dashboard-count">
            {photos.length} {photos.length === 1 ? "photo" : "photos"} collected
          </p>
        </div>
        <div className="upload-status">
          <span
            className={
              wedding.is_upload_open ? "status-open" : "status-closed"
            }
          >
            {wedding.is_upload_open ? "Accepting photos" : "Uploads paused"}
          </span>
          <button
            className="button button-ghost-dark"
            onClick={toggleUploads}
            disabled={busy}
          >
            {wedding.is_upload_open ? "Pause uploads" : "Open uploads"}
          </button>
        </div>
      </header>

      {error && (
        <div className="dashboard-error" role="alert">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Dismiss error">
            <X size={17} aria-hidden="true" />
          </button>
        </div>
      )}

      <section className="settings-panel">
        <div className="settings-intro">
          <Palette size={24} strokeWidth={1.5} aria-hidden="true" />
          <p className="eyebrow">WEDDING DETAILS</p>
          <h2>Make the page feel like their day.</h2>
          <p>
            Update the names at any time and choose how the gallery and guest
            camera should look.
          </p>
        </div>

        <form className="settings-form" onSubmit={saveSettings}>
          <div className="settings-fields">
            <label>
              Wedding name
              <input
                value={coupleNames}
                onChange={(event) => setCoupleNames(event.target.value)}
                maxLength={80}
                required
              />
            </label>
            <label>
              Wedding date
              <input
                type="date"
                value={eventDate}
                onChange={(event) => setEventDate(event.target.value)}
              />
            </label>
          </div>

          <div className="theme-settings">
            <ThemePicker
              label="Gallery theme"
              description="Applied to this wedding gallery."
              value={galleryTheme}
              onChange={setGalleryTheme}
            />
            <ThemePicker
              label="Guest camera theme"
              description="Shown after guests scan the QR."
              value={cameraTheme}
              onChange={setCameraTheme}
            />
          </div>

          <div className="settings-actions">
            <button className="button button-dark" disabled={busy}>
              {busy ? (
                <LoaderCircle className="spin" size={18} aria-hidden="true" />
              ) : saved ? (
                <Check size={18} aria-hidden="true" />
              ) : (
                <Save size={18} aria-hidden="true" />
              )}
              {saved ? "Saved" : "Save changes"}
            </button>
            <a
              className="text-link"
              href={`/w/${wedding.public_token}`}
              target="_blank"
              rel="noreferrer"
            >
              Preview guest camera
            </a>
          </div>
        </form>
      </section>

      <section className="qr-panel">
        <div className="qr-copy">
          <p className="eyebrow light">THE GUEST DOOR</p>
          <h2>Put this QR wherever the memories happen.</h2>
          <p>
            Guests scan, take a photo, and send it straight to this gallery.
          </p>
          <div className="qr-actions">
            <button className="button button-light" onClick={downloadQr}>
              <ArrowDownToLine size={18} aria-hidden="true" /> Download QR
            </button>
            <button className="button button-ghost-light" onClick={copyGuestLink}>
              {copied ? (
                <Check size={18} aria-hidden="true" />
              ) : (
                <Copy size={18} aria-hidden="true" />
              )}
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
        </div>
        <div className="qr-frame">
          {qrUrl ? (
            // A generated data URL does not need Next image optimization.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrUrl}
              alt={`Guest upload QR for ${wedding.couple_names}`}
            />
          ) : (
            <QrCode size={120} strokeWidth={1} aria-hidden="true" />
          )}
        </div>
      </section>

      <section className="gallery-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THE GALLERY</p>
            <h2>Seen through their eyes.</h2>
          </div>
          {photos.length > 0 && (
            <button
              className="icon-text-button"
              onClick={loadDashboard}
              disabled={busy}
            >
              Refresh
            </button>
          )}
        </div>

        {photos.length === 0 ? (
          <div className="empty-gallery">
            <ImageIcon size={34} strokeWidth={1.3} aria-hidden="true" />
            <h3>The first photo will appear here.</h3>
            <p>Download the QR code and let the guests take it from here.</p>
          </div>
        ) : (
          <div className="photo-grid">
            {photos.map((photo) => (
              <button
                className="photo-tile"
                key={photo.id}
                onClick={() => setSelectedPhoto(photo)}
                aria-label={`Open photo from ${new Date(
                  photo.created_at,
                ).toLocaleString()}`}
              >
                {/* Signed storage URLs are short-lived and intentionally unoptimized. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.signedUrl} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}
      </section>

      {selectedPhoto && (
        <div className="lightbox" role="dialog" aria-modal="true">
          <button
            className="lightbox-close"
            onClick={() => setSelectedPhoto(null)}
            aria-label="Close photo"
          >
            <X size={24} aria-hidden="true" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={selectedPhoto.signedUrl} alt="Guest wedding photo" />
          <div className="lightbox-actions">
            <a
              className="button button-light"
              href={selectedPhoto.signedUrl}
              target="_blank"
              rel="noreferrer"
            >
              <ArrowDownToLine size={18} aria-hidden="true" /> Open original
            </a>
            <button
              className="button button-danger"
              onClick={() => deletePhoto(selectedPhoto)}
              disabled={busy}
            >
              <Trash2 size={18} aria-hidden="true" /> Delete
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
