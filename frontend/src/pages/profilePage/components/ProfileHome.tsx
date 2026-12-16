import { useEffect, useState } from "react";
import { getMyClaims } from "../../../api/claim.api";
import type { CompanyClaim } from "../../../types/claim.type";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, User, Briefcase, Bookmark, Settings, Building2 } from "lucide-react";
import { useGlobalContext } from "../../../context/GlobalContext";
export default function ProfileHome() {
  const [claims, setClaims] = useState<CompanyClaim[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    getMyClaims()
      .then(setClaims)
      .catch(() => setError(true));
  }, []);
  const navigate = useNavigate();
  const { user } = useGlobalContext();
  return (
    <div className="p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Profile</h1>
          <p className="mt-1 text-sm text-gray-500">{user?.email}</p>
        </div>
        <button
          onClick={() => navigate("/")}
          aria-label="Back to map"
          className="rounded-full p-2 hover:bg-gray-100"
        >
          <ArrowLeft size={20} />
        </button>
      </div>
      <div className="mt-6 space-y-2">
        <button
          onClick={() => navigate("/profile/me")}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium hover:bg-gray-100"
        >
          <User size={18} />
          My Profile
        </button>
        <button
          onClick={() => navigate("/profile/applications")}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium hover:bg-gray-100"
        >
          <Briefcase size={18} />
          Applications
        </button>
        <button
          onClick={() => navigate("/profile/saved")}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium hover:bg-gray-100"
        >
          <Bookmark size={18} />
          Saved Jobs
        </button>
        <button
          onClick={() => navigate("/profile/settings")}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium hover:bg-gray-100"
        >
          <Settings size={18} />
          Settings
        </button>
        {user?.role === "ADMIN" && (
          <button
            onClick={() => navigate("/admin")}
            className="mt-4 w-full rounded-xl border p-3 text-sm font-semibold hover:bg-gray-50"
          >
            Admin dashboard
          </button>
        )}
        <button
          onClick={() => navigate("/company/create")}
          className="mt-4 w-full rounded-xl border border-dashed p-3 text-sm font-semibold hover:bg-gray-50"
        >
          + Create a company
        </button>
        {error && <p>Unable to load claims.</p>}
        {claims.length > 0 && (
          <section className="mt-6">
            <h2 className="font-semibold">Company claims</h2>
            {claims.map((c) => (
              <button
                className="block text-sm py-2"
                key={c.id}
                onClick={() => navigate("/company/" + c.companyId)}
              >
                {c.company?.name} / {c.status}
              </button>
            ))}
          </section>
        )}
        {user?.companyMembers?.length ? (
          <div className="mt-5 border-t pt-4">
            <p className="px-4 text-xs font-semibold uppercase tracking-wide text-gray-400">
              Your companies
            </p>
            {user.companyMembers.map((m) => (
              <button
                key={m.company.id}
                onClick={() => navigate("/company/" + m.company.id + "/manage")}
                className="mt-2 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm hover:bg-gray-100"
              >
                <Building2 size={18} />
                <span>
                  {m.company.name}
                  <span className="ml-2 text-xs text-gray-400">{m.role}</span>
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
