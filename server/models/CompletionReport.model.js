import mongoose from 'mongoose';

const completionReportSchema = new mongoose.Schema({
    reportId: { type: String, required: true, unique: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, required: true },
    subjectName: { type: String, required: true },
    subjectCode: { type: String, default: '' },
    studentName: { type: String, required: true },
    rollNumber: { type: String, default: '' },
    className: { type: String, required: true },
    collegeName: { type: String, default: '' },
    department: { type: String, default: '' },
    semester: { type: String, default: '' },
    academicYear: { type: String, default: '' },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    practicals: [{ number: Number, title: String, approvedAt: Date }],
    issuedAt: { type: Date, default: Date.now },
    revokedAt: { type: Date, default: null },
}, { timestamps: true });

completionReportSchema.index({ student: 1, class: 1, subjectId: 1 }, { unique: true });

export default mongoose.model('CompletionReport', completionReportSchema);
