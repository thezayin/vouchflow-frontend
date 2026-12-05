import { ApiEndpointDoc } from '@vouchflow/core-domain';

export class FallbackDocsCatalog {
  getEndpoints(): readonly ApiEndpointDoc[] {
    return [
      {
        id: 'GET:/health',
        method: 'GET',
        path: '/health',
        summary: 'Service, database, and Redis health check',
        description:
          'Verifies that the HTTP API, PostgreSQL database, and Redis connection are reachable.',
        tag: 'System',
        authType: 'None',
        params: [],
      },
      {
        id: 'POST:/api/auth/signup',
        method: 'POST',
        path: '/api/auth/signup',
        summary: 'Register business owner and start trial',
        description:
          'Creates a single-owner account, business tenant, API/webhook secrets, and starter trial.',
        tag: 'Authentication',
        authType: 'None',
        params: [],
        requestBodyExample: JSON.stringify(
          {
            name: 'Alex Morgan',
            email: 'alex@example.com',
            password: 'StrongPassword123!',
            businessName: 'Northside Dental',
            reviewUrl: 'https://g.page/r/northside-dental/review',
            defaultChannel: 'SMS',
            cooldownDays: 30,
          },
          null,
          2
        ),
      },
      {
        id: 'POST:/api/auth/login',
        method: 'POST',
        path: '/api/auth/login',
        summary: 'Sign in with email and password',
        description: 'Returns a signed Bearer JWT token and owner profile.',
        tag: 'Authentication',
        authType: 'None',
        params: [],
        requestBodyExample: JSON.stringify(
          {
            email: 'alex@example.com',
            password: 'StrongPassword123!',
          },
          null,
          2
        ),
      },
      {
        id: 'POST:/api/reviews/dispatch',
        method: 'POST',
        path: '/api/reviews/dispatch',
        summary: 'Dispatch a single review request via API key',
        description:
          'Validates cooldown windows, suppression lists, and monthly quota before queuing delivery.',
        tag: 'Reviews & Webhooks',
        authType: 'x-api-key',
        params: [
          {
            name: 'idempotency-key',
            location: 'header',
            required: false,
            description:
              'Optional unique key to safely retry identical dispatch requests.',
            example: 'order-98412',
          },
        ],
        requestBodyExample: JSON.stringify(
          {
            businessId: 'YOUR_BUSINESS_ID',
            customerName: 'Samira Khan',
            phoneNumber: '+447700900123',
            channelOverride: 'SMS',
          },
          null,
          2
        ),
      },
      {
        id: 'POST:/api/webhooks/{businessId}',
        method: 'POST',
        path: '/api/webhooks/{businessId}',
        summary: 'Inbound POS / CRM webhook dispatch',
        description:
          'Triggers a review request when an external point-of-sale or booking event fires.',
        tag: 'Reviews & Webhooks',
        authType: 'x-webhook-secret',
        params: [
          {
            name: 'businessId',
            location: 'path',
            required: true,
            description: 'Target business identifier.',
            example: 'YOUR_BUSINESS_ID',
          },
        ],
        requestBodyExample: JSON.stringify(
          {
            customerName: 'Samira Khan',
            phoneNumber: '+447700900123',
            email: 'samira@example.com',
          },
          null,
          2
        ),
      },
      {
        id: 'GET:/api/businesses/{businessId}/analytics/funnel',
        method: 'GET',
        path: '/api/businesses/{businessId}/analytics/funnel',
        summary: 'Fetch funnel metrics and daily dispatch series',
        description:
          'Returns delivery conversion, average latency, channel breakdown, and daily counts.',
        tag: 'Analytics',
        authType: 'Bearer JWT',
        params: [
          {
            name: 'businessId',
            location: 'path',
            required: true,
            description: 'Business identifier.',
          },
          {
            name: 'windowDays',
            location: 'query',
            required: false,
            description: 'Lookback window in days (for example 7 or 30).',
            example: '30',
          },
        ],
      },
    ];
  }
}
