import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Spinner } from '@/components/ui';
import { env } from '@/config/env';
import { ROUTES } from '@/config/routes';
import { authApi } from '@/features/auth/authApi';
import { useAuth } from '@/features/auth/AuthContext';
import { normalizeApiError } from '@/lib/errorHandler';
import { getDashboardRouteForRole, type UserRole } from '@/types/auth';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              text?: 'signin_with' | 'signup_with' | 'continue_with';
              shape?: 'rectangular' | 'pill';
              width?: number;
            }
          ) => void;
        };
      };
    };
  }
}

interface GoogleSignInButtonProps {
  role?: Exclude<UserRole, 'ADMIN'>;
  text?: 'signin_with' | 'signup_with' | 'continue_with';
  onError?: (message: string) => void;
}

const GSI_SCRIPT_ID = 'google-identity-services-script';

function GoogleLogoIcon() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function GoogleSignInButton({
  role = 'CUSTOMER',
  text = 'continue_with',
  onError,
}: GoogleSignInButtonProps) {
  const buttonContainerRef = useRef<HTMLDivElement>(null);
  const [sdkReady, setSdkReady] = useState(Boolean(window.google?.accounts?.id));
  const [submitting, setSubmitting] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const { setSession } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!env.googleClientId) return;
    if (window.google?.accounts?.id) {
      setSdkReady(true);
      return;
    }

    let script = document.getElementById(GSI_SCRIPT_ID) as HTMLScriptElement | null;
    const handleLoad = () => setSdkReady(true);
    const handleError = () => setLoadFailed(true);

    if (!script) {
      script = document.createElement('script');
      script.id = GSI_SCRIPT_ID;
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.addEventListener('load', handleLoad);
      script.addEventListener('error', handleError);
      document.head.appendChild(script);
    } else {
      script.addEventListener('load', handleLoad);
      script.addEventListener('error', handleError);
    }

    return () => {
      script?.removeEventListener('load', handleLoad);
      script?.removeEventListener('error', handleError);
    };
  }, []);

  useEffect(() => {
    const container = buttonContainerRef.current;
    if (!env.googleClientId || !sdkReady || !container || !window.google?.accounts?.id) {
      return;
    }

    container.innerHTML = '';
    window.google.accounts.id.initialize({
      client_id: env.googleClientId,
      callback: async (response) => {
        if (!response.credential) {
          onError?.('Google authentication did not return an identity token.');
          return;
        }
        setSubmitting(true);
        try {
          const session = await authApi.googleLogin({
            idToken: response.credential,
            role,
          });
          setSession(session);
          navigate(getDashboardRouteForRole(session.user.role), { replace: true });
        } catch (err) {
          const normalized = normalizeApiError(err);
          if (normalized.code === 'ACCOUNT_PENDING_APPROVAL') {
            navigate(ROUTES.PENDING_APPROVAL, {
              state: { role },
            });
            return;
          }
          onError?.(normalized.message);
        } finally {
          setSubmitting(false);
        }
      },
    });

    window.google.accounts.id.renderButton(container, {
      theme: 'outline',
      size: 'large',
      text,
      shape: 'rectangular',
      width: Math.min(360, container.clientWidth || 320),
    });
  }, [sdkReady, role, text, navigate, setSession, onError]);

  const handleFallbackClick = () => {
    if (!env.googleClientId) {
      onError?.(
        'Google OAuth Client ID is not configured yet. Add VITE_GOOGLE_CLIENT_ID to Medexa-Frontend/.env and GOOGLE_CLIENT_ID to Medexa-Backend/.env, then restart the servers.'
      );
      return;
    }
    if (loadFailed) {
      onError?.('Unable to load Google Identity Services. Please check network access or use email and password.');
    }
  };

  const showGsiButton = Boolean(env.googleClientId) && sdkReady && !loadFailed;

  return (
    <div className="flex flex-col items-center gap-2">
      {submitting && (
        <div className="flex items-center gap-2 text-xs text-ink-secondary">
          <Spinner size="sm" label="Verifying Google sign-in" />
          <span>Verifying your Google identity...</span>
        </div>
      )}

      {showGsiButton ? (
        <div
          ref={buttonContainerRef}
          className="flex min-h-[44px] w-full items-center justify-center overflow-hidden"
        />
      ) : (
        <button
          type="button"
          onClick={handleFallbackClick}
          disabled={submitting}
          className="flex min-h-11 w-full items-center justify-center gap-3 rounded-[var(--medexa-radius-md)] border border-border-strong bg-surface-canvas px-4 py-2.5 text-sm font-semibold text-ink-primary shadow-[var(--medexa-shadow-xs)] transition-colors hover:bg-surface-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 disabled:opacity-60"
        >
          <GoogleLogoIcon />
          <span>Continue with Google</span>
        </button>
      )}
    </div>
  );
}
