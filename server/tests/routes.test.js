// Smoke test of the HTTP wiring. No database is needed: these requests are
// answered before any database call (validation, auth guard, 404).
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.JWT_SECRET = 'test-secret';
const { default: app } = await import('../app.js');

const server = http.createServer(app);
await new Promise((r) => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => server.close());

const call = (path, options = {}) =>
    fetch(base + path, { headers: { 'Content-Type': 'application/json' }, ...options });

test('health check', async () => {
    const res = await call('/api/health');
    assert.equal(res.status, 200);
});

test('signup no longer asks for college or roll number', async () => {
    // Missing password -> 400 about required fields, NOT about college / roll number
    const res = await call('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ name: 'A', email: 'a@b.co', role: 'Student' }),
    });
    assert.equal(res.status, 400);
    assert.match((await res.json()).message, /required fields/);
});

test('signup validates e-mail, password length and role without college or roll number', async () => {
    const bad = (body) => call('/api/auth/signup', { method: 'POST', body: JSON.stringify(body) }).then((r) => r.json());
    assert.match((await bad({ name: 'A', email: 'nope', password: '123456', role: 'Student' })).message, /valid email/);
    assert.match((await bad({ name: 'A', email: 'a@b.co', password: '123', role: 'Student' })).message, /6 characters/);
    assert.match((await bad({ name: 'A', email: 'a@b.co', password: '123456', role: 'Admin' })).message, /Student or Teacher/);
});

test('every teacher / student route is protected', async () => {
    const paths = [
        ['GET', '/api/teacher/classes'],
        ['GET', '/api/teacher/classes/abc'],
        ['GET', '/api/teacher/classes/a/subjects/b/practicals'],
        ['POST', '/api/teacher/practical-tasks'],
        ['PUT', '/api/teacher/practical-tasks/abc/criteria'],
        ['POST', '/api/teacher/practical-tasks/abc/ai/checklist'],
        ['POST', '/api/teacher/submissions/abc/ai-analysis'],
        ['POST', '/api/teacher/submissions/abc/feedback-draft'],
        ['GET', '/api/teacher/ai/status'],
        ['GET', '/api/student/practical-tasks/a/b'],
        ['POST', '/api/student/upload-practical/abc'],
        ['PATCH', '/api/auth/profile'],
    ];
    for (const [method, path] of paths) {
        const res = await call(path, { method, body: method === 'GET' ? undefined : '{}' });
        assert.equal(res.status, 401, `${method} ${path} should need login`);
    }
});

test('unknown route is a JSON 404', async () => {
    const res = await call('/api/nope');
    assert.equal(res.status, 404);
});
