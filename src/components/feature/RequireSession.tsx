import { useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getSession, type Session } from '@/lib/quizStore';

type RequireSessionProps = {
  children: ReactNode;
};

export default function RequireSession({ children }: RequireSessionProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSession] = useState<Session | null>(() => getSession());

  useEffect(() => {
    const current = getSession();
    setSession(current);
    if (!current) {
      const target = `${location.pathname}${location.search}`;
      navigate(`/login?redirect=${encodeURIComponent(target)}`, { replace: true });
    }
  }, [location.pathname, location.search, navigate]);

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background-50">
        <div className="flex flex-col items-center gap-3 text-foreground-500">
          <i className="ri-loader-4-line text-[36px] animate-spin"></i>
          <p className="text-[21px]">이동 중입니다...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}