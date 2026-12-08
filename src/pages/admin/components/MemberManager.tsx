import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import Button from '@/components/base/Button';
import Modal from '@/components/base/Modal';
import { deleteTrainee, fetchTrainees, saveTrainee, type Trainee } from '@/lib/adminApi';

type MemberManagerProps = {
  code: string;
  onNotify: (message: string, tone: 'ok' | 'error') => void;
};

type Draft = { nickname: string; code: string; isAdmin: boolean };

const emptyDraft: Draft = { nickname: '', code: '', isAdmin: false };

function formatDate(value: string): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}.${month}.${day}`;
}

export default function MemberManager({ code, onNotify }: MemberManagerProps) {
  const [members, setMembers] = useState<Trainee[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const list = await fetchTrainees(code);
      setMembers(list);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : '관리자 목록을 불러오지 못했어요.');
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void load();
  }, [load]);

  const startNew = () => {
    setDraft(emptyDraft);
    setEditingId(null);
    setFormOpen(true);
  };

  const startEdit = (member: Trainee) => {
    setDraft({ nickname: member.nickname, code: member.code, isAdmin: member.isAdmin });
    setEditingId(member.id);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setDraft(emptyDraft);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;

    const nickname = draft.nickname.trim();
    const memberCode = draft.code.trim();
    if (nickname.length < 1) {
      onNotify('관리자 이름을 입력해 주세요.', 'error');
      return;
    }
    if (memberCode.length < 2) {
      onNotify('쿠코드를 2자 이상 입력해 주세요.', 'error');
      return;
    }

    setBusy(true);
    try {
      await saveTrainee(code, {
        id: editingId ?? undefined,
        nickname,
        code: memberCode,
        isAdmin: draft.isAdmin,
      });
      onNotify(editingId ? '관리자 정보를 수정했어요.' : '관리자를 추가했어요.', 'ok');
      closeForm();
      await load();
    } catch (error) {
      onNotify(error instanceof Error ? error.message : '저장하지 못했어요.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await deleteTrainee(code, id);
      onNotify('관리자를 삭제했어요. 이 쿠코드로는 더 이상 로그인할 수 없습니다.', 'ok');
      setConfirmId(null);
      await load();
    } catch (error) {
      onNotify(error instanceof Error ? error.message : '삭제하지 못했어요.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'w-full box-border h-12 px-3.5 rounded-md border border-background-200 bg-background-50 text-[20px] text-foreground-950 placeholder:text-foreground-400 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100';

  const adminCount = members.filter((member) => member.isAdmin).length;

  return (
    <div>
      <div className="bg-background-50 border border-background-200 rounded-lg px-4 py-4 md:px-5 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <span className="w-11 h-11 rounded-lg bg-secondary-100 text-secondary-900 flex items-center justify-center shrink-0">
            <i className="ri-user-follow-line text-[27px]"></i>
          </span>
          <div className="min-w-0">
            <p className="text-[17.5px] text-foreground-500">등록된 관리자</p>
            <p className="font-heading text-[27px] font-black text-foreground-950 leading-tight">
              {members.length}
              <span className="text-[18px] font-bold text-foreground-500">명</span>
              <span className="ml-2 text-[16.5px] font-label font-bold text-accent-800 align-middle">
                매니저 {adminCount}명
              </span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            <i className="ri-refresh-line text-[24px]"></i>
            새로고침
          </Button>
          <Button size="sm" onClick={startNew}>
            <i className="ri-user-add-line text-[24px]"></i>
            관리자 추가
          </Button>
        </div>
      </div>

      <Modal
        open={formOpen}
        title={editingId ? '관리자 정보 수정' : '관리자 추가'}
        subtitle={editingId ? '이름·쿠코드·권한을 바꿀 수 있어요' : '새 계정을 등록하면 바로 로그인할 수 있어요'}
        icon={editingId ? 'ri-user-settings-line' : 'ri-user-add-line'}
        onClose={closeForm}
        closeDisabled={busy}
        maxWidthClass="max-w-[680px]"
        footer={
          <>
            <Button variant="outline" size="md" onClick={closeForm} disabled={busy}>
              취소
            </Button>
            <Button type="submit" size="md" disabled={busy} form="member-form">
              <i className="ri-save-3-line text-[24px]"></i>
              {busy ? '저장 중…' : '저장'}
            </Button>
          </>
        }
      >
        <form id="member-form" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block min-w-0">
              <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
                이름(닉네임)
              </span>
              <input
                type="text"
                value={draft.nickname}
                onChange={(event) => setDraft({ ...draft, nickname: event.target.value })}
                placeholder="예: Huracan"
                autoComplete="off"
                className={inputClass}
              />
            </label>
            <label className="block min-w-0">
              <span className="block text-[17.5px] font-label font-bold text-foreground-600 mb-1.5">
                쿠코드
              </span>
              <input
                type="text"
                value={draft.code}
                onChange={(event) => setDraft({ ...draft, code: event.target.value })}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className={inputClass}
              />
            </label>
          </div>

          <label className="mt-3 flex items-start gap-2.5 rounded-md border border-background-200 bg-background-100 px-3.5 py-3 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.isAdmin}
              onChange={(event) => setDraft({ ...draft, isAdmin: event.target.checked })}
              className="mt-1 w-5 h-5 shrink-0 accent-primary-500 cursor-pointer"
            />
            <span className="min-w-0">
              <span className="block text-[18.5px] font-label font-bold text-foreground-900">
                매니저 권한 부여
              </span>
              <span className="mt-0.5 block text-[16.5px] leading-relaxed text-foreground-600">
                체크하면 이 계정도 매니저 메뉴에서 계정 추가·삭제와 문제 관리를 할 수 있습니다.
              </span>
            </span>
          </label>

          <p className="mt-2 flex items-start gap-1.5 text-[16.5px] leading-relaxed text-foreground-500">
            <i className="ri-information-line text-[21px] mt-0.5"></i>
            쿠코드는 2자 이상이면 됩니다. 같은 쿠코드를 두 번 등록할 수 없어요.
          </p>

        </form>
      </Modal>

      {loadError ? (
        <div className="mt-3 bg-primary-50 border border-primary-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2">
          <p className="flex-1 text-[18.5px] text-primary-700">{loadError}</p>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <i className="ri-refresh-line text-[24px]"></i>
            다시 시도
          </Button>
        </div>
      ) : null}

      {loading ? (
        <div className="mt-3 bg-background-50 border border-background-200 rounded-lg py-14 flex flex-col items-center gap-3 text-foreground-500">
          <i className="ri-loader-4-line text-[36px] animate-spin"></i>
          <p className="text-[21px]">관리자 목록을 불러오는 중입니다…</p>
        </div>
      ) : members.length === 0 ? (
        <div className="mt-3 bg-background-50 border border-background-200 rounded-lg py-14 px-4 text-center">
          <i className="ri-user-search-line text-[36px] text-foreground-400"></i>
          <p className="mt-2 text-[21px] font-bold text-foreground-800">아직 등록된 관리자가 없어요</p>
          <p className="mt-1 text-[18px] text-foreground-500">
            관리자를 추가해야 해당 쿠코드로 로그인할 수 있습니다.
          </p>
          <Button size="md" className="mt-4" onClick={startNew}>
            <i className="ri-user-add-line text-[24px]"></i>
            첫 관리자 추가
          </Button>
        </div>
      ) : (
        <>
          <p className="mt-3 flex items-center gap-1.5 text-[17px] text-foreground-500">
            <i className="ri-cursor-line text-[21px]"></i>
            아이디를 누르면 점수 현황을 확인할 수 있어요.
          </p>

          <ul className="mt-2 space-y-2.5">
            {members.map((member) => (
              <li
                key={member.id}
                className="bg-background-50 border border-background-200 rounded-lg p-3.5 md:p-4 hover:border-primary-300 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <Link
                    to={`/admin/members/${member.id}`}
                    className="flex items-center gap-2.5 flex-1 min-w-0 group"
                  >
                    <span className="w-10 h-10 rounded-full bg-primary-50 border border-primary-100 text-primary-600 flex items-center justify-center font-bold text-[18px] shrink-0">
                      {member.nickname.slice(0, 1) || '?'}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[20px] font-bold text-foreground-950 truncate group-hover:text-primary-600 transition-colors">
                          {member.nickname}
                        </span>
                        {member.isAdmin ? (
                          <span className="px-1.5 py-0.5 rounded bg-accent-100 border border-accent-200 text-accent-900 text-[15px] font-label font-bold whitespace-nowrap">
                            매니저
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded bg-background-200/70 border border-background-300/60 text-foreground-700 text-[15px] font-label font-bold whitespace-nowrap">
                            응시자
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[17px] text-foreground-500">
                        <span className="font-label font-bold text-foreground-700">{member.code}</span>
                        <span>등록 {formatDate(member.createdAt)}</span>
                        <span>응시 {member.attemptCount}회</span>
                        <span className="inline-flex items-center gap-1">
                          실전 {member.practicalCount}회
                          {member.practicalCount > 0 ? (
                            <span className="px-1 py-0.5 rounded bg-accent-100 border border-accent-200 text-accent-900 text-[13px] font-label font-bold whitespace-nowrap">
                              최고 {member.practicalBest}점
                            </span>
                          ) : null}
                        </span>
                      </span>
                    </span>
                    <i className="ri-arrow-right-s-line text-[26px] text-foreground-400 group-hover:text-primary-500 transition-colors shrink-0"></i>
                  </Link>

                  {confirmId === member.id ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[17.5px] text-primary-700">삭제할까요?</span>
                      <Button size="sm" disabled={busy} onClick={() => void handleDelete(member.id)}>
                        삭제
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setConfirmId(null)}>
                        취소
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button variant="outline" size="sm" onClick={() => startEdit(member)}>
                        <i className="ri-edit-line text-[24px]"></i>
                        수정
                      </Button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(member.id)}
                        className="w-10 h-10 rounded-md border border-background-200 text-foreground-500 hover:text-primary-600 hover:border-primary-300 transition-colors cursor-pointer"
                        aria-label={`${member.nickname} 삭제`}
                      >
                        <i className="ri-delete-bin-line text-[24px]"></i>
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}