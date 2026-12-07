export declare function scrubSensitiveString(input: string): string;
export declare function scrubTelemetryPayload(value: unknown): unknown;
export declare function createW3CTraceparent(): string;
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
export declare class TelemetryReporter {
    private readonly ingestUrl;
    private readonly sentry;
    private readonly posthogKey;
    private readonly posthogHost;
    private readonly ga4MeasurementId;
    private analyticsConsentGranted;
    private ga4Initialized;
    private readonly recentEvents;
    constructor(config?: string | TelemetryConfig);
    setAnalyticsConsent(granted: boolean): void;
    trackEvent(eventName: string, properties?: Record<string, unknown>, distinctId?: string): void;
    captureException(err: unknown, context?: Record<string, unknown>): TelemetryEvent;
    getIntegrationStatus(): {
        piiRedactionEnabled: boolean;
        sentryConfigured: boolean;
        posthogConfigured: boolean;
        ga4Configured: boolean;
        ga4ConsentGranted: boolean;
        w3cTracePropagation: boolean;
    };
    getRecentEvents(): readonly TelemetryEvent[];
}
export declare const telemetryReporter: TelemetryReporter;
