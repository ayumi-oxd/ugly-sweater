import { useEffect, useRef, useState } from "react";
import {
  BODY_PATTERN_LABELS, CENTER_MOTIF_LABELS, MAX_PROMPT_LEN,
  isSweaterSpec, randomSpec, type SweaterSpec,
} from "@/sweater/catalog";
import { Sweater } from "@/sweater/Sweater";
import { EditorControls } from "@/components/EditorControls";
import { Gallery } from "@/components/Gallery";
import { SaveModal } from "@/components/SaveModal";
import { EDGE_BASE } from "@/lib/supabase";
import { renderTurnstile, type TurnstileHandle } from "@/lib/turnstile";
import { Loader2 } from "lucide-react";

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

export default function App() {
  const [spec, setSpec] = useState<SweaterSpec>(() => randomSpec());
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showSave, setShowSave] = useState(false);
  const [galleryKey, setGalleryKey] = useState(0);

  const turnstileRef = useRef<HTMLDivElement>(null);
  const turnstileHandle = useRef<TurnstileHandle | null>(null);
  const turnstileToken = useRef<string | null>(null);

  useEffect(() => {
    if (!turnstileRef.current || !TURNSTILE_SITE_KEY) return;
    let cancelled = false;
    renderTurnstile(turnstileRef.current, TURNSTILE_SITE_KEY, (token) => {
      turnstileToken.current = token;
    }).then((h) => {
      if (cancelled) return;
      turnstileHandle.current = h;
    });
    return () => {
      cancelled = true;
      turnstileHandle.current?.remove();
    };
  }, []);

  const resetTurnstile = () => {
    turnstileHandle.current?.reset();
    turnstileToken.current = null;
  };

  const generateAI = async () => {
    if (prompt.trim().length === 0) {
      setError("Describe your dream sweater first.");
      return;
    }
    if (prompt.length > MAX_PROMPT_LEN) {
      setError(`Keep it under ${MAX_PROMPT_LEN} characters.`);
      return;
    }
    if (TURNSTILE_SITE_KEY && !turnstileToken.current) {
      setError("Please complete the bot check first.");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`${EDGE_BASE}/generate-ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, turnstileToken: turnstileToken.current }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        if (data.limit || data.dailyCap) {
          setNotice("You can still change every part of the current design by hand below.");
        }
        return;
      }
      if (!isSweaterSpec(data.spec)) {
        setError("Got an invalid design back. Please try again.");
        return;
      }
      setSpec(data.spec);
      if (data.cached) setNotice("Reused a saved design for that prompt.");
      else if (data.fallback) setNotice("AI isn’t available right now, so here’s a random design.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
      resetTurnstile();
    }
  };

  const promptLen = prompt.length;

  return (
    <div className="min-h-screen bg-white text-space-dark">
      {/* Header */}
      <div className="container-oxd">
        <header className="site-header">
          <a className="site-header-logo" href="#top">Ugly Sweater Generator</a>
          <nav className="site-nav" aria-label="Main">
            <ul className="site-nav-list">
              <li><a className="nav-link" href="#studio">Design</a></li>
              <li><a className="nav-link" href="#gallery">Gallery</a></li>
            </ul>
          </nav>
        </header>
      </div>

      <main id="top">
        {/* Intro */}
        <section className="container-oxd section-sm">
          <div className="section-intro">
            <p className="eyebrow text-empathy-dark">Holiday season 2026</p>
            <h1 className="section-title mt-4">Design a gloriously ugly holiday sweater.</h1>
            <p className="section-text">
              Describe it in a few words, let AI pick the pieces, then tweak every detail by hand and share it in the gallery.
            </p>
          </div>
        </section>

        {/* Studio */}
        <section id="studio" className="container-oxd pb-16 md:pb-24 scroll-mt-4">
          <div className="oxd-grid gap-y-10">
            {/* Preview */}
            <div className="col-span-full md:col-span-7 md:sticky md:top-4 md:self-start">
              <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-space-lightest">
                <div className="shape shape-circle absolute w-[82%] aspect-square bg-spark-light" aria-hidden="true" />
                <div className="relative w-[70%]">
                  <Sweater spec={spec} />
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <p className="eyebrow text-space-base">
                  {CENTER_MOTIF_LABELS[spec.center_motif]} · {BODY_PATTERN_LABELS[spec.body_pattern]}
                  {spec.extras.length > 0 && ` · +${spec.extras.length} extras`}
                </p>
                <button className="btn btn-outline btn-arrow" onClick={() => setShowSave(true)}>
                  Save to gallery
                </button>
              </div>
            </div>

            {/* Controls */}
            <div className="col-span-full md:col-span-5">
              <div className="flex flex-col">
                <div>
                  <label className="field-label" htmlFor="prompt">Describe your sweater</label>
                  <textarea
                    id="prompt"
                    className="input textarea"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value.slice(0, MAX_PROMPT_LEN))}
                    rows={3}
                    placeholder="e.g. a sweater for a cat-loving accountant"
                    aria-describedby="prompt-count"
                  />
                  <p id="prompt-count" className="mt-1 text-right text-sm text-space-base">
                    {promptLen}/{MAX_PROMPT_LEN}
                  </p>
                </div>

                {TURNSTILE_SITE_KEY && <div ref={turnstileRef} className="min-h-[65px]" />}

                <div>
                  <button className="btn btn-outline btn-arrow" onClick={generateAI} disabled={busy}>
                    {busy && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
                    {busy ? "Designing…" : "Generate with AI"}
                  </button>
                  <p className="mt-2 text-sm text-space-base">
                    AI doesn’t draw your idea from scratch. It picks the closest matches from the
                    motifs, patterns, borders and colours below, and writes the slogan to fit.
                  </p>
                </div>

                <div aria-live="polite" className="flex flex-col gap-2">
                  {error && <p className="alert alert-error">{error}</p>}
                  {notice && <p className="alert alert-info">{notice}</p>}
                </div>
              </div>

              <hr className="my-8 border-t-2 border-space-dark" />

              <h2 className="font-serif text-3xl">Tweak your design</h2>
              <p className="mt-1 mb-6 text-space-base">Changes here are instant and never call the AI.</p>
              <EditorControls spec={spec} onChange={setSpec} />
            </div>
          </div>
        </section>

        {/* Gallery */}
        <section id="gallery" className="bg-space-lightest scroll-mt-4">
          <Gallery refreshKey={galleryKey} />
        </section>
      </main>

      <footer className="site-footer">
        <div className="container-oxd">
          <div className="site-footer-bottom mt-0 border-t-0 pt-0">
            <p className="font-bold text-lg">Ugly Sweater Generator</p>
            <p>AI only picks the design. Every sweater is drawn live in your browser.</p>
          </div>
        </div>
      </footer>

      {showSave && (
        <SaveModal
          spec={spec}
          onClose={() => setShowSave(false)}
          onSaved={() => {
            setShowSave(false);
            setGalleryKey((k) => k + 1);
            setNotice("Your sweater is in the gallery!");
          }}
        />
      )}
    </div>
  );
}
