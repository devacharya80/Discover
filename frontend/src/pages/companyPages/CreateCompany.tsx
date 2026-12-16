import { useGlobalContext } from "../../context/GlobalContext";
import { getUserProfile } from "../../api/user.api";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createCompany } from "../../api/company.api";
export default function CreateCompany() {
  const { updateUser } = useGlobalContext();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    industry: "",
    description: "",
    website: "",
    logoUrl: "",
    foundedYear: "",
    companySize: "SEED_1_10",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const r = await createCompany({
        ...form,
        foundedYear: form.foundedYear ? Number(form.foundedYear) : undefined,
        website: form.website || undefined,
        logoUrl: form.logoUrl || undefined,
        companySize: form.companySize as any,
      });
      updateUser((await getUserProfile()).data);
      navigate("/company/" + r.data.id + "/manage");
    } catch (e: any) {
      setError(e.message ?? "Unable to create company");
    } finally {
      setSaving(false);
    }
  };
  return (
    <aside className="fixed left-0 top-0 z-50 h-screen w-full max-w-[520px] overflow-y-auto bg-white p-6 shadow-2xl">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate("/profile")} className="rounded-full p-2 hover:bg-gray-100">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold">Create company</h1>
      </div>
      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      <form onSubmit={submit} className="mt-7 space-y-3">
        <input
          required
          minLength={2}
          placeholder="Company name"
          value={form.name}
          onChange={(e) => setForm((x) => ({ ...x, name: e.target.value }))}
          className="w-full rounded-xl border px-3 py-2.5"
        />
        <input
          required
          placeholder="Industry"
          value={form.industry}
          onChange={(e) => setForm((x) => ({ ...x, industry: e.target.value }))}
          className="w-full rounded-xl border px-3 py-2.5"
        />
        <textarea
          required
          minLength={10}
          placeholder="Company description"
          value={form.description}
          onChange={(e) => setForm((x) => ({ ...x, description: e.target.value }))}
          className="h-32 w-full rounded-xl border px-3 py-2.5"
        />
        <input
          type="url"
          placeholder="Website (optional)"
          value={form.website}
          onChange={(e) => setForm((x) => ({ ...x, website: e.target.value }))}
          className="w-full rounded-xl border px-3 py-2.5"
        />
        <input
          type="url"
          placeholder="Logo URL (optional)"
          value={form.logoUrl}
          onChange={(e) => setForm((x) => ({ ...x, logoUrl: e.target.value }))}
          className="w-full rounded-xl border px-3 py-2.5"
        />
        <input
          type="number"
          min="1800"
          max={new Date().getFullYear()}
          placeholder="Founded year"
          value={form.foundedYear}
          onChange={(e) => setForm((x) => ({ ...x, foundedYear: e.target.value }))}
          className="w-full rounded-xl border px-3 py-2.5"
        />
        <select
          value={form.companySize}
          onChange={(e) => setForm((x) => ({ ...x, companySize: e.target.value }))}
          className="w-full rounded-xl border px-3 py-2.5"
        >
          <option>SEED_1_10</option>
          <option>SMALL_11_50</option>
          <option>MEDIUM_51_200</option>
          <option>MIDMARKET_201_500</option>
          <option>LARGE_501_1000</option>
          <option>ENTERPRISE_1000_PLUS</option>
        </select>
        <button
          disabled={saving}
          className="w-full rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white"
        >
          {saving ? "Creating..." : "Create company"}
        </button>
      </form>
    </aside>
  );
}
