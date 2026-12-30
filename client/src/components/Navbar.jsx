import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { endSession } from '../features/auth/session';
import { useLogoutMutation } from '../features/auth/authApi';

import { Button } from './ui/button';
import { Avatar, AvatarFallback } from './ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from './ui/dropdown-menu';
import Logo from './common/Logo';
import { Menu, X } from 'lucide-react';

const TEACHER_LINKS = [
    { to: '/teacher/dashboard', label: 'Dashboard' },
    { to: '/teacher/create-class', label: 'Classes' },
    { to: '/teacher/submissions', label: 'Pending review' },
    { to: '/teacher/all-practicals', label: 'Approved' },
];

const STUDENT_LINKS = [
    { to: '/student/dashboard', label: 'Dashboard' },
    { to: '/student/my-classes', label: 'My subjects' },
    { to: '/student/check-status', label: 'Submission status' },
    { to: '/student/join-class', label: 'Join class' },
    { to: '/student/completion-reports', label: 'Completion reports' },
];

const linkClass = ({ isActive }) =>
        `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
        isActive ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
    }`;

const Navbar = () => {
    const { user, isAuthenticated } = useSelector((state) => state.auth);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [menuOpen, setMenuOpen] = useState(false);

    const [logoutApi] = useLogoutMutation();

    const handleLogout = async () => {
        try {
            await logoutApi().unwrap();
        } catch (err) {
            console.error('Logout failed', err);
        }
        dispatch(endSession());
        navigate('/login');
    };

    const getInitials = (name) => {
        if (!name) return '??';
        const parts = name.split(' ');
        if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
        return parts[0][0].toUpperCase();
    };

    const signedIn = isAuthenticated && user;
    const links = !signedIn ? [] : user.role === 'Teacher' ? TEACHER_LINKS : user.role === 'Student' ? STUDENT_LINKS : [];
    const homePath = signedIn ? `/${user.role.toLowerCase()}/dashboard` : '/';

    return (
        <header className="sticky top-0 z-50 border-b border-border/80 bg-white/95 shadow-[0_2px_12px_rgba(20,50,38,0.04)] backdrop-blur">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
                <div className="flex min-w-0 items-center gap-5 xl:gap-8">
                    <Link to={homePath} aria-label="PracticalHub AI home" className="shrink-0" onClick={() => setMenuOpen(false)}>
                        <Logo />
                    </Link>
                    {links.length > 0 && (
                        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
                            {links.map((l) => (
                                <NavLink key={l.to} to={l.to} className={linkClass}>
                                    {l.label}
                                </NavLink>
                            ))}
                        </nav>
                    )}
                </div>

                {signedIn ? (
                    <div className="flex items-center gap-2">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button
                                className="flex items-center gap-2 rounded-md p-1 pr-2 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                                aria-label="Account menu"
                            >
                                <Avatar className="h-8 w-8">
                                    <AvatarFallback className="bg-primary text-xs font-medium text-primary-foreground">
                                        {getInitials(user.name)}
                                    </AvatarFallback>
                                </Avatar>
                                <span className="hidden text-left leading-tight sm:block">
                                    <span className="block max-w-[10rem] truncate text-sm font-medium text-foreground">{user.name}</span>
                                    <span className="block text-xs text-muted-foreground">{user.role}</span>
                                </span>
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-56" align="end" forceMount>
                            <DropdownMenuLabel className="font-normal">
                                <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
                                <p className="truncate text-xs text-muted-foreground">{user.email || user.role}</p>
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => { setMenuOpen(false); navigate('/profile'); }}>Profile</DropdownMenuItem>
                            {(user.role === 'Teacher' || user.role === 'Student') && (
                                <DropdownMenuItem onClick={() => { setMenuOpen(false); navigate(`/${user.role.toLowerCase()}/dashboard`); }}>
                                    Dashboard
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
                                Log out
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="lg:hidden"
                        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                        aria-expanded={menuOpen}
                        aria-controls="mobile-primary-navigation"
                        onClick={() => setMenuOpen((open) => !open)}
                    >
                        {menuOpen ? <X /> : <Menu />}
                    </Button>
                    </div>
                ) : (
                    <div className="flex items-center gap-2">
                        <Button asChild variant="ghost" size="sm">
                            <Link to="/login">Log in</Link>
                        </Button>
                        <Button asChild size="sm">
                            <Link to="/signup">Sign up</Link>
                        </Button>
                    </div>
                )}
            </div>

            {links.length > 0 && (
                <nav id="mobile-primary-navigation" className={`${menuOpen ? 'block' : 'hidden'} border-t border-border bg-white px-4 py-3 lg:hidden`} aria-label="Main navigation">
                    <div className="mx-auto grid max-w-7xl gap-1 sm:grid-cols-2">
                    {links.map((l) => (
                        <NavLink key={l.to} to={l.to} className={linkClass} onClick={() => setMenuOpen(false)}>
                            {l.label}
                        </NavLink>
                    ))}
                    </div>
                </nav>
            )}
        </header>
    );
};

export default Navbar;
