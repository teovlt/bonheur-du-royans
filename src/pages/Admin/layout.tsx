import type { StoredRequest } from "@shared/booking";
import { isDev } from "@shared/roles";
import { paths } from "@shared/routes";
import { CalendarDays, DatabaseBackup, ExternalLink, Inbox, Info, LogOut, Menu, Scale, Tag, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import logo from "@/assets/logo-blanc.svg";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { usePageMeta } from "@/lib/page-meta";
import { cn } from "@/lib/utils";
import { REQUESTS_CHANGED } from "./requests-changed";

/** The back office's pages: add one here and in src/router/routes.tsx. `devOnly` pages are hidden from the client. */
const groups = [
  {
    labelKey: "admin.nav.daily",
    sections: [
      { to: paths.admin, labelKey: "admin.nav.requests", icon: Inbox, devOnly: false },
      { to: paths.adminAvailability, labelKey: "admin.nav.availability", icon: CalendarDays, devOnly: false },
    ],
  },
  {
    labelKey: "admin.nav.site",
    sections: [
      { to: paths.adminPricing, labelKey: "admin.nav.pricing", icon: Tag, devOnly: false },
      { to: paths.adminInfo, labelKey: "admin.nav.info", icon: Info, devOnly: false },
      { to: paths.adminLegal, labelKey: "admin.nav.legal", icon: Scale, devOnly: true },
    ],
  },
  {
    labelKey: "admin.nav.access",
    sections: [
      { to: paths.adminUsers, labelKey: "admin.nav.users", icon: Users, devOnly: false },
      { to: paths.adminBackups, labelKey: "admin.nav.backups", icon: DatabaseBackup, devOnly: true },
    ],
  },
];

const item =
  "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-[2px] px-3 font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-white";

/** How many requests nobody answered yet: read again on each page, and when one changes. */
const useNewRequests = (isSignedIn: boolean, pathname: string) => {
  const [count, setCount] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new page is a reason to count again
  useEffect(() => {
    if (!isSignedIn) return;
    const read = () =>
      api<StoredRequest[]>("/admin/requests").then(
        (requests) => setCount(requests.filter(({ status }) => status === "new").length),
        () => {},
      );
    read();
    window.addEventListener(REQUESTS_CHANGED, read);
    return () => window.removeEventListener(REQUESTS_CHANGED, read);
  }, [isSignedIn, pathname]);
  return count;
};

/** Every /admin page goes through here: visitors without a session are sent to the sign-in page. */
export const AdminLayout = () => {
  const { t } = useTranslation();
  usePageMeta(t("admin.title"));
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { data: session, isPending } = authClient.useSession();
  const newRequests = useNewRequests(!!session, pathname);
  const [open, setOpen] = useState(false);

  if (isPending) return null;
  if (!session) return <Navigate to={paths.login} replace state={{ from: pathname }} />;

  const signOut = async () => {
    await authClient.signOut();
    navigate(paths.login, { replace: true });
  };

  const ToggleIcon = open ? X : Menu;
  return (
    <div className="flex flex-1 flex-col desk:flex-row">
      <aside className="sticky top-0 z-40 flex max-h-svh flex-col bg-burgundy text-white desk:h-svh desk:w-[272px] desk:shrink-0">
        <div className="flex items-center justify-between gap-4 px-5 py-3 desk:pt-7 desk:pb-5">
          <Link to={paths.admin} onClick={() => setOpen(false)} className="focus-visible:outline-white">
            <img src={logo} alt="Le Bonheur du Royans" width={226} height={28} className="h-auto w-[200px] desk:w-[226px]" />
            <span className="mt-1.5 hidden text-sm text-white/75 desk:block">{t("admin.title")}</span>
          </Link>
          <button
            type="button"
            aria-label={t("admin.nav.menu")}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="flex size-11 cursor-pointer items-center justify-center focus-visible:outline-white desk:hidden"
          >
            <ToggleIcon aria-hidden="true" />
          </button>
        </div>

        <div className={cn("min-h-0 flex-1 flex-col overflow-y-auto desk:flex", open ? "flex" : "hidden")}>
          <nav aria-label={t("admin.title")} className="flex flex-1 flex-col gap-6 px-3 py-3">
            {groups.map(({ labelKey, sections }) => (
              <div key={labelKey} className="flex flex-col gap-1">
                <p className="px-3 pb-1 text-sm text-white/70">{t(labelKey)}</p>
                {sections
                  .filter(({ devOnly }) => !devOnly || isDev(session.user.role))
                  .map(({ to, labelKey, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end
                      onClick={() => setOpen(false)}
                      className={cn(
                        item,
                        "border-transparent border-b-4 aria-[current=page]:border-sky-edge aria-[current=page]:bg-sky aria-[current=page]:font-bold aria-[current=page]:text-burgundy",
                      )}
                    >
                      <Icon className="size-5 shrink-0" aria-hidden="true" />
                      {t(labelKey)}{" "}
                      {to === paths.admin && newRequests > 0 && (
                        <span className="ml-auto min-w-6 rounded-full bg-raspberry px-2 text-center font-bold text-sm text-white leading-6">
                          <span aria-hidden="true">{newRequests}</span>
                          <span className="sr-only">{t("admin.nav.newRequests", { count: newRequests })}</span>
                        </span>
                      )}
                    </NavLink>
                  ))}
              </div>
            ))}
          </nav>

          <div className="flex flex-col gap-1 border-white/20 border-t px-3 py-4">
            <Link to={paths.home} className={item}>
              <ExternalLink className="size-5 shrink-0" aria-hidden="true" />
              {t("admin.viewSite")}
            </Link>
            <button type="button" onClick={signOut} className={item}>
              <LogOut className="size-5 shrink-0" aria-hidden="true" />
              {t("admin.signOut")}
            </button>
            <p className="truncate px-3 pt-2 text-sm text-white/75" title={session.user.email}>
              {session.user.email}
            </p>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-8 desk:py-10">
          <Outlet context={session} />
        </div>
      </main>
    </div>
  );
};
