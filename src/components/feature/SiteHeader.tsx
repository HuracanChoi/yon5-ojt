import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { getSession, clearSession } from '@/lib/quizStore';
import { clearAdminFlag, hasAdminFlag, setAdminFlag, verifyAdminCode } from '@/lib/adminApi';

export default function SiteHeader() {
  const navigate = useNavigate();
  const session = getSession();
  const sessionCode = session?.code ?? '';
  const [isAdmin, setIsAdmin] = useState(() => (sessionCode ? hasAdminFlag(sessionCode) : false));

  // 이미 로그인되어 있던 브라우저에서도 서버에 한 번 확인해
  // 관리자라면 다시 로그인하지 않아도 메뉴가 나타나게 한다.
  useEffect(() => {
    if (!sessionCode) return;
    if (hasAdminFlag(sessionCode)) {
      setIsAdmin(true);
      return;
    }
    let alive = true;
    verifyAdminCode(sessionCode)
      .then((result) => {
        if (!alive || !result.isAdmin) return;
        setAdminFlag(sessionCode);
        setIsAdmin(true);
      })
      .catch(() => {
        // 서버 확인에 실패하면 응시자로 표시한다.
      });
    return () => {
      alive = false;
    };
  }, [sessionCode]);

  const navItems = [
    { to: '/', label: '홈', end: true },
    { to: '/practical', label: '실전 테스트', end: false },
    { to: '/wrong-notes', label: '오답노트', end: false },
    ...(isAdmin ? [{ to: '/admin', label: '매니저', end: false }] : []),
  ];

  const handleLogout = () => {
    clearSession();
    clearAdminFlag();
    navigate('/login', { replace: true });
  };

  return (
    <header className="w-full bg-background-50 border-b border-background-200 sticky top-0 z-40">
      <div className="w-full max-w-[1520px] mx-auto px-4 md:px-6 lg:px-10 h-16 md:h-20 flex items-center gap-3 md:gap-8">
        <Link to="/" className="flex items-center gap-1.5 shrink-0">
          <span className="w-7 h-7 md:w-9 md:h-9 rounded-md bg-primary-500 flex items-center justify-center text-white">
            <i className="ri-rocket-2-fill text-[19px] md:text-[27px]"></i>
          </span>
          <span className="font-heading text-[13px] sm:text-[16px] md:text-[21px] font-black tracking-tight text-foreground-950 leading-[1.2] max-w-[190px] sm:max-w-none">
            YON5 OB 신규 관리자 <span className="text-primary-500">OJT TEST</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 text-[20px] font-label">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                [
                  'px-3.5 py-2 rounded-md transition-colors',
                  isActive
                    ? 'text-primary-600 bg-primary-50 font-bold'
                    : 'text-foreground-700 hover:text-foreground-950 hover:bg-background-100',
                ].join(' ')
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:gap-3">
          {session ? (
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex flex-col items-end leading-tight">
                <span className="text-[19.5px] font-bold text-foreground-950">
                  {session.nickname}
                  {isAdmin ? (
                    <span className="ml-1 px-1.5 py-0.5 rounded bg-primary-50 text-primary-600 text-[15px] font-label font-bold align-middle">
                      매니저
                    </span>
                  ) : (
                    <span className="ml-1 text-[16.5px] font-normal text-foreground-500">응시자</span>
                  )}
                </span>
                <span className="text-[16.5px] text-foreground-500">{session.code}</span>
              </div>
              <span className="w-9 h-9 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center font-bold text-sm border border-primary-100">
                {session.nickname.slice(0, 1)}
              </span>
            </div>
          ) : null}
          {isAdmin ? (
            <Link
              to="/admin"
              className="md:hidden w-9 h-9 rounded-md border border-primary-200 bg-primary-50 text-primary-600 flex items-center justify-center"
              aria-label="매니저"
            >
              <i className="ri-settings-3-line text-[20px]"></i>
            </Link>
          ) : null}
          <Link
            to="/practical"
            className="md:hidden w-9 h-9 rounded-md border border-primary-200 bg-primary-50 text-primary-600 flex items-center justify-center"
            aria-label="실전 테스트"
          >
            <i className="ri-timer-flash-line text-[20px]"></i>
          </Link>
          <Link
            to="/wrong-notes"
            className="md:hidden w-9 h-9 rounded-md border border-background-200 flex items-center justify-center text-foreground-700"
            aria-label="오답노트"
          >
            <i className="ri-file-edit-line text-[20px]"></i>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-9 h-9 md:w-10 md:h-10 rounded-md border border-background-200 flex items-center justify-center text-foreground-600 hover:text-primary-600 hover:border-primary-300 transition-colors cursor-pointer"
            aria-label="로그아웃"
          >
            <i className="ri-logout-box-r-line text-[20px] md:text-[27px]"></i>
          </button>
        </div>
      </div>
    </header>
  );
}