import { useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Headset,
  Heart,
  Home,
  Info,
  LogOut,
  Menu,
  Package,
  Pill,
  Search,
  ShoppingBag,
  Store,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { BrandLogo, Button } from '@/components/ui';
import { PUBLIC_NAV_ITEMS } from '@/config/navigation';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/features/auth/AuthContext';
import { useCustomerNavCounts } from '@/features/storefront/useStorefrontSync';
import { cn } from '@/lib/cn';
import { getDashboardRouteForRole } from '@/types/auth';

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');
  const { isAuthenticated, user, logout } = useAuth();
  const isCustomer = isAuthenticated && user?.role === 'CUSTOMER';
  const { cartCount, wishlistCount } = useCustomerNavCounts(isCustomer);
  const navigate = useNavigate();

  const handleHeaderSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = headerSearch.trim();
    setMobileMenuOpen(false);
    navigate(q ? `${ROUTES.MEDICINES}?q=${encodeURIComponent(q)}` : ROUTES.MEDICINES);
  };

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate(ROUTES.HOME);
  };

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-surface-canvas text-ink-primary">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Primary Header */}
      <header className="sticky top-0 z-30 border-b border-border-subtle/80 bg-white/95 shadow-[var(--medexa-shadow-xs)] backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <Link to={ROUTES.HOME} aria-label="Medexa Home" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
            {PUBLIC_NAV_ITEMS.map((item) => {
              const Icon =
                item.to === ROUTES.HOME
                  ? Home
                  : item.to === ROUTES.MEDICINES
                    ? Pill
                    : item.to === ROUTES.PHARMACIES
                      ? Store
                      : item.to === ROUTES.CONTACT
                        ? Headset
                        : Info;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap',
                      isActive
                        ? 'bg-[#e6f5ef] text-[#046c4e] font-semibold'
                        : 'text-ink-secondary hover:bg-surface-soft hover:text-ink-primary'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <form onSubmit={handleHeaderSearch} className="hidden lg:flex flex-1 max-w-[220px] items-center">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" aria-hidden="true" />
              <input
                type="search"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder="Search medicines..."
                aria-label="Search medicines"
                className="h-9 w-full rounded-full border border-border-subtle bg-surface-soft ps-9 pe-3 text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand-600 focus:outline-none"
              />
            </div>
          </form>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            {isCustomer && (
              <>
                <Link
                  to={ROUTES.CUSTOMER_ORDERS}
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm font-medium text-ink-secondary hover:bg-surface-soft hover:text-ink-primary"
                >
                  <Package className="h-4 w-4 text-brand-700" aria-hidden="true" />
                  <span>My Orders</span>
                </Link>
                <Link
                  to={ROUTES.CUSTOMER_WISHLIST}
                  aria-label={`Wishlist${wishlistCount > 0 ? ` (${wishlistCount})` : ''}`}
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle text-ink-secondary hover:bg-surface-soft hover:text-ink-primary"
                >
                  <Heart className="h-4 w-4 text-brand-700" aria-hidden="true" />
                  {wishlistCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#b42318] px-1 text-[11px] font-bold leading-none text-white tabular-nums">
                      {wishlistCount}
                    </span>
                  )}
                </Link>
              </>
            )}
            <Link
              to={ROUTES.CUSTOMER_CART}
              aria-label={`Cart${cartCount > 0 ? ` (${cartCount})` : ''}`}
              className="relative inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-white px-3.5 py-1.5 text-sm font-medium text-ink-primary hover:bg-surface-soft"
            >
              <ShoppingBag className="h-4 w-4 text-brand-700" aria-hidden="true" />
              <span>Cart</span>
              {cartCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#046c4e] px-1.5 text-[11px] font-bold leading-none text-white tabular-nums">
                  {cartCount}
                </span>
              )}
            </Link>

            {isAuthenticated && user ? (
              <>
                <Link to={getDashboardRouteForRole(user.role)}>
                  <Button variant="secondary" size="sm" className="rounded-full" leftIcon={<User className="h-4 w-4" />}>
                    {user.fullName.split(' ')[0]}
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={handleLogout}
                  leftIcon={<LogOut className="h-4 w-4" />}
                >
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Link to={ROUTES.LOGIN}>
                  <Button variant="outline" size="sm" className="rounded-full">
                    Sign In
                  </Button>
                </Link>
                <Link to={ROUTES.REGISTER}>
                  <Button variant="primary" size="sm" className="rounded-full" leftIcon={<UserPlus className="h-4 w-4" />}>
                    Create Account
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <Link
              to={ROUTES.CUSTOMER_CART}
              aria-label={`Cart${cartCount > 0 ? ` (${cartCount})` : ''}`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-[var(--medexa-radius-md)] border border-border-subtle text-ink-primary hover:bg-surface-soft"
            >
              <ShoppingBag className="h-4.5 w-4.5 text-brand-700" aria-hidden="true" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#046c4e] px-1 text-[10px] font-bold leading-none text-white tabular-nums">
                  {cartCount}
                </span>
              )}
            </Link>
            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-controls="public-mobile-nav"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--medexa-radius-md)] border border-border-subtle text-ink-primary cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            id="public-mobile-nav"
            aria-label="Mobile Primary"
            className="border-t border-border-subtle bg-surface-canvas px-4 py-4 md:hidden"
          >
            <form onSubmit={handleHeaderSearch} className="mb-3">
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" aria-hidden="true" />
                <input
                  type="search"
                  value={headerSearch}
                  onChange={(e) => setHeaderSearch(e.target.value)}
                  placeholder="Search medicines..."
                  aria-label="Search medicines"
                  className="h-10 w-full rounded-full border border-border-subtle bg-surface-soft ps-9 pe-3 text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand-600 focus:outline-none"
                />
              </div>
            </form>
            <ul className="flex flex-col gap-1">
              {PUBLIC_NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'block rounded-[var(--medexa-radius-sm)] px-3 py-2.5 text-sm font-medium',
                        isActive ? 'bg-brand-100 text-brand-900' : 'text-ink-secondary hover:bg-surface-soft'
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-col gap-2 border-t border-border-subtle pt-4">
              {isCustomer && (
                <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                  <Link
                    to={ROUTES.CUSTOMER_WISHLIST}
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-[var(--medexa-radius-sm)] border border-border-subtle px-3 py-2 text-sm font-medium text-ink-primary"
                  >
                    <Heart className="h-4 w-4 text-brand-700" aria-hidden="true" />
                    <span>Wishlist</span>
                    {wishlistCount > 0 && (
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#b42318] px-1 text-[11px] font-bold text-white tabular-nums">
                        {wishlistCount}
                      </span>
                    )}
                  </Link>
                  <Link
                    to={ROUTES.CUSTOMER_CART}
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-[var(--medexa-radius-sm)] border border-border-subtle px-3 py-2 text-sm font-medium text-ink-primary"
                  >
                    <ShoppingBag className="h-4 w-4 text-brand-700" aria-hidden="true" />
                    <span>Cart</span>
                    {cartCount > 0 && (
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#046c4e] px-1 text-[11px] font-bold text-white tabular-nums">
                        {cartCount}
                      </span>
                    )}
                  </Link>
                </div>
              )}
              {isAuthenticated && user ? (
                <>
                  <Link
                    to={getDashboardRouteForRole(user.role)}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Button variant="secondary" fullWidth>
                      Open {user.role} Portal
                    </Button>
                  </Link>
                  <Button variant="outline" fullWidth onClick={handleLogout}>
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Link to={ROUTES.LOGIN} onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" fullWidth>
                      Sign In
                    </Button>
                  </Link>
                  <Link to={ROUTES.REGISTER} onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="primary" fullWidth>
                      Create Account
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>

      <footer className="border-t border-border-subtle bg-surface-soft">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4 sm:px-6">
          <div>
            <BrandLogo />
            <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
              Order genuine medicines and healthcare essentials from licensed local pharmacies.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-primary">Patients &amp; Care</h2>
            <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
              <li>
                <Link to={ROUTES.MEDICINES} className="hover:text-brand-700">
                  Browse Medicines
                </Link>
              </li>
              <li>
                <Link to={ROUTES.PHARMACIES} className="hover:text-brand-700">
                  Verified Pharmacies
                </Link>
              </li>
              <li>
                <Link to={ROUTES.CUSTOMER_PRESCRIPTIONS} className="hover:text-brand-700">
                  Upload Prescription
                </Link>
              </li>
              <li>
                <Link to={ROUTES.CUSTOMER_CART} className="hover:text-brand-700">
                  Shopping Cart &amp; Wishlist
                </Link>
              </li>
              <li>
                <Link to={ROUTES.CUSTOMER_ADDRESSES} className="hover:text-brand-700">
                  Delivery Addresses
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-primary">Company &amp; Support</h2>
            <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
              <li>
                <Link to={ROUTES.ABOUT} className="hover:text-brand-700">
                  About Medexa
                </Link>
              </li>
              <li>
                <Link to={ROUTES.CONTACT} className="hover:text-brand-700">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link to={ROUTES.HELP} className="hover:text-brand-700">
                  Help &amp; FAQ
                </Link>
              </li>
              <li>
                <Link to={ROUTES.PRIVACY} className="hover:text-brand-700">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to={ROUTES.TERMS} className="hover:text-brand-700">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-primary">Partners &amp; Compliance</h2>
            <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
              <li>
                <Link to={ROUTES.REGISTER_PHARMACY} className="hover:text-brand-700">
                  Register Pharmacy
                </Link>
              </li>
              <li>
                <Link to={ROUTES.REGISTER_RIDER} className="hover:text-brand-700">
                  Register as Rider
                </Link>
              </li>
              <li>
                <Link to={ROUTES.ADMIN_LOGIN} className="hover:text-brand-700">
                  Operations Admin Sign In
                </Link>
              </li>
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-ink-muted">
              Prescription medicines require a valid doctor&apos;s prescription.
            </p>
          </div>
        </div>
        <div className="border-t border-border-subtle bg-surface-canvas px-4 py-4 text-center text-xs text-ink-muted">
          © {new Date().getFullYear()} Medexa Healthcare Marketplace. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
