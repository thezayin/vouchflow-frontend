const SENSITIVE_KEY_PATTERN =
  /(password|secret|token|apikey|authorization|otp|code|email|phone|cookie)/i;

const EMAIL_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const JWT_PATTERN = /eyJ[a-zA-Z0-9_-]+\.eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/g;
const API_KEY_PATTERN = /vf_(live|whsec|test)_[a-zA-Z0-9_-]+/g;

export function scrubSensitiveString(input: string): string {
  return input
    .replace(JWT_PATTERN, "[REDACTED_JWT]")
    .replace(API_KEY_PATTERN, "[REDACTED_KEY]")
    .replace(EMAIL_PATTERN, "[REDACTED_EMAIL]");
}

export function scrubTelemetryPayload(value: unknown): unknown {
  if (typeof value === "string") {
    return scrubSensitiveString(value);
  }
  if (Array.isArray(value)) {
    return value.map(scrubTelemetryPayload);
  }
  if (value && typeof value === "object") {
    const sanitized: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        sanitized[key] = "[REDACTED]";
      } else {
        sanitized[key] = scrubTelemetryPayload(val);
      }
    }
    return sanitized;
  }
  return value;
}

export function createW3CTraceparent(): string {
  const bytes = new Uint8Array(24);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `00-${hex.slice(0, 32)}-${hex.slice(32, 48)}-01`;
}

function parseFrontendSentryDsn(dsn?: string): { storeUrl: string; publicKey: string } | null {
  if (!dsn) return null;
  try {
    const u = new URL(dsn);
    const projectId = u.pathname.replace(/^\//, "");
    const publicKey = u.username;
    if (!projectId || !publicKey) return null;
    return {
      storeUrl: `${u.protocol}//${u.host}/api/${projectId}/store/`,
      publicKey,
    };
  } catch {
    return null;
  }
}

export interface TelemetryEvent {
  level: "info" | "warn" | "error";
  event: string;
  message: string;
  stack?: string;
  context?: Record<string, unknown>;
  timestamp: string;
}

export interface TelemetryConfig {
  ingestUrl?: string;
  sentryDsn?: string;
  posthogKey?: string;
  posthogHost?: string;
  ga4MeasurementId?: string;
}

export class TelemetryReporter {
  private readonly ingestUrl: string | undefined;
  private readonly sentry: { storeUrl: string; publicKey: string } | null;
  private readonly posthogKey: string | undefined;
  private readonly posthogHost: string;
  private readonly ga4MeasurementId: string | undefined;
  private analyticsConsentGranted = false;
  private ga4Initialized = false;
  private readonly recentEvents: TelemetryEvent[] = [];

  constructor(config?: string | TelemetryConfig) {
    const normalized: TelemetryConfig =
      typeof config === "string" ? { ingestUrl: config } : (config ?? {});
    this.ingestUrl = normalized.ingestUrl?.trim() || undefined;
    this.sentry = parseFrontendSentryDsn(normalized.sentryDsn?.trim());
    this.posthogKey = normalized.posthogKey?.trim() || undefined;
    this.posthogHost = (normalized.posthogHost?.trim() || "https://eu.i.posthog.com").replace(/\/$/, "");
    this.ga4MeasurementId = normalized.ga4MeasurementId?.trim() || undefined;
  }

  setAnalyticsConsent(granted: boolean): void {
    this.analyticsConsentGranted = granted;
    if (granted && this.ga4MeasurementId && !this.ga4Initialized && typeof document !== "undefined") {
      this.ga4Initialized = true;
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(this.ga4MeasurementId)}`;
      document.head.appendChild(script);
      const win = window as unknown as { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
      win.dataLayer = win.dataLayer || [];
      win.gtag = (...args: unknown[]) => {
        win.dataLayer?.push(args);
      };
      win.gtag("js", new Date());
      win.gtag("config", this.ga4MeasurementId, { anonymize_ip: true });
    }
  }

  trackEvent(eventName: string, properties?: Record<string, unknown>, distinctId = "anonymous"): void {
    const cleanProps = (scrubTelemetryPayload(properties ?? {}) as Record<string, unknown>);
    if (this.posthogKey && typeof fetch === "function") {
      void fetch(`${this.posthogHost}/capture/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: this.posthogKey,
          event: eventName,
          distinct_id: distinctId,
          properties: cleanProps,
          timestamp: new Date().toISOString(),
        }),
        keepalive: true,
      }).catch(() => {});
    }

    if (this.analyticsConsentGranted && this.ga4Initialized && typeof window !== "undefined") {
      const win = window as unknown as { gtag?: (...args: unknown[]) => void };
      win.gtag?.("event", eventName, cleanProps);
    }
  }

  captureException(err: unknown, context?: Record<string, unknown>): TelemetryEvent {
    const rawMessage =
      err instanceof Error
        ? err.message
        : typeof err === "string"
          ? err
          : "Unknown client error";
    const rawStack = err instanceof Error ? err.stack : undefined;

    const event: TelemetryEvent = {
      level: "error",
      event: "frontend.exception",
      message: scrubSensitiveString(rawMessage),
      ...(rawStack ? { stack: scrubSensitiveString(rawStack) } : {}),
      ...(context
        ? { context: scrubTelemetryPayload(context) as Record<string, unknown> }
        : {}),
      timestamp: new Date().toISOString(),
    };

    this.recentEvents.push(event);
    if (this.recentEvents.length > 50) {
      this.recentEvents.shift();
    }

    if (this.ingestUrl && typeof fetch === "function") {
      void fetch(this.ingestUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(event),
        keepalive: true,
      }).catch(() => {});
    }

    if (this.sentry && typeof fetch === "function") {
      void fetch(this.sentry.storeUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${this.sentry.publicKey}, sentry_client=vouchflow-web/1.0`,
        },
        body: JSON.stringify({
          timestamp: event.timestamp,
          platform: "javascript",
          level: "error",
          exception: {
            values: [{ type: "ClientError", value: event.message }],
          },
        }),
        keepalive: true,
      }).catch(() => {});
    }

    return event;
  }

  getIntegrationStatus() {
    return {
      piiRedactionEnabled: true,
      sentryConfigured: Boolean(this.sentry),
      posthogConfigured: Boolean(this.posthogKey),
      ga4Configured: Boolean(this.ga4MeasurementId),
      ga4ConsentGranted: this.analyticsConsentGranted,
      w3cTracePropagation: true,
    };
  }

  getRecentEvents(): readonly TelemetryEvent[] {
    return this.recentEvents;
  }
}

const env = (import.meta as { env?: Record<string, string | undefined> }).env;
export const telemetryReporter = new TelemetryReporter({
  ingestUrl: env?.VITE_TELEMETRY_URL,
  sentryDsn: env?.VITE_SENTRY_DSN,
  posthogKey: env?.VITE_POSTHOG_KEY,
  posthogHost: env?.VITE_POSTHOG_HOST,
  ga4MeasurementId: env?.VITE_GA4_MEASUREMENT_ID,
});
