// src/features/auth/authApi.js
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { API_URL } from '../../lib/config';

export const authApi = createApi({
    reducerPath: 'authApi',
    baseQuery: fetchBaseQuery({
        baseUrl: `${API_URL}/api/auth`,
        credentials: 'include',
    }),
    endpoints: (builder) => ({
        signup: builder.mutation({
            query: (userData) => ({ url: '/signup', method: 'POST', body: userData }),
        }),
        verifyEmail: builder.mutation({
            query: ({ email, code }) => ({ url: '/verify-email', method: 'POST', body: { email, code } }),
        }),
        resendVerification: builder.mutation({
            query: (email) => ({ url: '/resend-verification', method: 'POST', body: { email } }),
        }),
        login: builder.mutation({
            query: (credentials) => ({ url: '/login', method: 'POST', body: credentials }),
        }),
        logout: builder.mutation({
            query: () => ({ url: '/logout', method: 'POST' }),
        }),
        getMe: builder.query({
            query: () => ({ url: '/me', method: 'GET' }),
        }),
        updateProfile: builder.mutation({
            query: (data) => ({ url: '/profile', method: 'PATCH', body: data }),
        }),
    }),
});

export const {
    useSignupMutation,
    useVerifyEmailMutation,
    useResendVerificationMutation,
    useLoginMutation,
    useLogoutMutation,
    useGetMeQuery,
    useUpdateProfileMutation,
} = authApi;
