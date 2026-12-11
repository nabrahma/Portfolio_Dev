"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon, MailIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/**
 * Click copies the address; the icon morphs to a tick for a moment.
 * Falls back to opening the mail client when the clipboard is blocked.
 */
export function CopyEmail({ email, className }: { email: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "group ui-fast hit-area flex cursor-pointer items-center gap-1.5 text-base leading-relaxed text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      <span className="relative grid size-4 place-items-center" aria-hidden="true">
        <MailIcon size={16} className={cn("ui-fast absolute", copied ? "scale-50 opacity-0" : "group-hover:scale-50 group-hover:opacity-0")} />
        <CopyIcon size={15} className={cn("ui-fast absolute", copied ? "scale-50 opacity-0" : "scale-50 opacity-0 group-hover:scale-100 group-hover:opacity-100")} />
        <CheckIcon size={16} className={cn("ui-fast absolute text-accent", copied ? "scale-100 opacity-100" : "scale-50 opacity-0")} />
      </span>
      {email}
      <span className="sr-only" aria-live="polite">
        {copied ? "Email address copied" : ", copy email address"}
      </span>
    </button>
  );
}
