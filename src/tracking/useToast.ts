import { useEffect, useState } from "react";

/** A toast message that clears itself after a few seconds. */
export function useToast(): [string | null, (t: string) => void] {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    if (!text) return;
    const t = setTimeout(() => setText(null), 3200);
    return () => clearTimeout(t);
  }, [text]);
  return [text, setText];
}
