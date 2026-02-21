import { NavLink, Link } from 'react-router-dom';
import {
    ChefHat, Search, Heart, CalendarDays, ShoppingCart,
    Users, Settings, Sparkles, Menu, X, LogOut
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const navItems = [
    { section: 'Main' },
    { path: '/', icon: Sparkles, label: 'Generate Recipes' },
    { path: '/discover', icon: Search, label: 'Discover' },
    { section: 'My Kitchen' },
    { path: '/favorites', icon: Heart, label: 'Favorites' },
    { path: '/meal-plan', icon: CalendarDays, label: 'Meal Plan' },
    { path: '/shopping-list', icon: ShoppingCart, label: 'Shopping List' },
    { section: 'Social' },
    { path: '/community', icon: Users, label: 'Community' },
    { section: 'Preferences' },
    { path: '/settings', icon: Settings, label: 'Settings' },
];

export default function Sidebar() {
    const [mobileOpen, setMobileOpen] = useState(false);
    const { user, logout } = useAuth();

    const getUserInitials = () => {
        if (!user) return '?';
        if (user.displayName) {
            return user.displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
        }
        return user.email ? user.email[0].toUpperCase() : 'U';
    };

    return (
        <>
            <button
                className="mobile-menu-btn"
                onClick={() => setMobileOpen(!mobileOpen)}
                id="mobile-menu-toggle"
            >
                {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>

            <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
                <Link to="/" className="sidebar-logo" onClick={() => setMobileOpen(false)}>
                    <div className="logo-icon">
                        <ChefHat size={24} />
                    </div>
                    <div>
                        <h1>FlavorAI</h1>
                        <span>Recipe Generator</span>
                    </div>
                </Link>

                <nav className="sidebar-nav">
                    {navItems.map((item, idx) => {
                        if (item.section) {
                            return (
                                <div className="nav-section-title" key={`section-${idx}`}>
                                    {item.section}
                                </div>
                            );
                        }

                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                                onClick={() => setMobileOpen(false)}
                                end={item.path === '/'}
                                id={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                            >
                                <Icon size={20} />
                                {item.label}
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="sidebar-footer">
                    <div className="sidebar-user">
                        <div className="sidebar-user-avatar">
                            {user?.photoURL ? (
                                <img
                                    src={user.photoURL}
                                    alt="Avatar"
                                    style={{
                                        width: '100%',
                                        height: '100%',
                                        borderRadius: '50%',
                                        objectFit: 'cover'
                                    }}
                                />
                            ) : getUserInitials()}
                        </div>
                        <div className="sidebar-user-info">
                            <div className="name">{user?.displayName || user?.email?.split('@')[0] || 'User'}</div>
                            <div className="plan">Standard Chef</div>
                        </div>
                        <button
                            className="btn btn-ghost btn-icon"
                            onClick={logout}
                            title="Logout"
                            style={{ marginLeft: 'auto' }}
                        >
                            <LogOut size={18} />
                        </button>
                    </div>
                </div>
            </aside>
        </>
    );
}
