const SENSITIVE_KEY_PATTERN = /(password|secret|token|apikey|authorization|otp|code|email|phone|cookie)/i;
const EMAIL_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const JWT_PATTERN = /eyJ[a-zA-Z0-9_-]+\.eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/g;
const API_KEY_PATTERN = /vf_(live|whsec|test)_[a-zA-Z0-9_-]+/g;
export function scrubSensitiveString(input) {
    return input
        .replace(JWT_PATTERN, "[REDACTED_JWT]")
        .replace(API_KEY_PATTERN, "[REDACTED_KEY]")
        .replace(EMAIL_PATTERN, "[REDACTED_EMAIL]");
}
export function scrubTelemetryPayload(value) {
    if (typeof value === "string") {
        return scrubSensitiveString(value);
    }
    if (Array.isArray(value)) {
        return value.map(scrubTelemetryPayload);
    }
    if (value && typeof value === "object") {
        const sanitized = {};
        for (const [key, val] of Object.entries(value)) {
            if (SENSITIVE_KEY_PATTERN.test(key)) {
                sanitized[key] = "[REDACTED]";
            }
            else {
                sanitized[key] = scrubTelemetryPayload(val);
            }
        }
        return sanitized;
    }
    return value;
}
export function createW3CTraceparent() {
    const bytes = new Uint8Array(24);
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
        crypto.getRandomValues(bytes);
    }
    else {
        for (let i = 0; i < bytes.length; i++)
            bytes[i] = Math.floor(Math.random() * 256);
    }
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `00-${hex.slice(0, 32)}-${hex.slice(32, 48)}-01`;
}
function parseFrontendSentryDsn(dsn) {
    if (!dsn)
        return null;
    try {
        const u = new URL(dsn);
        const projectId = u.pathname.replace(/^\//, "");
        const publicKey = u.username;
        if (!projectId || !publicKey)
            return null;
        return {
            storeUrl: `${u.protocol}//${u.host}/api/${projectId}/store/`,
            publicKey,
        };
    }
    catch {
        return null;
    }
}
export class TelemetryReporter {
    ingestUrl;
    sentry;
    posthogKey;
    posthogHost;
    ga4MeasurementId;
    analyticsConsentGranted = false;
    ga4Initialized = false;
    recentEvents = [];
    constructor(config) {
        const normalized = typeof config === "string" ? { ingestUrl: config } : (config ?? {});
        this.ingestUrl = normalized.ingestUrl?.trim() || undefined;
        this.sentry = parseFrontendSentryDsn(normalized.sentryDsn?.trim());
        this.posthogKey = normalized.posthogKey?.trim() || undefined;
        this.posthogHost = (normalized.posthogHost?.trim() || "https://eu.i.posthog.com").replace(/\/$/, "");
        this.ga4MeasurementId = normalized.ga4MeasurementId?.trim() || undefined;
    }
    setAnalyticsConsent(granted) {
        this.analyticsConsentGranted = granted;
        if (granted && this.ga4MeasurementId && !this.ga4Initialized && typeof document !== "undefined") {
            this.ga4Initialized = true;
            const script = document.createElement("script");
            script.async = true;
            script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(this.ga4MeasurementId)}`;
            document.head.appendChild(script);
            const win = window;
            win.dataLayer = win.dataLayer || [];
            win.gtag = (...args) => {
                win.dataLayer?.push(args);
            };
            win.gtag("js", new Date());
            win.gtag("config", this.ga4MeasurementId, { anonymize_ip: true });
        }
    }
    trackEvent(eventName, properties, distinctId = "anonymous") {
        const cleanProps = scrubTelemetryPayload(properties ?? {});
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
            }).catch(() => { });
        }
        if (this.analyticsConsentGranted && this.ga4Initialized && typeof window !== "undefined") {
            const win = window;
            win.gtag?.("event", eventName, cleanProps);
        }
    }
    captureException(err, context) {
        const rawMessage = err instanceof Error
            ? err.message
            : typeof err === "string"
                ? err
                : "Unknown client error";
        const rawStack = err instanceof Error ? err.stack : undefined;
        const event = {
            level: "error",
            event: "frontend.exception",
            message: scrubSensitiveString(rawMessage),
            ...(rawStack ? { stack: scrubSensitiveString(rawStack) } : {}),
            ...(context
                ? { context: scrubTelemetryPayload(context) }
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
            }).catch(() => { });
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
            }).catch(() => { });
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
    getRecentEvents() {
        return this.recentEvents;
    }
}
const env = import.meta.env;
export const telemetryReporter = new TelemetryReporter({
    ingestUrl: env?.VITE_TELEMETRY_URL,
    sentryDsn: env?.VITE_SENTRY_DSN,
    posthogKey: env?.VITE_POSTHOG_KEY,
    posthogHost: env?.VITE_POSTHOG_HOST,
    ga4MeasurementId: env?.VITE_GA4_MEASUREMENT_ID,
});
