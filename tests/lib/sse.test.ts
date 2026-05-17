import { describe, it, expect, beforeEach } from 'vitest';
import { SSEBroker } from '../../src/lib/sse';

describe('SSEBroker', () => {
  let broker: SSEBroker;

  beforeEach(() => {
    broker = new SSEBroker();
  });

  it('broadcasts to connected clients', () => {
    const chunks: Uint8Array[] = [];
    const controller = {
      enqueue: (chunk: Uint8Array) => chunks.push(chunk),
    } as unknown as ReadableStreamDefaultController;

    broker.addClient('client-1', controller);
    broker.broadcast('pr-update', { id: 1 });

    expect(chunks).toHaveLength(1);
    const message = new TextDecoder().decode(chunks[0]);
    expect(message).toContain('event: pr-update');
    expect(message).toContain('"id":1');
  });

  it('does not send to removed clients', () => {
    const chunks: Uint8Array[] = [];
    const controller = {
      enqueue: (chunk: Uint8Array) => chunks.push(chunk),
    } as unknown as ReadableStreamDefaultController;

    broker.addClient('client-1', controller);
    broker.removeClient('client-1');
    broker.broadcast('pr-update', { id: 1 });

    expect(chunks).toHaveLength(0);
  });

  it('removes clients that throw on enqueue', () => {
    const controller = {
      enqueue: () => { throw new Error('closed'); },
    } as unknown as ReadableStreamDefaultController;

    broker.addClient('client-1', controller);
    broker.broadcast('test', {});

    expect(broker.clientCount).toBe(0);
  });

  it('tracks client count', () => {
    const controller = {
      enqueue: () => {},
    } as unknown as ReadableStreamDefaultController;

    expect(broker.clientCount).toBe(0);
    broker.addClient('a', controller);
    broker.addClient('b', controller);
    expect(broker.clientCount).toBe(2);
    broker.removeClient('a');
    expect(broker.clientCount).toBe(1);
  });
});
