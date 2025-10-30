import { v4 as uuidv4 } from 'uuid';

export interface TraceContext {
  traceId: string;
  spanId?: string;
  parentSpanId?: string;
}

export class TracingService {
  static generateTraceId(): string {
    return uuidv4();
  }

  static generateSpanId(): string {
    return uuidv4();
  }

  static createTraceContext(traceId?: string): TraceContext {
    return {
      traceId: traceId || this.generateTraceId(),
      spanId: this.generateSpanId(),
    };
  }

  static parseTraceparent(traceparent?: string): TraceContext | null {
    if (!traceparent) return null;

    // W3C Trace Context format: version-trace_id-parent_id-trace_flags
    const parts = traceparent.split('-');
    if (parts.length !== 4) return null;

    return {
      traceId: parts[1],
      parentSpanId: parts[2],
      spanId: this.generateSpanId(),
    };
  }

  static formatTraceparent(context: TraceContext): string {
    // W3C Trace Context format
    return `00-${context.traceId}-${context.spanId || '0000000000000000'}-01`;
  }

  static extractTraceId(headers: Record<string, string | string[]>): string {
    const requestId = headers['x-request-id'];
    const traceparent = headers['traceparent'];
    
    if (typeof requestId === 'string') {
      return requestId;
    }
    
    if (typeof traceparent === 'string') {
      const context = this.parseTraceparent(traceparent);
      if (context) {
        return context.traceId;
      }
    }
    
    return this.generateTraceId();
  }
}