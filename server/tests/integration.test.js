// End-to-end test of the whole workflow against a REAL MongoDB.
// Skipped unless MONGO_TEST_URI is set, e.g.
//     MONGO_TEST_URI=mongodb://127.0.0.1:27017/lablink_test npm test
// Cloudinary and Gemini are stubbed, so no accounts or internet are needed.
// WARNING: the test database is wiped at the start.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';

const URI = process.env.MONGO_TEST_URI;

test('full workflow (real MongoDB)', { skip: !URI && 'set MONGO_TEST_URI to run' }, async (t) => {
    process.env.JWT_SECRET = 'test-secret';
    process.env.GEMINI_API_KEY = 'test-key';
    process.env.GEMINI_MODEL = 'model-a';
    process.env.GEMINI_FALLBACK_MODELS = '';
    process.env.AI_RATE_LIMIT_PER_MIN = '50';

    await mongoose.connect(URI);
    await mongoose.connection.dropDatabase();

    const { default: app } = await import('../app.js');
    const { cloudinary } = await import('../config/cloudinary.js');
    const { default: Practical } = await import('../models/Practical.model.js');
    const { default: User } = await import('../models/User.model.js');
    const { default: Class } = await import('../models/Class.model.js');

    // ---- stub Cloudinary uploads
    let uploadCounter = 0;
    cloudinary.uploader.upload_stream = (opts, cb) => {
        const n = ++uploadCounter;
        return {
            end: () =>
                cb(null, {
                    secure_url: `https://res.cloudinary.com/demo/raw/upload/file-${n}${opts.public_id.slice(opts.public_id.lastIndexOf('.'))}`,
                    public_id: `${opts.folder}/${opts.public_id}`,
                }),
        };
    };
    const destroyed = [];
    cloudinary.uploader.destroy = async (id) => destroyed.push(id);

    const server = http.createServer(app);
    await new Promise((r) => server.listen(0, r));
    const base = `http://127.0.0.1:${server.address().port}`;

    // ---- stub Gemini + Cloudinary downloads, keep real fetch for our own server
    const realFetch = globalThis.fetch;
    let geminiReplies = [];
    const geminiPrompts = [];
    globalThis.fetch = async (url, init) => {
        const u = String(url);
        if (u.startsWith(base)) return realFetch(url, init);
        if (u.includes('res.cloudinary.com')) return new Response(Buffer.from('%PDF-1.4 stub'), { status: 200 });
        if (u.includes('generativelanguage.googleapis.com')) {
            geminiPrompts.push(JSON.parse(init.body));
            const next = geminiReplies.shift();
            return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(next) }] } }] }), { status: 200 });
        }
        throw new Error(`unexpected fetch ${u}`);
    };

    t.after(async () => {
        globalThis.fetch = realFetch;
        server.close();
        await mongoose.disconnect();
    });

    // ---- tiny cookie-aware API client
    const makeClient = () => {
        let cookie = '';
        const call = async (method, path, body) => {
            const isForm = body instanceof FormData;
            const res = await realFetch(base + path, {
                method,
                headers: { ...(isForm || body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(cookie ? { Cookie: cookie } : {}) },
                body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
            });
            const set = res.headers.getSetCookie?.() ?? [];
            const jwt = set.find((c) => c.startsWith('jwt='));
            if (jwt) cookie = jwt.split(';')[0];
            const text = await res.text();
            let json;
            try { json = JSON.parse(text); } catch { json = text; }
            return { status: res.status, body: json, raw: text };
        };
        return {
            get: (p) => call('GET', p),
            post: (p, b = {}) => call('POST', p, b),
            put: (p, b = {}) => call('PUT', p, b),
            patch: (p, b = {}) => call('PATCH', p, b),
            del: (p) => call('DELETE', p),
        };
    };

    const teacher = makeClient();
    const teacher2 = makeClient();
    const student = makeClient();
    const student2 = makeClient();

    const signup = async (c, name, email, role) => {
        const r = await c.post('/api/auth/signup', { name, email, password: 'secret1', role });
        assert.equal(r.status, 201, JSON.stringify(r.body));
        return r.body.user;
    };

    const pdfForm = (extra = {}) => {
        const f = new FormData();
        for (const [k, v] of Object.entries(extra)) f.append(k, v);
        f.append('practicalFile', new Blob(['%PDF-1.4 hi'], { type: 'application/pdf' }), 'lab report.pdf');
        return f;
    };

    // ============ signup: no college, no roll number ============
    const tUser = await signup(teacher, 'Mrs Rao', 'rao@x.edu', 'Teacher');
    await signup(teacher2, 'Mr Other', 'other@x.edu', 'Teacher');
    const sUser = await signup(student, 'Asha Patil', 'asha@x.edu', 'Student');
    await signup(student2, 'Ravi Kumar', 'ravi@x.edu', 'Student');
    assert.equal(sUser.rollNumber, undefined, 'roll number is not collected at signup');
    assert.ok(!sUser.collegeName, 'college is not collected at signup');

    // ============ teacher enters all college data when creating the class ============
    let r = await teacher.post('/api/teacher/classes', { className: 'SYCS', subjects: [{ name: 'DBMS' }] });
    assert.equal(r.status, 400);
    assert.match(r.body.message, /college name/i);

    r = await teacher.post('/api/teacher/classes', {
        className: 'SYCS', collegeName: 'ABC College of Science', department: 'Computer Science', semester: 'Sem 4', academicYear: '2026-27',
        subjects: [{ name: 'DBMS', subjectCode: 'dbms-sem4' }, { name: 'Operating Systems' }],
    });
    assert.equal(r.status, 201, JSON.stringify(r.body));
    const cls = r.body.class;
    assert.equal(cls.college.name, 'ABC College of Science');
    assert.equal(cls.subjects[0].subjectCode, 'DBMS-SEM4');
    assert.equal((await User.findById(tUser._id)).collegeName, 'ABC College of Science');

    r = await teacher.post('/api/teacher/classes', { className: 'X', collegeName: 'abc college of science', subjects: [{ name: 'A' }, { name: 'a' }] });
    assert.equal(r.status, 400, 'duplicate subject names rejected');
    r = await teacher.post('/api/teacher/classes', { className: 'TYCS', collegeName: 'abc college of science ', subjects: [{ name: 'Networks' }] });
    assert.equal(r.status, 201);
    assert.equal(await mongoose.model('College').countDocuments(), 1, 'college names match case-insensitively');

    const dbms = cls.subjects[0];

    // ============ students join; college comes from the class ============
    r = await student.post('/api/student/join-class', { classCode: cls.classCode.toLowerCase() });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal((await student.get('/api/auth/me')).body.user.collegeName, 'ABC College of Science');
    await student2.post('/api/student/join-class', { classCode: cls.classCode });

    r = await student.get('/api/student/my-subjects');
    assert.equal(r.body.data[0].collegeName, 'ABC College of Science');
    assert.equal(r.body.data[0].department, 'Computer Science');

    // ============ teacher defines practicals ============
    const mk = (over = {}) => teacher.post('/api/teacher/practical-tasks', { classId: cls._id, subjectId: dbms._id, number: 1, title: 'Create tables', aim: 'Create the employee table', instructions: 'Use MySQL', ...over });
    r = await mk({ title: '' });
    assert.equal(r.status, 400);
    r = await mk();
    assert.equal(r.status, 201, JSON.stringify(r.body));
    const task1 = r.body.practical;
    assert.equal((await mk()).status, 409, 'duplicate practical number');
    assert.equal((await mk({ number: 0 })).status, 400);
    assert.equal((await mk({ number: 2, title: 'Queries', aim: 'SELECT', deadline: '2020-01-01' })).status, 201);

    assert.equal((await teacher2.post('/api/teacher/practical-tasks', { classId: cls._id, subjectId: dbms._id, number: 5, title: 'x', aim: 'y' })).status, 403, 'another teacher cannot add practicals');
    assert.equal((await teacher2.get(`/api/teacher/practical-tasks/${task1._id}`)).status, 403);
    assert.equal((await student.get('/api/teacher/classes')).status, 403, 'students cannot use teacher routes');

    r = await teacher.put(`/api/teacher/practical-tasks/${task1._id}`, { instructions: 'Use MySQL 8', deadline: '' });
    assert.equal(r.body.practical.instructions, 'Use MySQL 8');

    // manual upload
    const f = new FormData();
    f.append('referenceFile', new Blob(['%PDF-1.4 manual'], { type: 'application/pdf' }), 'manual.pdf');
    r = await teacher.post(`/api/teacher/practical-tasks/${task1._id}/reference`, f);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.practical.referenceFile.originalName, 'manual.pdf');

    // ============ AI feature 1: checklist builder ============
    assert.equal((await teacher.get('/api/teacher/ai/status')).body.configured, true);
    geminiReplies.push({
        criteria: [
            { title: 'Create employee table', description: 'CREATE TABLE statement', required: true, evidenceTypes: ['code'], assessmentMode: 'ai_assisted' },
            { title: 'Show DESCRIBE output', description: 'Screenshot', required: true, evidenceTypes: ['image'], assessmentMode: 'ai_assisted' },
            { title: 'Conclusion', description: '', required: false, evidenceTypes: ['text'], assessmentMode: 'manual' },
        ],
    });
    r = await teacher.post(`/api/teacher/practical-tasks/${task1._id}/ai/checklist`, { useManual: true });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.criteria.length, 3);
    assert.equal(r.body.usedManual, true);
    assert.ok(geminiPrompts[0].contents[0].parts.some((p) => p.inline_data), 'manual PDF sent to Gemini');
    let t1 = (await teacher.get(`/api/teacher/practical-tasks/${task1._id}`)).body.practical;
    assert.equal(t1.criteriaConfirmed, false, 'a proposal is NOT saved until the teacher confirms');

    assert.equal((await teacher.put(`/api/teacher/practical-tasks/${task1._id}/criteria`, { criteria: [] })).status, 400);
    r = await teacher.put(`/api/teacher/practical-tasks/${task1._id}/criteria`, { criteria: r.body.criteria });
    assert.equal(r.status, 200);
    assert.equal(r.body.practical.criteriaConfirmed, true);
    assert.equal(r.body.practical.criteriaVersion, 1);
    assert.equal(r.body.practical.criteria.length, 3);

    // ============ student view of practicals ============
    r = await student.get(`/api/student/practical-tasks/${cls._id}/${dbms._id}`);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.practicals.map((p) => p.number), [1, 2]);
    assert.equal(r.body.practicals[0].criteria.length, 3);
    assert.equal(r.body.practicals[0].criteria[0].evidenceTypes, undefined);
    assert.equal(r.body.practicals[1].criteria.length, 0, 'unconfirmed checklist is hidden');
    assert.equal(r.body.practicals[1].isOverdue, true);
    assert.equal((await teacher2.get(`/api/student/practical-tasks/${cls._id}/${dbms._id}`)).status, 403);

    // ============ roll number is added later ============
    r = await student.post('/api/student/upload-practical/' + cls._id, { taskId: 'x' });
    // (JSON body, no file) -> missing file
    assert.equal(r.status, 400);

    r = await student.post(`/api/student/upload-practical/${cls._id}`, pdfForm({ taskId: task1._id }));
    assert.equal(r.status, 400);
    assert.equal(r.body.code, 'ROLL_NUMBER_REQUIRED');
    assert.match(r.body.message, /roll number/i);

    assert.equal((await student.patch('/api/auth/profile', { rollNumber: '###' })).status, 400);
    r = await student.patch('/api/auth/profile', { rollNumber: ' 23CS014 ' });
    assert.equal(r.status, 200);
    assert.equal(r.body.user.rollNumber, '23CS014');
    r = await student2.patch('/api/auth/profile', { rollNumber: '23cs014' });
    assert.equal(r.status, 409, 'two classmates cannot share a roll number');
    assert.equal((await student2.patch('/api/auth/profile', { rollNumber: '23CS015' })).status, 200);
    assert.equal((await teacher.patch('/api/auth/profile', { rollNumber: '1' })).status, 400, 'teachers have no roll number');

    // ============ submit ============
    r = await student.post(`/api/student/upload-practical/${cls._id}`, pdfForm());
    assert.equal(r.status, 400, 'a practical must be chosen');
    r = await student.post(`/api/student/upload-practical/${cls._id}`, pdfForm({ taskId: task1._id }));
    assert.equal(r.status, 201, JSON.stringify(r.body));
    const subId = r.body.submission.practicalId;
    r = await student.post(`/api/student/upload-practical/${cls._id}`, pdfForm({ taskId: task1._id }));
    assert.equal(r.status, 409, 'already pending');

    let sub = await Practical.findById(subId);
    assert.equal(sub.practicalNumber, '1');
    assert.equal(sub.practicalTitle, 'Create tables');
    assert.equal(String(sub.task), task1._id);
    assert.equal(sub.isLate, false);

    // ============ teacher review + AI feature 2 ============
    r = await teacher.get(`/api/teacher/submissions/${subId}`);
    assert.equal(r.status, 200);
    assert.equal(r.body.studentRollNumber, '23CS014');
    assert.equal(r.body.task.criteria.length, 3);
    assert.equal(r.body.aiSupported, true);
    assert.equal(r.body.aiAnalysis, null);
    assert.equal((await teacher2.get(`/api/teacher/submissions/${subId}`)).status, 403);
    assert.equal((await teacher2.post(`/api/teacher/submissions/${subId}/ai-analysis`)).status, 403);

    geminiReplies.push({
        results: [
            { criterionIndex: 0, finding: 'appears_satisfied', explanation: 'CREATE TABLE on page 1', evidence: [{ page: 1, description: 'SQL code' }], confidence: 'high' },
            { criterionIndex: 1, finding: 'not_found', explanation: 'No DESCRIBE screenshot', evidence: [], confidence: 'medium' },
        ],
        overallSummary: 'Output is missing.',
        requiresTeacherAttention: true,
    });
    r = await teacher.post(`/api/teacher/submissions/${subId}/ai-analysis`);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.deepEqual(r.body.aiAnalysis.results.map((x) => x.finding), ['appears_satisfied', 'not_found', 'manual_check']);

    sub = await Practical.findById(subId);
    assert.equal(sub.status, 'Pending', 'AI never changes the status');
    r = await teacher.get(`/api/teacher/submissions/${subId}`);
    assert.equal(r.body.aiAnalysis.overallSummary, 'Output is missing.');
    assert.equal(r.body.aiAnalysis.requiresTeacherAttention, true);

    // the student never sees AI data
    r = await student.get('/api/student/practicals');
    assert.ok(!r.raw.includes('aiAnalysis') && !r.raw.includes('Output is missing'));

    // ============ AI feature 3: feedback draft ============
    geminiReplies.push({ feedback: 'Hi Asha, your CREATE TABLE is clear. Please add a readable screenshot of the DESCRIBE output.' });
    r = await teacher.post(`/api/teacher/submissions/${subId}/feedback-draft`, { teacherNote: 'friendly please', decision: 'revision' });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.match(r.body.draft, /screenshot/);
    const lastPrompt = geminiPrompts.at(-1).contents[0].parts[0].text;
    assert.match(lastPrompt, /not found/);
    assert.match(lastPrompt, /friendly please/);
    assert.equal((await Practical.findById(subId)).rejectionReason, null, 'a draft is never saved or sent');

    // ============ reject -> student sees reason -> resubmit ============
    assert.equal((await teacher.put(`/api/teacher/submissions/${subId}`, { status: 'Rejected' })).status, 400, 'reason required');
    r = await teacher.put(`/api/teacher/submissions/${subId}`, { status: 'Rejected', rejectionReason: 'Add the DESCRIBE screenshot.' });
    assert.equal(r.status, 200);
    r = await student.get('/api/student/practicals');
    assert.equal(r.body.data[0].status, 'Rejected');
    assert.equal(r.body.data[0].rejectionReason, 'Add the DESCRIBE screenshot.');
    assert.equal(String(r.body.data[0].taskId), task1._id);

    r = await student.post(`/api/student/upload-practical/${cls._id}`, pdfForm({ taskId: task1._id }));
    assert.equal(r.status, 201, JSON.stringify(r.body));
    assert.equal(r.body.submission.practicalId, subId, 'resubmission reuses the same record');
    assert.equal(await Practical.countDocuments({ student: sUser._id }), 1);
    sub = await Practical.findById(subId).select('+aiAnalysis');
    assert.equal(sub.submissionCount, 2);
    assert.equal(sub.status, 'Pending');
    assert.equal(sub.aiAnalysis, null, 'old AI review is cleared for the new file');
    assert.equal(destroyed.length >= 1, true, 'old file deleted');

    // ============ approve with comment ============
    r = await teacher.put(`/api/teacher/submissions/${subId}`, { status: 'Approved', teacherComment: 'Well done.' });
    assert.equal(r.status, 200);
    r = await student.get(`/api/student/practical-tasks/${cls._id}/${dbms._id}`);
    const mine = r.body.practicals[0].mySubmission;
    assert.equal(mine.status, 'Approved');
    assert.equal(mine.teacherComment, 'Well done.');
    assert.equal((await student.post(`/api/student/upload-practical/${cls._id}`, pdfForm({ taskId: task1._id }))).status, 409, 'approved is final');
    assert.equal((await teacher.get('/api/teacher/approved-submissions')).body.data.length, 1);

    // ============ AI guard rails ============
    const task2Id = (await teacher.get(`/api/teacher/classes/${cls._id}/subjects/${dbms._id}/practicals`)).body.practicals[1]._id;
    r = await student2.post(`/api/student/upload-practical/${cls._id}`, pdfForm({ taskId: task2Id }));
    assert.equal(r.status, 201);
    assert.equal((await Practical.findOne({ student: (await User.findOne({ email: 'ravi@x.edu' }))._id })).isLate, true, 'late flag set after the deadline');
    const sub2 = r.body.submission.practicalId;
    r = await teacher.post(`/api/teacher/submissions/${sub2}/ai-analysis`);
    assert.equal(r.status, 400, 'AI needs a confirmed checklist');
    assert.match(r.body.message, /checklist/i);

    // legacy submission without a task can still be viewed, just not AI-reviewed
    const legacy = await Practical.create({
        student: (await User.findOne({ email: 'ravi@x.edu' }))._id, class: cls._id, subjectId: dbms._id, subjectName: 'DBMS',
        practicalNumber: '9', teacherAssigned: tUser._id, cloudinaryFile: { url: 'https://res.cloudinary.com/demo/raw/upload/old.pdf', publicId: 'old' },
    });
    r = await teacher.post(`/api/teacher/submissions/${legacy._id}/ai-analysis`);
    assert.equal(r.status, 400);
    assert.match(r.body.message, /older submission/);

    // ============ list / roster / delete ============
    r = await teacher.get(`/api/teacher/classes/${cls._id}/subjects/${dbms._id}/practicals`);
    assert.equal(r.body.practicals[0].counts.approved, 1);
    assert.equal(r.body.practicals[0].counts.notSubmitted, 1);
    assert.equal(r.body.practicals[1].counts.pending, 1);
    assert.equal(r.body.class.studentCount, 2);

    r = await teacher.get(`/api/teacher/classes/${cls._id}`);
    assert.equal(r.body.class.students.length, 2);
    assert.equal(r.body.class.students.find((s) => s.name === 'Asha Patil').rollNumber, '23CS014');
    assert.equal((await teacher2.get(`/api/teacher/classes/${cls._id}`)).status, 403);

    assert.equal((await teacher.del(`/api/teacher/practical-tasks/${task1._id}`)).status, 409, 'cannot delete a practical that has submissions');
    r = await teacher.post('/api/teacher/practical-tasks', { classId: cls._id, subjectId: dbms._id, number: 8, title: 'Temp', aim: 'x' });
    assert.equal((await teacher.del(`/api/teacher/practical-tasks/${r.body.practical._id}`)).status, 200);

    // roll number clash is also caught when joining a class
    const student3 = makeClient();
    await signup(student3, 'Third', 'third@x.edu', 'Student');
    await student3.patch('/api/auth/profile', { rollNumber: '23CS014' });
    r = await student3.post('/api/student/join-class', { classCode: cls.classCode });
    assert.equal(r.status, 409);
    assert.match(r.body.message, /roll number/i);
    await Class.findById(cls._id); // (sanity: still loadable)
});
