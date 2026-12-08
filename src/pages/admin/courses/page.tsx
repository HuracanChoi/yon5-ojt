import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SiteHeader from '@/components/feature/SiteHeader';
import AdminGuard from '@/components/feature/AdminGuard';
import Toast from '@/components/base/Toast';
import CourseManager from '@/pages/admin/components/CourseManager';
import { getSession } from '@/lib/quizStore';

type Notice = { message: string; tone: 'ok' | 'error' };

export default function AdminCoursesPage() {
  const session = getSession();
  const code = session?.code ?? '';
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return (
    <div className="min-h-screen bg-background-100 flex flex-col">
      <SiteHeader />

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 md:px-6 lg:px-10 py-4 md:py-7">
        <div className="flex items-center gap-2 text-[18px] text-foreground-500 flex-wrap">
          <Link to="/" className="hover:text-primary-600">
            홈
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <Link to="/admin" className="hover:text-primary-600">
            매니저
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <span className="text-foreground-700 font-label font-bold">과정 관리</span>
        </div>

        <section className="mt-2 bg-background-50 border border-background-200 rounded-lg p-4 md:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <span className="w-12 h-12 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center shrink-0">
              <i className="ri-layout-masonry-line text-[30px]"></i>
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="font-heading text-[27px] md:text-[30px] font-black text-foreground-950">
                과정 관리
              </h1>
              <p className="mt-0.5 text-[18px] leading-relaxed text-foreground-500">
                홈 화면에 보이는 과정 카드의 이름·설명·아이콘을 직접 수정합니다. 저장하면 바로
                반영됩니다.
              </p>
            </div>
            <Link
              to="/admin/questions"
              className="self-start sm:self-auto inline-flex items-center gap-1 h-9 px-3 rounded-md border border-background-200 text-[18px] font-label font-bold text-foreground-700 hover:border-primary-300 hover:text-primary-600 transition-colors whitespace-nowrap"
            >
              <i className="ri-file-list-3-line text-[24px]"></i>
              세부 업무 · 문제 관리
            </Link>
          </div>
        </section>

        <Toast notice={notice} />

        <div className="mt-3 bg-background-50 border border-background-200 rounded-lg p-4 md:p-5">
          <AdminGuard>
            <CourseManager
              code={code}
              onNotify={(message, tone) => setNotice({ message, tone })}
            />
          </AdminGuard>
        </div>
      </main>
    </div>
  );
}