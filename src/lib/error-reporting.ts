type ErrorReportContext = Record<string, unknown>;

declare global {
  interface Window {
    __appErrorReporter?: (payload: {
      message: string;
      stack?: string;
      filename?: string;
      context?: ErrorReportContext;
    }) => void;
  }
}

export function reportError(error: unknown, context: ErrorReportContext = {}) {
  if (typeof window === "undefined") return;

  const message =
    error instanceof Response
      ? `Response ${error.status}${error.url ? ` at ${error.url}` : ""}`
      : error instanceof Error
        ? error.message
        : String(error);

  console.error("[app-error]", message, context, error);

  window.__appErrorReporter?.({
    message,
    stack: error instanceof Error ? error.stack : undefined,
    filename: window.location.pathname,
    context,
  });
}
