import { useCallback, useRef } from "react";

export function usePreventMultipleClicks(delay: number = 1000) {
  const isProcessing = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const preventMultipleClicks = useCallback(
    (callback: () => void | Promise<void>) => {
      if (isProcessing.current) {
        return;
      }

      isProcessing.current = true;

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      const result = callback();

      if (result instanceof Promise) {
        result.finally(() => {
          timeoutRef.current = setTimeout(() => {
            isProcessing.current = false;
          }, delay);
        });
      } else {
        timeoutRef.current = setTimeout(() => {
          isProcessing.current = false;
        }, delay);
      }
    },
    [delay]
  );

  return preventMultipleClicks;
}
