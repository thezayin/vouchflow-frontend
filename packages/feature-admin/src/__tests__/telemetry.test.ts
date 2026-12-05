import { describe, expect, it } from "vitest";
import { TelemetryReporter } from "@vouchflow/core-data";

describe("TelemetryReporter PII & secret scrubber", () => {
  it("redacts emails, JWTs, API keys, and sensitive context keys before recording crash reports", () => {
    const reporter = new TelemetryReporter();
    const fakeJwt =
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiIxMjMifQ.signature123";
    const err = new Error(
      `Request failed for alex@northside.test with key vf_live_secret_987 and token ${fakeJwt}`
    );

    const captured = reporter.captureException(err, {
      email: "alex@northside.test",
      password: "SuperSecretPassword1!",
      route: "/dashboard",
    });

    expect(captured.message).not.toContain("alex@northside.test");
    expect(captured.message).not.toContain("vf_live_secret_987");
    expect(captured.message).not.toContain(fakeJwt);
    expect(captured.message).toContain("[REDACTED_EMAIL]");
    expect(captured.message).toContain("[REDACTED_KEY]");
    expect(captured.message).toContain("[REDACTED_JWT]");
    expect(captured.context?.email).toBe("[REDACTED]");
    expect(captured.context?.password).toBe("[REDACTED]");
    expect(captured.context?.route).toBe("/dashboard");
  });
});
