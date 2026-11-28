import { initTracing } from './core/observability/tracing.js';
import { startServer } from './server.js';

initTracing();
void startServer();
