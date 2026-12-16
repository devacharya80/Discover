import { safeUrl } from "../../../utils/url";
import { ArrowLeft, Building2, Globe, MapPin, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import type { CompanyWithLocations } from "../../../types/company.type";
import { useGlobalContext } from "../../../context/GlobalContext";
import { createCompanyClaim } from "../../../api/claim.api";
export default function CompanyHeader({ company }: { company: CompanyWithLocations }) {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useGlobalContext();
  const isMember = Boolean(user?.companyMembers?.some((m) => m.company.id === company.id));
  const [claiming, setClaiming] = useState(false);
  const [message, setMessage] = useState("");
  const primary = company.companyLocations.find((x) => x.isPrimary) ?? company.companyLocations[0];
  const claim = async () => {
    if (!isAuthenticated) {
      setMessage("Sign in to claim a company.");
      return;
    }
    setClaiming(true);
    setMessage("");
    try {
      await createCompanyClaim(company.id);
      setMessage("Claim request submitted.");
    } catch (e: any) {
      setMessage(e?.response?.data?.message ?? "Unable to submit claim.");
    } finally {
      setClaiming(false);
    }
  };
  return (
    <div className="border-b bg-white">
      <div className="flex items-center px-5 py-4">
        <button onClick={() => navigate("/")} className="rounded-full p-2 hover:bg-gray-100">
          <ArrowLeft size={20} />
        </button>
      </div>
      <div className="px-6 pb-5">
        <div className="flex items-start gap-4">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border bg-gray-50">
            {safeUrl(company.logoUrl) ? (
              <img
                src={company.logoUrl}
                alt={company.name + " logo"}
                className="h-full w-full object-cover"
              />
            ) : (
              <Building2 size={32} className="text-gray-400" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">{company.name}</h1>
              {company.verificationStatus === "VERIFIED" && (
                <ShieldCheck size={18} className="text-blue-600" />
              )}
            </div>
            <p className="mt-1 text-sm text-gray-500">{company.industry}</p>
          </div>
        </div>
        {primary && (
          <div className="mt-5 flex items-start gap-2 text-sm text-gray-600">
            <MapPin size={17} className="mt-0.5" />
            <div>
              <p className="font-medium">
                {primary.city}
                {primary.state ? ", " + primary.state : ""}
              </p>
              <p className="text-xs text-gray-400">{primary.address}</p>
            </div>
          </div>
        )}
        {safeUrl(company.website) && (
          <a
            href={company.website}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-sm font-medium hover:text-black"
          >
            <Globe size={16} />
            Visit website
          </a>
        )}
        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={() => (isMember ? navigate("/company/" + company.id + "/manage") : claim())}
            disabled={claiming || (!isMember && Boolean(company._count?.companyMembers))}
            className="rounded-xl border px-3 py-2 text-xs font-semibold disabled:opacity-50"
          >
            {!isMember && company._count?.companyMembers
              ? "Managed company"
              : isMember
                ? "Manage company"
                : claiming
                  ? "Submitting..."
                  : "Claim company"}
          </button>
          {message && <span className="text-xs text-gray-500">{message}</span>}
        </div>
      </div>
    </div>
  );
}
