import type { Express } from 'express';
import request from 'supertest';
import { buildApp } from '../../../src/app';

type EnvOverrides = Record<string, string | undefined>;

type OrderTerminalStatus = {
  orderId: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  retryCount: number;
  errorMessage?: string;
};

export const createApp = async (overrides: EnvOverrides = {}): Promise<Express> => {
  const previous: EnvOverrides = {};

  for (const [key, value] of Object.entries(overrides)) {
    previous[key] = process.env[key];
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  const app = buildApp();

  for (const [key, value] of Object.entries(previous)) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  return app;
};

export const waitForOrderTerminalStatus = async (
  app: Express,
  orderId: string,
  timeoutMs = 2000,
): Promise<OrderTerminalStatus> => {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const response = await request(app).get(`/orders/${orderId}/status`);
    if (response.status !== 200) {
      await sleep(20);
      continue;
    }

    const data = response.body.data as OrderTerminalStatus;
    if (data.status === 'COMPLETED' || data.status === 'FAILED') {
      return data;
    }

    await sleep(20);
  }

  throw new Error(`Timeout waiting for terminal status of order ${orderId}`);
};

export const sleep = async (ms: number): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, ms));
};
