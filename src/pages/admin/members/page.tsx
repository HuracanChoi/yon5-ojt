import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SiteHeader from '@/components/feature/SiteHeader';
import AdminGuard from '@/components/feature/AdminGuard';
import Toast from '@/components/base/Toast';
import MemberManager from '@/pages/admin/components/MemberManager';
import { getSession } from '@/lib/quizStore';

type Notice = { message: string; tone: 'ok' | 'error' };

export default function AdminMembersPage() {
  const session = getSession();
  const code = session?.code ?? '';
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return (
    <div className="min-h-screen bg-background-100 flex flex-col">
      <SiteHeader />

      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-10 py-4 md:py-7">
        <div className="flex items-center gap-2 text-[18px] text-foreground-500 flex-wrap">
          <Link to="/" className="hover:text-primary-600">
            홈
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <Link to="/admin" className="hover:text-primary-600">
            매니저
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <span className="text-foreground-700 font-label font-bold">관리자 현황</span>
        </div>

        <div className="mt-2 bg-background-50 border border-background-200 rounded-lg p-5 md:p-6">
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center shrink-0">
              <i className="ri-group-line text-[30px]"></i>
            </span>
            <div className="min-w-0">
              <h1 className="font-heading text-[27px] md:text-[31px] font-black text-foreground-950">
                관리자 현황
              </h1>
              <p className="mt-1 text-[18px] text-foreground-500">
                아이디를 누르면 점수 현황을 볼 수 있어요. 매니저 권한을 받은 계정만 매니저
                메뉴를 사용할 수 있습니다.
              </p>
            </div>
          </div>
        </div>

        <Toast notice={notice} />

        <div className="mt-3">
          <AdminGuard>
            <MemberManager
              code={code}
              onNotify={(message, tone) => setNotice({ message, tone })}
            />
          </AdminGuard>
        </div>
      </main>
    </div>
  );
}