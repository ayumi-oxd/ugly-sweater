// Gallery grid with pagination. Each card renders the sweater from its stored
// JSON spec (no images stored). Newest first. Includes a Report button.

import { useEffect, useRef, useState, useCallback } from "react";
import { EDGE_BASE } from "@/lib/supabase";
import { renderTurnstile, type TurnstileHandle } from "@/lib/turnstile";
import { Sweater } from "@/sweater/Sweater";
import { isSweaterSpec, type SweaterSpec } from "@/sweater/catalog";
import { Dialog } from "@/components/Dialog";
import { Loader2 } from "lucide-react";

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

// OXD "lighter" brand tints, rotated behind the gallery sweaters
const CARD_BGS = [
  "bg-water-lighter", "bg-spark-lighter", "bg-wilderness-lighter",
  "bg-empathy-lighter", "bg-imagination-lighter",
];

interface GalleryItem {
  id: string;
  spec: SweaterSpec;
  name: string;
  comment: string;
  reports: number;
  created_at: string;
}

export function Gallery({ refreshKey }: { refreshKey: number }) {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const pageSize = 12;

  const load = useCallback(async (p: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${EDGE_BASE}/gallery?page=${p}&pageSize=${pageSize}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Load failed");
      const valid = (data.items ?? []).filter((it: GalleryItem) => isSweaterSpec(it.spec));
      setItems(valid);
      setTotal(data.total ?? 0);
    } catch {
      setError("Couldn’t load the gallery. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page);
  }, [page, load, refreshKey]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const onReported = (id: string) => {
    setReportingId(null);
    // hide it from this viewer right away
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  return (
    <div className="container-oxd section-sm">
      <div className="section-intro mb-12">
        <h2 className="section-title">Community gallery</h2>
        <p className="section-text">
          {loading ? "Loading the latest sweaters…" : `${total} ${total === 1 ? "sweater" : "sweaters"} and counting.`}
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20" role="status">
          <Loader2 className="animate-spin" size={32} aria-hidden="true" />
          <span className="sr-only">Loading gallery</span>
        </div>
      ) : error ? (
        <p className="alert alert-error">{error}</p>
      ) : items.length === 0 ? (
        <p className="text-xl">No sweaters yet. Be the first to save one!</p>
      ) : (
        <>
          <ul className="m-0 grid list-none grid-cols-1 gap-x-6 gap-y-12 p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((it, i) => (
              <li key={it.id} className="card">
                <div className={`card-image flex items-center justify-center ${CARD_BGS[i % CARD_BGS.length]}`}>
                  <div className="w-[72%]">
                    <Sweater spec={it.spec} />
                  </div>
                </div>
                <h3 className="card-eyebrow truncate">{it.name}</h3>
                <p className="m-0 line-clamp-3 leading-snug">{it.comment}</p>
                <div className="flex items-center justify-between gap-4">
                  <p className="card-meta">{new Date(it.created_at).toLocaleDateString()}</p>
                  <button
                    type="button"
                    className="link link-hover text-sm font-bold"
                    onClick={() => setReportingId(it.id)}
                    aria-label={`Report the sweater by ${it.name}`}
                  >
                    Report
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <nav className="mt-16 flex flex-wrap items-center justify-center gap-4" aria-label="Gallery pages">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              Previous
            </button>
            <span className="font-bold">Page {page} of {totalPages}</span>
            <button
              type="button"
              className="btn btn-outline btn-arrow"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              Next
            </button>
          </nav>
        </>
      )}

      {reportingId && (
        <ReportModal
          sweaterId={reportingId}
          onClose={() => setReportingId(null)}
          onDone={onReported}
        />
      )}
    </div>
  );
}

function ReportModal({ sweaterId, onClose, onDone }: {
  sweaterId: string;
  onClose: () => void;
  onDone: (id: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const turnstileHandle = useRef<TurnstileHandle | null>(null);
  const turnstileToken = useRef<string | null>(null);

  useEffect(() => {
    if (!turnstileRef.current || !TURNSTILE_SITE_KEY) return;
    let cancelled = false;
    renderTurnstile(turnstileRef.current, TURNSTILE_SITE_KEY, (token) => {
      turnstileToken.current = token;
    }).then((h) => {
      if (!cancelled) turnstileHandle.current = h;
    });
    return () => {
      cancelled = true;
      turnstileHandle.current?.remove();
    };
  }, []);

  const submit = async () => {
    if (TURNSTILE_SITE_KEY && !turnstileToken.current) {
      setError("Please complete the bot check first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${EDGE_BASE}/report-sweater`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sweaterId, turnstileToken: turnstileToken.current }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not submit report.");
        turnstileHandle.current?.reset();
        turnstileToken.current = null;
        return;
      }
      onDone(sweaterId);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog title="Report this sweater?" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="m-0">Sweaters are hidden from the gallery after 3 reports.</p>
        {error && <p className="alert alert-error" role="alert">{error}</p>}
        {TURNSTILE_SITE_KEY && <div ref={turnstileRef} className="min-h-[65px]" />}
        <div>
          <button type="button" className="btn btn-outline btn-arrow" onClick={submit} disabled={busy}>
            {busy ? "Reporting…" : "Report"}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
