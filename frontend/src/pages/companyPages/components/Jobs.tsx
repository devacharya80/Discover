import { useParams } from "react-router-dom";
import JobDiscoveryPanel from "../../../components/JobDiscoveryPanel";
export default function Jobs() {
  return <JobDiscoveryPanel companyId={useParams().companyId} />;
}
