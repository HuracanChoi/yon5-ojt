import { Link } from 'react-router-dom';
import SiteHeader from '@/components/feature/SiteHeader';
import AdminGuard from '@/components/feature/AdminGuard';
import BackupPanel from '@/pages/admin/components/BackupPanel';
import { getSession } from '@/lib/quizStore';

const menus = [
  {
    to: '/admin/courses',
    icon: 'ri-layout-masonry-line',
    title: '과정 관리',
    desc: '홈에 보이는 과정 카드의 이름·설명·아이콘과 기본·심화 운영 여부를 수정합니다.',
  },
  {
    to: '/admin/questions',
    icon: 'ri-file-list-3-line',
    title: '문제 관리',
    desc: '과정·세부 업무와 문제·보기·해설을 한 곳에서 등록하고 수정합니다.',
  },
  {
    to: '/admin/members',
    icon: 'ri-group-line',
    title: '관리자 현황',
    desc: '등록된 계정과 점수 현황을 확인하고, 매니저 권한을 부여하거나 계정을 추가합니다.',
  },
  {
    to: '/admin/reports',
    icon: 'ri-flag-2-line',
    title: '문제 신고',
    desc: '응시자가 신고한 문제를 확인하고, 문제를 고친 뒤 처리 완료로 표시합니다.',
  },
];

export default function AdminHomePage() {
  const session = getSession();

  return (
    <div className="min-h-screen bg-background-100 flex flex-col">
      <SiteHeader />

      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-10 py-4 md:py-7">
        <div className="flex items-center gap-2 text-[18px] text-foreground-500">
          <Link to="/" className="hover:text-primary-600">
            홈
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <span className="text-foreground-700 font-label font-bold">매니저</span>
        </div>

        <section className="mt-2 bg-background-50 border border-background-200 rounded-lg p-5 md:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <span className="w-12 h-12 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center shrink-0">
              <i className="ri-shield-user-line text-[30px]"></i>
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[16.5px] font-label font-bold text-primary-600">매니저 전용</p>
              <h1 className="font-heading text-[27px] md:text-[31px] font-black text-foreground-950">
                매니저 메뉴
              </h1>
              <p className="mt-1 text-[18px] text-foreground-500">
                {session?.nickname ?? '매니저'}님으로 로그인했어요. 관리할 항목을 선택해 주세요.
              </p>
            </div>
            <span className="self-start sm:self-auto px-2.5 py-1 rounded-md bg-background-100 border border-background-200 text-[16.5px] font-label font-bold text-foreground-600 whitespace-nowrap">
              {session?.code ?? '-'}
            </span>
          </div>
        </section>

        <AdminGuard>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {menus.map((menu, index) => (
              <Link
                key={menu.to}
                to={menu.to}
                className="group bg-background-50 border border-background-200 rounded-lg p-5 md:p-6 hover:border-primary-400 transition-colors animate-fade-up flex flex-col"
                style={{ animationDelay: `${index * 60}ms` }}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="w-12 h-12 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center shrink-0">
                    <i className={`${menu.icon} text-[30px]`}></i>
                  </span>
                  <i className="ri-arrow-right-up-line text-[27px] text-foreground-400 group-hover:text-primary-500 transition-colors"></i>
                </div>
                <h2 className="mt-3.5 font-heading text-[24px] font-black text-foreground-950">
                  {menu.title}
                </h2>
                <p className="mt-1.5 text-[18px] leading-relaxed text-foreground-600 flex-1">
                  {menu.desc}
                </p>
                <div className="mt-4 pt-3.5 border-t border-background-200 flex items-center justify-between">
                  <span className="text-[17.5px] font-label font-bold text-foreground-600">
                    들어가기
                  </span>
                  <span className="inline-flex items-center gap-1 text-[18.5px] font-label font-bold text-primary-600 whitespace-nowrap">
                    열기
                    <i className="ri-arrow-right-line text-[24px] group-hover:translate-x-0.5 transition-transform"></i>
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <BackupPanel />

          <section className="mt-4 bg-accent-50 border border-accent-200 rounded-lg p-4 md:p-5">
            <p className="flex items-center gap-1.5 text-[16.5px] font-label font-bold text-accent-800">
              <i className="ri-information-line text-[21px]"></i> 운영 안내
            </p>
            <ul className="mt-2 space-y-1.5 text-[18px] text-accent-900/80 leading-relaxed">
              <li>· 관리자 현황에서 등록한 계정만 로그인할 수 있습니다.</li>
              <li>· 과정 이름을 바꾸면 그 과정에 속한 세부 업무도 함께 옮겨집니다.</li>
              <li>· 매니저 권한을 받은 계정은 계정 추가·삭제와 문제 관리를 할 수 있습니다.</li>
              <li>· 아이디를 누르면 점수·취약 세부 업무를 확인할 수 있습니다.</li>
              <li>· 응시자가 신고한 문제는 문제 신고 메뉴에서 확인할 수 있습니다.</li>
            </ul>
          </section>
        </AdminGuard>
      </main>
    </div>
  );
}