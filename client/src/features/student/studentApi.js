import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { API_URL } from '../../lib/config';

export const studentApi = createApi({
    reducerPath: 'studentApi',
    baseQuery: fetchBaseQuery({
        baseUrl: `${API_URL}/api/student`,
        credentials: 'include',
    }),
    tagTypes: ['Classes', 'Practicals'],
    endpoints: (builder) => ({
        joinClass: builder.mutation({
            query: (classCode) => ({
                url: '/join-class',
                method: 'POST',
                body: { classCode },
            }),
            invalidatesTags: ['Classes'],
        }),

        getMySubjects: builder.query({
            query: () => '/my-subjects',
            providesTags: ['Classes'],
        }),

        // The practicals the teacher created for one subject, with my status for each
        getSubjectPracticals: builder.query({
            query: ({ classId, subjectId }) => `/practical-tasks/${classId}/${subjectId}`,
            providesTags: ['Practicals'],
        }),

        uploadPractical: builder.mutation({
            query: ({ classId, formData }) => ({
                url: `/upload-practical/${classId}`,
                method: 'POST',
                body: formData,
            }),
            invalidatesTags: ['Practicals'],
        }),

        getPracticals: builder.query({
            query: () => '/practicals',
            providesTags: ['Practicals'],
        }),

        getCompletionReports: builder.query({
            query: () => '/completion-reports',
            providesTags: ['Classes'],
        }),

        getCompletionReport: builder.query({
            query: (reportId) => `/completion-reports/${encodeURIComponent(reportId)}`,
        }),
    }),
});

export const {
    useJoinClassMutation,
    useUploadPracticalMutation,
    useGetPracticalsQuery,
    useGetMySubjectsQuery,
    useGetSubjectPracticalsQuery,
    useGetCompletionReportsQuery,
    useGetCompletionReportQuery,
} = studentApi;
