export interface SpanPort {
  end(): void;
  setAttribute(key: string, value: string | number | boolean): void;
}

export interface TracerPort {
  startSpan(name: string, attributes?: Record<string, string | number | boolean>): SpanPort;
}
