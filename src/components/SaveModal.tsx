// Save-to-gallery modal. Collects the poster's name (<=30) and a comment (<=140), applies a
// light client-side profanity filter, asks for a Turnstile bot check (when a site key is set),
// and posts to the save edge function. Shows clear validation and rate-limit messages.

import { useEffect, useRef, useState } from "react";
import { EDGE_BASE } from "@/lib/supabase";
import { MAX_NAME_LEN, MAX_COMMENT_LEN, type SweaterSpec } from "@/sweater/catalog";
import { Dialog } from "@/components/Dialog";
import { renderTurnstile, type TurnstileHandle } from "@/lib/turnstile";

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

interface Props {
  spec: SweaterSpec;
  onClose: () => void;
  onSaved: (id: string) => void;
}

const BANNED = ["fuck", "shit", "bitch", "asshole", "bastard", "dick", "piss", "cunt", "slut", "whore", "damn", "crap"];
const BANNED_RE = new RegExp(`\\b(${BANNED.join("|")})\\b`, "gi");
function mask(s: string) {
  return s.replace(BANNED_RE, (m) => m[0] + "*".repeat(Math.max(1, m.length - 1)));
}

export function SaveModal({ spec, onClose, onSaved }: Props) {
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Please add your name.");
    if (!comment.trim()) return setError("Please add a short comment.");
    if (name.length > MAX_NAME_LEN) return setError(`Name must be ${MAX_NAME_LEN} characters or fewer.`);
    if (comment.length > MAX_COMMENT_LEN) return setError(`Comment must be ${MAX_COMMENT_LEN} characters or fewer.`);
    if (TURNSTILE_SITE_KEY && !turnstileToken.current) return setError("Please complete the bot check first.");
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${EDGE_BASE}/save-sweater`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spec, name: mask(name.trim()), comment: mask(comment.trim()), turnstileToken: turnstileToken.current }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        // a token is single-use, so get a fresh one before the next try
        turnstileHandle.current?.reset();
        turnstileToken.current = null;
        return setError(data.error ?? "Could not save your sweater.");
      }
      onSaved(data.id);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog title="Save to gallery" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {error && <p className="alert alert-error" role="alert">{error}</p>}

        <div>
          <label className="field-label" htmlFor="save-name">Your name<span className="text-empathy-dark" aria-hidden="true"> *</span></label>
          <input
            id="save-name"
            aria-required="true"
            className="input"
            type="text"
            value={name}
            maxLength={MAX_NAME_LEN}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Jolly Jo"
            autoComplete="nickname"
            autoFocus
          />
          <p className="mt-1 text-right text-sm text-space-base">{name.length}/{MAX_NAME_LEN}</p>
        </div>

        <div>
          <label className="field-label" htmlFor="save-comment">Comment<span className="text-empathy-dark" aria-hidden="true"> *</span></label>
          <textarea
            id="save-comment"
            aria-required="true"
            className="input textarea"
            value={comment}
            maxLength={MAX_COMMENT_LEN}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Say something fun about your sweater…"
            rows={3}
          />
          <p className="mt-1 text-right text-sm text-space-base">{comment.length}/{MAX_COMMENT_LEN}</p>
        </div>

        {TURNSTILE_SITE_KEY && <div ref={turnstileRef} className="min-h-[65px]" />}

        <div>
          <button type="submit" className="btn btn-outline btn-arrow" disabled={busy}>
            {busy ? "Saving…" : "Save to gallery"}
          </button>
        </div>
        <p className="text-sm text-space-base">
          Your sweater, name and comment will be public. Names and comments are filtered
          for profanity, and posts are hidden after 3 reports.
        </p>
      </form>
    </Dialog>
  );
}
