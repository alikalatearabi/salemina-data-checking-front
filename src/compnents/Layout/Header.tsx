import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { BarChartOutlined, MenuOutlined, CloseOutlined, ShopOutlined, LogoutOutlined } from '@ant-design/icons';
import styles from './AppHeader.module.scss';

interface AppHeaderProps {
    onLogout?: () => void;
}

const AppHeader: React.FC<AppHeaderProps> = ({ onLogout }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    useEffect(() => {
        setIsMobileMenuOpen(false);
    }, [location.pathname]);

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        onLogout?.();
        navigate('/login', { replace: true });
    };

    const toggleMobileMenu = () => {
        setIsMobileMenuOpen(!isMobileMenuOpen);
    };

    const isActive = (path: string) => location.pathname === path;

    return (
        <header className={styles.header}>
            <div className={styles.headerContent}>
                <p className={styles.title}>اپلیکیشن چک داده سالمینا</p>

                <button
                    className={styles.mobileMenuButton}
                    onClick={toggleMobileMenu}
                    aria-label={isMobileMenuOpen ? "بستن منو" : "باز کردن منو"}
                >
                    {isMobileMenuOpen ? <CloseOutlined /> : <MenuOutlined />}
                </button>

                <div className={`${styles.navLinks} ${isMobileMenuOpen ? styles.mobileMenuOpen : ''}`}>
                    <Link
                        to="/dashboard"
                        className={`${styles.navLink} ${isActive('/dashboard') ? styles.activeLink : ''}`}
                    >
                        <ShopOutlined /> محصولات
                    </Link>
                    <Link
                        to="/user-stats"
                        className={`${styles.navLink} ${isActive('/user-stats') ? styles.activeLink : ''}`}
                    >
                        <BarChartOutlined /> آمار کاربران
                    </Link>
                    <button
                        className={styles.logoutButton}
                        onClick={handleLogout}
                        aria-label="خروج"
                    >
                        <LogoutOutlined /> خروج
                    </button>
                </div>
            </div>

            {isMobileMenuOpen && (
                <div
                    className={styles.menuBackdrop}
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}
        </header>
    );
};

export default AppHeader;