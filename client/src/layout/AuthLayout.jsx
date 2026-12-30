import React from 'react';
import { Outlet } from 'react-router-dom';

const AuthLayout = () => {
    return (
        <div className='flex min-h-[calc(100vh-4rem)] items-start justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-50 via-background to-background px-4 py-10 sm:items-center sm:py-16'>
            <div className='w-full max-w-md rounded-2xl border border-border/80 bg-card p-6 shadow-[0_24px_80px_rgba(23,48,38,0.08)] sm:p-9'>
                <Outlet />
            </div>
        </div>
    );
};

export default AuthLayout;
