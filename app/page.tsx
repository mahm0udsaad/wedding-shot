import Link from "next/link";
import { ArrowUpRight, Camera, Images } from "lucide-react";

export default function HomePage() {
  return (
    <main className="home">
      <nav className="home-nav" aria-label="Main navigation">
        <Link href="/" className="wordmark">
          WEDDING DROP
        </Link>
        <Link href="/planner" className="text-link">
          Open gallery <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </nav>

      <section className="home-hero">
        <p className="eyebrow">A SHARED PHOTO DROP</p>
        <h1>Every angle of the day, captured by the people in it.</h1>
        <p className="home-intro">
          One QR code. No app and no guest accounts. Every photo arrives
          together in the wedding gallery.
        </p>
        <div className="home-actions">
          <Link href="/planner" className="button button-dark">
            Set up a wedding
          </Link>
          <Link href="/demo" className="button button-ghost-dark">
            Try the guest camera
          </Link>
        </div>
      </section>

      <section className="home-proof" aria-label="How it works">
        <article>
          <Camera size={22} strokeWidth={1.5} aria-hidden="true" />
          <span>01</span>
          <h2>Scan and shoot</h2>
          <p>The QR code opens directly into a camera-first guest experience.</p>
        </article>
        <article className="proof-featured">
          <Images size={22} strokeWidth={1.5} aria-hidden="true" />
          <span>02</span>
          <h2>Keep it together</h2>
          <p>Every submitted photo lands together on one simple gallery page.</p>
        </article>
      </section>
    </main>
  );
}
