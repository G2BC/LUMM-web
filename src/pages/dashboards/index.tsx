import { Navigate, useLocation, useParams } from "react-router";
import { DEFAULT_LOCALE } from "@/lib/lang";
import DashboardsSection from "./dashboards-section";

/**
 * Search params of the old catalog, from when it lived at `/explorar` (see `useExplorePage`).
 * Only these mark an old catalog link: tracking params added by campaigns and social networks
 * (`utm_*`, `fbclid`, `gclid`…) and the dashboards' own params (`visao`) stay on this page.
 * The dashboards must not use any of these names, or their links would be sent to the catalog.
 */
const CATALOG_PARAMS = ["search", "lineage", "country", "distributions", "page"];

/**
 * "Explorar" page: the research dashboards (LUMM-61). Until the menu change, `/explorar` was the
 * species catalog, now at `/especies`; old links with catalog filters (`?search=`, `?lineage=`…)
 * are sent there so they keep working.
 */
export default function DashboardsPage() {
  const { lang } = useParams();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const isCatalogLink = CATALOG_PARAMS.some((key) => params.has(key));

  if (isCatalogLink) {
    return (
      <Navigate
        to={{ pathname: `/${lang ?? DEFAULT_LOCALE}/especies`, search: location.search }}
        replace
      />
    );
  }

  return (
    <div className="container mx-auto px-4 pt-10 pb-16">
      <DashboardsSection mode="dark" />
    </div>
  );
}
