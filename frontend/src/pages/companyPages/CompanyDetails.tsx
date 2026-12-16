import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Outlet, useParams } from "react-router-dom";

import { getCompany } from "../../api/company.api";
import type { CompanyWithLocations } from "../../types/company.type";

import CompanyHeader from "./components/CompanyHeader";
import CompanyTab from "./components/CompanyTabs";

function CompanyDetails() {
  const { companyId } = useParams();

  const [company, setCompany] = useState<CompanyWithLocations | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!companyId) return;

    let live = true;
    const fetchCompany = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await getCompany(companyId);

        if (live) setCompany(response.data);
      } catch {
        if (!live) return;

        setError("Unable to load company information.");
      } finally {
        if (live) setLoading(false);
      }
    };

    fetchCompany();
    return () => {
      live = false;
    };
  }, [companyId]);

  return (
    <motion.aside
      initial={{ x: "-100%" }}
      animate={{ x: 0 }}
      exit={{ x: "-100%" }}
      transition={{
        type: "spring",
        stiffness: 300,
        damping: 30,
      }}
      className="
        fixed
        left-0
        top-0
        z-40
        h-screen
        w-full
        max-w-[480px]
        overflow-y-auto
        bg-white
        shadow-2xl
      "
    >
      {loading && (
        <div className="flex h-full items-center justify-center">
          <div className="text-sm text-gray-500">Loading company...</div>
        </div>
      )}

      {!loading && error && (
        <div className="flex h-full items-center justify-center px-6">
          <p className="text-center text-sm text-red-500">
            {error} <a href="/">Back to map</a>
          </p>
        </div>
      )}

      {!loading && !error && company && (
        <>
          <CompanyHeader company={company} />
          <CompanyTab company={company} />
          <Outlet />
        </>
      )}
    </motion.aside>
  );
}

export default CompanyDetails;
