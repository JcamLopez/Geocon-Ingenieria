import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';

vi.mock('../src/services/healthService.js', () => ({
  getHealth: () => Promise.resolve({ status: 'ok', database: 'up' }),
}));

describe('API', () => {
  it('GET /api/health responde con el estado', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { status: 'ok', database: 'up' } });
  });

  it('permite credenciales solo desde el origen configurado', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'http://otro.example');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('responde 404 con el formato de error', async () => {
    const res = await request(app).get('/api/no-existe');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
