export class SSEBroker {
  private clients = new Map<string, ReadableStreamDefaultController>();

  get clientCount(): number {
    return this.clients.size;
  }

  addClient(id: string, controller: ReadableStreamDefaultController): void {
    this.clients.set(id, controller);
  }

  removeClient(id: string): void {
    this.clients.delete(id);
  }

  broadcast(event: string, data: unknown): void {
    const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    const encoded = new TextEncoder().encode(message);

    for (const [id, controller] of this.clients) {
      try {
        controller.enqueue(encoded);
      } catch {
        this.clients.delete(id);
      }
    }
  }
}

export const sseBroker = new SSEBroker();
