import React from 'react';
import { Link, useRouteError } from 'react-router-dom';
import { Button } from '../components/ui/button';
import Logo from '../components/common/Logo';

const ErrorPage = () => {
    const routeError = useRouteError();
    const status = routeError?.status ?? (routeError ? 500 : 404);
    const isNotFound = status === 404;

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
            <Link to="/" aria-label="PracticalHub AI home" className="mb-10">
                <Logo />
            </Link>
            <p className="text-sm font-medium text-muted-foreground">Error {status}</p>
            <h1 className="mt-2 text-3xl font-semibold text-foreground">
                {isNotFound ? 'Page not found' : 'This page could not be loaded'}
            </h1>
            <p className="mt-3 max-w-md text-sm text-muted-foreground">
                {isNotFound
                    ? 'The address may be mistyped, or the page may have moved. If you were in the middle of a submission, go back to the home page and sign in again.'
                    : 'An unexpected error stopped this page from loading. Go back and try again.'}
            </p>
            {import.meta.env.DEV && routeError?.message && (
                <pre className="mt-4 max-w-xl overflow-auto rounded-md bg-muted p-3 text-left text-xs text-foreground">
                    {routeError.message}
                </pre>
            )}
            <Button asChild className="mt-8">
                <Link to="/">Back to home</Link>
            </Button>
        </div>
    );
};

export default ErrorPage;
