import { useEffect, useState, useCallback } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import {
  addCompanyMember,
  getManageCompanyMembers,
  removeCompanyMember,
  updateCompanyMember,
  type CompanyMember,
} from "../../api/member.api";
export default function CompanyMembers() {
  const { companyId } = useParams();
  const navigate = useNavigate();
  const [members, setMembers] = useState<CompanyMember[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"ADMIN" | "OWNER" | "RECRUITER">("RECRUITER");
  const [waiting, wait] = useState(true);
  const [message, setMessage] = useState("");
  const load = useCallback(
    () =>
      companyId &&
      getManageCompanyMembers(companyId)
        .then(setMembers)
        .catch((e) => setMessage(e?.response?.data?.message ?? "Unable to load team"))
        .finally(() => wait(false)),
    [companyId],
  );
  useEffect(() => {
    load();
  }, [load]);
  if (!companyId) return null;
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addCompanyMember(companyId, { email, role });
      setEmail("");
      setMessage("Member added.");
      load();
    } catch (e: any) {
      setMessage(e?.response?.data?.message ?? "Unable to add member");
    }
  };
  return (
    <aside className="fixed left-0 top-0 z-50 h-screen w-full max-w-[520px] overflow-y-auto bg-white p-6 shadow-2xl">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("/company/" + companyId + "/manage")}
          className="rounded-full p-2 hover:bg-gray-100"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold">Company team</h1>
      </div>
      <form onSubmit={add} className="mt-7 rounded-2xl border p-4">
        <p className="font-semibold">Add member</p>
        <div className="mt-3 flex gap-2">
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="team member email"
            className="min-w-0 flex-1 rounded-xl border px-3 py-2 text-sm"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as typeof role)}
            className="rounded-xl border px-2 text-xs"
          >
            <option>RECRUITER</option>
            <option>ADMIN</option>
            <option>OWNER</option>
          </select>
        </div>
        <button className="mt-3 w-full rounded-xl bg-gray-900 py-2.5 text-sm font-semibold text-white">
          <Plus size={15} className="mr-1 inline" />
          Add member
        </button>
      </form>
      {message && <p className="mt-3 rounded-xl bg-gray-50 p-3 text-sm text-gray-600">{message}</p>}
      <div className="mt-6 space-y-2">
        {waiting && <p>Loading team...</p>}
        {members.map((m) => (
          <div key={m.id} className="flex items-center justify-between rounded-xl border p-3">
            <div>
              <p className="font-medium">{m.user.name}</p>
              <p className="text-xs text-gray-500">{m.user.email}</p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={m.role}
                onChange={async (e) => {
                  const role = e.target.value as CompanyMember["role"];
                  try {
                    await updateCompanyMember(companyId, m.id, role);
                  } catch (e) {
                    setMessage((e as Error).message);
                    return;
                  }
                  setMembers((x) => x.map((i) => (i.id === m.id ? { ...i, role } : i)));
                }}
                className="rounded-lg border px-2 py-1 text-xs"
              >
                <option>RECRUITER</option>
                <option>ADMIN</option>
                <option>OWNER</option>
              </select>
              <button
                aria-label="Remove member"
                onClick={async () => {
                  try {
                    await removeCompanyMember(companyId, m.id);
                  } catch (e) {
                    setMessage((e as Error).message);
                    return;
                  }
                  setMembers((x) => x.filter((i) => i.id !== m.id));
                }}
                className="rounded-lg p-2 text-red-600 hover:bg-red-50"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
