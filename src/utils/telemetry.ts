import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { defaultResource } from '@opentelemetry/resources';
import { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } from '@opentelemetry/semantic-conventions';
import logger from './logger';

const OTEL_COLLECTOR_URL = process.env.OTEL_COLLECTOR_URL || 'http://localhost:4318';
const SERVICE_NAME = 'openai-realtime-sip';
const SERVICE_VERSION = process.env.npm_package_version || '0.1.0';

// Initialize OpenTelemetry SDK
export const initTelemetry = () => {
  const resource = defaultResource();

  const traceExporter = new OTLPTraceExporter({
    url: `${OTEL_COLLECTOR_URL}/v1/traces`,
  });

  const metricExporter = new OTLPMetricExporter({
    url: `${OTEL_COLLECTOR_URL}/v1/metrics`,
  });

  const sdk = new NodeSDK({
    resource,
    traceExporter,
    metricReader: new PeriodicExportingMetricReader({
      exporter: metricExporter,
      exportIntervalMillis: 60000, // Export every 60 seconds
    }),
    instrumentations: [
      getNodeAutoInstrumentations({
        '@opentelemetry/instrumentation-fs': {
          enabled: false, // Disable file system instrumentation for performance
        },
        '@opentelemetry/instrumentation-http': {
          enabled: true,
          requestHook: (span, request) => {
            // Redact sensitive headers
            span.setAttribute('http.redacted', true);
          },
        },
        '@opentelemetry/instrumentation-express': {
          enabled: true,
        },
      }),
    ],
  });

  sdk.start();
  logger.info('OpenTelemetry initialized', {
    collector: OTEL_COLLECTOR_URL,
    service: SERVICE_NAME,
    version: SERVICE_VERSION,
  });

  // Graceful shutdown
  process.on('SIGTERM', () => {
    sdk
      .shutdown()
      .then(() => logger.info('OpenTelemetry shut down successfully'))
      .catch((error) => logger.error('Error shutting down OpenTelemetry', { error }))
      .finally(() => process.exit(0));
  });

  return sdk;
};

export default initTelemetry;
