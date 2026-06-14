import type { SpanPort, TracerPort } from '../domain/ports/tracer.port';

class NoopSpan implements SpanPort {
  private readonly attrs: Record<string, string | number | boolean>;

  constructor(attrs: Record<string, string | number | boolean>) {
    this.attrs = attrs;
  }

  setAttribute(key: string, value: string | number | boolean): void {
    this.attrs[key] = value;
  }

  end(): void {
    void this.attrs;
  }
}

export class StubTracer implements TracerPort {
  startSpan(_name: string, attributes: Record<string, string | number | boolean> = {}): SpanPort {
    return new NoopSpan(attributes);
  }
}
