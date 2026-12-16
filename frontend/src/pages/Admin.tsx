import { verifyCompany } from "../api/admin.api";
import { useEffect, useState } from "react";
import { ArrowLeft, RefreshCw, Check, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getPendingClaims, reviewClaim, ingestAdzuna, type PendingClaim } from "../api/admin.api";
import { useGlobalContext } from "../context/GlobalContext";
export default function Admin() {
  const navigate = useNavigate();
  const { user } = useGlobalContext();
  const [busy, setBusy] = useState(false);
  const [claims, setClaims] = useState<PendingClaim[]>([]);
  const [what, setWhat] = useState("software engineer");
  const [where, setWhere] = useState("Bengaluru");
  const [pages, setPages] = useState(1);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const load = () =>
    getPendingClaims()
      .then(setClaims)
      .catch((e) => setMessage(e?.response?.data?.message ?? "Unable to load claims"))
      .finally(() => setLoading(false));
  useEffect(() => {
    if (user?.role === "ADMIN") load();
  }, [user]);
  if (user?.role !== "ADMIN")
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white text-sm text-red-600">
        Admin access required. <a href="/">Back to map</a>
      </div>
    );
  const runIngest = async () => {
    try {
      setBusy(true);
      setMessage("Running ingestion...");
      const r = await ingestAdzuna({ what, where, pages });
      setMessage(
        "Fetched " +
          r.data.fetched +
          " jobs; inserted " +
          r.data.inserted +
          "; updated " +
          r.data.updated +
          "; skipped " +
          r.data.skipped +
          ", invalid " +
          r.data.invalid +
          ", failed " +
          r.data.failed +
          ", failed pages " +
          r.data.failedPages +
          ".",
      );
    } catch (e: any) {
      setMessage(e?.response?.data?.message ?? "Ingestion failed");
    } finally {
      setBusy(false);
    }
  };
  const review = async (id: string, status: "APPROVED" | "REJECTED") => {
    try {
      await reviewClaim(id, status);
      setMessage("Claim reviewed.");
      await load();
    } catch (e) {
      setMessage((e as Error).message);
    }
  };
  return (
    <aside className="fixed left-0 top-0 z-50 h-screen w-full max-w-[560px] overflow-y-auto bg-white p-6 shadow-2xl">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate("/profile")} className="rounded-full p-2 hover:bg-gray-100">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold">Admin</h1>
      </div>
      <section className="workspace-verification">
        <h2 className="font-semibold">Independent verification</h2>
        <form
          className="grid gap-2 my-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            verifyCompany(String(f.get("id")), String(f.get("status")))
              .then(() => setMessage("Verification updated."))
              .catch((e) => setMessage(e.message));
          }}
        >
          <input
            className="border rounded p-2"
            name="id"
            required
            placeholder="Company ID from profile URL"
          />
          <select name="status">
            <option>PENDING</option>
            <option>VERIFIED</option>
            <option>REJECTED</option>
          </select>
          <button className="primary">Update verification</button>
        </form>
      </section>
      <section className="mt-7 rounded-2xl border p-4">
        <h2 className="font-semibold">Adzuna ingestion</h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <input
            value={what}
            onChange={(e) => setWhat(e.target.value)}
            className="rounded-xl border px-3 py-2 text-sm"
            placeholder="Search"
          />
          <input
            value={where}
            onChange={(e) => setWhere(e.target.value)}
            className="rounded-xl border px-3 py-2 text-sm"
            placeholder="Location"
          />
        </div>
        <input
          type="number"
          min="1"
          max="5"
          value={pages}
          onChange={(e) => setPages(Number(e.target.value))}
          className="mt-2 w-full rounded-xl border px-3 py-2 text-sm"
        />
        <button
          disabled={busy}
          onClick={runIngest}
          className="mt-3 w-full rounded-xl bg-gray-900 py-2.5 text-sm font-semibold text-white"
        >
          Run ingestion
        </button>
      </section>
      <section className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Pending company claims</h2>
          <button onClick={load} className="rounded-lg border p-2">
            <RefreshCw size={15} />
          </button>
        </div>
        {message && <p className="mt-3 rounded-xl bg-gray-50 p-3 text-sm text-gray-600">{message}</p>}
        {loading ? (
          <p className="mt-4 text-sm text-gray-500">Loading...</p>
        ) : !claims.length ? (
          <p className="mt-4 text-sm text-gray-500">No pending claims.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {claims.map((c) => (
              <div key={c.id} className="rounded-xl border p-4">
                <p className="font-semibold">
                  {c.company.name} / {c.company.id}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {c.user.name} · {c.user.email}
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => review(c.id, "APPROVED")}
                    className="flex-1 rounded-lg bg-gray-900 py-2 text-xs font-semibold text-white"
                  >
                    <Check size={14} className="mr-1 inline" />
                    Approve
                  </button>
                  <button
                    onClick={() => review(c.id, "REJECTED")}
                    className="flex-1 rounded-lg border py-2 text-xs font-semibold"
                  >
                    <X size={14} className="mr-1 inline" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </aside>
  );
}
