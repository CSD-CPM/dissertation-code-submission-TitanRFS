import { Injectable } from '@nestjs/common';
import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { logger } from '../utils/logger';
import { TracingService } from '../utils/tracing';

export interface ServiceRequest {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  headers?: Record<string, string>;
  query?: Record<string, any>;
  body?: any;
  timeout?: number;
}

export interface ServiceResponse<T = any> {
  data: T;
  status: number;
  headers: Record<string, string>;
}

@Injectable()
export class HttpClientService {
  private readonly logger = logger.child({ service: 'HttpClientService' });
  private readonly client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      timeout: parseInt(process.env.SERVICE_TIMEOUT || '10000'),
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        // Add trace ID if not present
        if (!config.headers['x-request-id']) {
          config.headers['x-request-id'] = TracingService.generateTraceId();
        }

        this.logger.debug('Outgoing service request', {
          method: config.method?.toUpperCase(),
          url: config.url,
          traceId: config.headers['x-request-id'],
        });

        return config;
      },
      (error) => {
        this.logger.error('Request interceptor error', error);
        return Promise.reject(error);
      },
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => {
        this.logger.debug('Service response received', {
          status: response.status,
          url: response.config.url,
          traceId: response.config.headers['x-request-id'],
        });

        return response;
      },
      (error) => {
        const status = error.response?.status;
        const url = error.config?.url;
        const traceId = error.config?.headers['x-request-id'];

        this.logger.error('Service request failed', error, {
          status,
          url,
          traceId,
          message: error.message,
        });

        return Promise.reject(error);
      },
    );
  }

  /**
   * Make a request to a downstream service
   */
  async request<T = any>(request: ServiceRequest): Promise<ServiceResponse<T>> {
    const config: AxiosRequestConfig = {
      method: request.method,
      url: request.url,
      headers: request.headers,
      params: request.query,
      data: request.body,
      timeout: request.timeout,
    };

    try {
      const response: AxiosResponse<T> = await this.client.request(config);
      
      return {
        data: response.data,
        status: response.status,
        headers: response.headers as Record<string, string>,
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.response) {
          // Server responded with error status
          return {
            data: error.response.data,
            status: error.response.status,
            headers: error.response.headers as Record<string, string>,
          };
        } else if (error.request) {
          // Request was made but no response received
          throw new Error(`Service unavailable: ${request.url}`);
        }
      }
      
      throw error;
    }
  }

  /**
   * GET request
   */
  async get<T = any>(
    url: string,
    options?: {
      headers?: Record<string, string>;
      query?: Record<string, any>;
      timeout?: number;
    },
  ): Promise<ServiceResponse<T>> {
    return this.request<T>({
      method: 'GET',
      url,
      headers: options?.headers,
      query: options?.query,
      timeout: options?.timeout,
    });
  }

  /**
   * POST request
   */
  async post<T = any>(
    url: string,
    body?: any,
    options?: {
      headers?: Record<string, string>;
      query?: Record<string, any>;
      timeout?: number;
    },
  ): Promise<ServiceResponse<T>> {
    return this.request<T>({
      method: 'POST',
      url,
      body,
      headers: options?.headers,
      query: options?.query,
      timeout: options?.timeout,
    });
  }

  /**
   * PUT request
   */
  async put<T = any>(
    url: string,
    body?: any,
    options?: {
      headers?: Record<string, string>;
      query?: Record<string, any>;
      timeout?: number;
    },
  ): Promise<ServiceResponse<T>> {
    return this.request<T>({
      method: 'PUT',
      url,
      body,
      headers: options?.headers,
      query: options?.query,
      timeout: options?.timeout,
    });
  }

  /**
   * PATCH request
   */
  async patch<T = any>(
    url: string,
    body?: any,
    options?: {
      headers?: Record<string, string>;
      query?: Record<string, any>;
      timeout?: number;
    },
  ): Promise<ServiceResponse<T>> {
    return this.request<T>({
      method: 'PATCH',
      url,
      body,
      headers: options?.headers,
      query: options?.query,
      timeout: options?.timeout,
    });
  }

  /**
   * DELETE request
   */
  async delete<T = any>(
    url: string,
    options?: {
      headers?: Record<string, string>;
      query?: Record<string, any>;
      timeout?: number;
    },
  ): Promise<ServiceResponse<T>> {
    return this.request<T>({
      method: 'DELETE',
      url,
      headers: options?.headers,
      query: options?.query,
      timeout: options?.timeout,
    });
  }
}