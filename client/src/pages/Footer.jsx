import React from 'react';
import { Link } from 'react-router-dom';
import Logo from '../components/common/Logo';

const Footer = () => {
    const links = [
        { name: 'Home', href: '/' },
        { name: 'How it works', href: '/learn-more' },
        { name: 'Log in', href: '/login' },
        { name: 'Sign up', href: '/signup' },
    ];

    return (
        <footer className="border-t border-border bg-white">
            <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
                <div>
                    <Logo />
                    <p className="mt-2 text-sm text-muted-foreground">Practical submission portal for colleges.</p>
                </div>
                <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
                    {links.map((item) => (
                        <Link key={item.name} to={item.href} className="text-sm text-muted-foreground hover:text-foreground">
                            {item.name}
                        </Link>
                    ))}
                </nav>
            </div>
            <div className="border-t border-border">
                <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-muted-foreground sm:px-6 lg:px-8">
                    &copy; {new Date().getFullYear()} PracticalHub AI. All rights reserved.
                </p>
            </div>
        </footer>
    );
};

export default Footer;
