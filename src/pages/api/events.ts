import type { APIRoute } from 'astro';
import { sseBroker } from '../../lib/sse';

export const GET: APIRoute = async () => {
  const clientId = crypto.randomUUID();

  const stream = new ReadableStream({
    start(controller) {
      sseBroker.addClient(clientId, controller);
      const keepalive = setInterval(() => {
        try {
          controller.enqueue(new TextEncoder().encode(': keepalive\n\n'));
        } catch {
          clearInterval(keepalive);
        }
      }, 30000);
    },
    cancel() {
      sseBroker.removeClient(clientId);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
};
