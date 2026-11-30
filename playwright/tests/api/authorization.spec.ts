import { apiTest as test, expect } from '../../src/api/evidence-test';
import { environment } from '../../config/environment';

test('@api @security Viewer can read workspace records but cannot write', async ({ request }) => {
  const login = await request.post(`${environment.apiBaseUrl}/auth/login`, { data: {
    email: process.env.API_VIEWER_EMAIL ?? 'api-viewer@ptcl.test',
    password: process.env.API_VIEWER_PASSWORD ?? 'ApiViewer!Password2026',
  } });
  expect(login.status()).toBe(201);
  const { accessToken } = await login.json() as { accessToken: string };
  const headers = { Authorization: `Bearer ${accessToken}` };
  const read = await request.get(`${environment.apiBaseUrl}/api/project`, { headers });
  expect(read.status()).toBe(200);
  const write = await request.post(`${environment.apiBaseUrl}/api/project`, { headers, data: {
    workspaceId: process.env.API_TEST_WORKSPACE_ID,
    title: 'Viewer must not create this', status: 'Open', payload: {},
  } });
  expect(write.status()).toBe(403);
});

test('@api @regression concurrent writes retain each created API record', async ({ request }) => {
  const login = await request.post(`${environment.apiBaseUrl}/auth/login`, { data: {
    email: process.env.API_TEST_EMAIL ?? 'api-cases@ptcl.test',
    password: process.env.API_TEST_PASSWORD ?? 'ApiCases!Password2026',
  } });
  expect(login.status()).toBe(201);
  const { accessToken } = await login.json() as { accessToken: string };
  const headers = { Authorization: `Bearer ${accessToken}` };
  const workspaceId = process.env.API_TEST_WORKSPACE_ID!;
  const created = await Promise.all(Array.from({ length: 12 }, (_, index) => request.post(`${environment.apiBaseUrl}/api/comment`, {
    headers, data: { workspaceId, title: `Concurrent comment ${index}`, status: 'Open', payload: { index } },
  })));
  expect(created.map(response => response.status())).toEqual(Array(12).fill(201));
  const list = await request.get(`${environment.apiBaseUrl}/api/comment`, { headers });
  const records = await list.json() as { title: string }[];
  for (let index = 0; index < 12; index++) expect(records).toEqual(expect.arrayContaining([expect.objectContaining({ title: `Concurrent comment ${index}` })]));
});
