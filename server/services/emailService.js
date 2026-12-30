import nodemailer from 'nodemailer';

const config = () => {
    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;
    if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !MAIL_FROM) {
        const error = new Error('Email is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and MAIL_FROM in server/.env.');
        error.statusCode = 503;
        throw error;
    }
    return { host: SMTP_HOST, port: Number(SMTP_PORT), secure: Number(SMTP_PORT) === 465, auth: { user: SMTP_USER, pass: SMTP_PASS }, from: MAIL_FROM };
};

export const emailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.MAIL_FROM);

const send = async ({ to, subject, text, html }) => {
    const settings = config();
    const transporter = nodemailer.createTransport({ host: settings.host, port: settings.port, secure: settings.secure, auth: settings.auth });
    try {
        await transporter.sendMail({ from: settings.from, to, subject, text, html });
    } catch (cause) {
        const error = new Error('Could not send email.');
        error.statusCode = 502;
        if (['ENOTFOUND', 'EAI_AGAIN'].includes(cause?.code)) {
            error.message = 'The backend could not resolve the SMTP host. Check that SMTP_HOST is smtp.gmail.com and that the backend machine has working DNS and internet access.';
        } else if (['ETIMEDOUT', 'ECONNREFUSED', 'ECONNECTION'].includes(cause?.code)) {
            error.message = 'The backend could not connect to Gmail SMTP. Check internet access and that outbound SMTP port 587 is allowed.';
        } else if (cause?.code === 'EAUTH' || cause?.responseCode === 535) {
            error.message = 'Gmail rejected the SMTP login. Check SMTP_USER and use the App Password from that same Google account in SMTP_PASS.';
        }
        throw error;
    }
};

export const sendVerificationCode = ({ to, name, code }) => send({
    to,
    subject: 'Verify your PracticalHub AI email',
    text: `Hello ${name},\n\nYour PracticalHub AI verification code is ${code}. It expires in 10 minutes. If you did not create this account, ignore this message.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#1c2b27"><h2>Verify your email</h2><p>Hello ${name.replace(/[<>&"']/g, '')},</p><p>Enter this code in PracticalHub AI to finish creating your account:</p><p style="font-size:30px;font-weight:700;letter-spacing:8px;color:#17684f">${code}</p><p>This code expires in 10 minutes. If you did not create this account, ignore this message.</p></div>`,
});

export const sendReviewNotification = ({ to, name, subjectName, practicalTitle, status, comment }) => send({
    to,
    subject: `PracticalHub AI: ${practicalTitle} ${status === 'Approved' ? 'approved' : 'needs a correction'}`,
    text: `Hello ${name},\n\nYour submission for ${subjectName} — ${practicalTitle} was marked ${status}.${comment ? `\n\nTeacher feedback: ${comment}` : ''}\n\nSign in to PracticalHub AI to view the submission and its feedback.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#1c2b27"><h2>Submission update</h2><p>Hello ${name.replace(/[<>&"']/g, '')},</p><p>Your submission for <strong>${subjectName.replace(/[<>&"']/g, '')} — ${practicalTitle.replace(/[<>&"']/g, '')}</strong> was marked <strong>${status}</strong>.</p>${comment ? `<p><strong>Teacher feedback:</strong> ${comment.replace(/[<>&"']/g, '')}</p>` : ''}<p>Sign in to PracticalHub AI to see the full review.</p></div>`,
});
