import Research from "../../../components/Research";
import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { useParams } from "react-router-dom";
import { getCompanyMembers, type PublicMember } from "../../../api/member.api";
export default function People() {
  const { companyId } = useParams();
  const [members, setMembers] = useState<PublicMember[]>([]);
  const [failed, fail] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (companyId)
      getCompanyMembers(companyId)
        .then(setMembers)
        .catch(() => fail(true))
        .finally(() => setLoading(false));
  }, [companyId]);
  if (failed) return <p>Unable to load people.</p>;
  if (loading) return <div className="p-6 text-sm text-gray-500">Loading team...</div>;
  return (
    <section className="p-5">
      <div className="flex items-center gap-2">
        <Users size={18} />
        <h2 className="text-lg font-semibold">People</h2>
      </div>
      {!members.length ? (
        <p className="mt-5 text-sm text-gray-500">No public team members yet.</p>
      ) : (
        <div className="mt-5 space-y-2">
          {members.map((m) => (
            <div key={m.id} className="rounded-xl border p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">{m.user.name}</p>
                  <p className="text-xs text-gray-500">{m.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <Research people />
    </section>
  );
}
