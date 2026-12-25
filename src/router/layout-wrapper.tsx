import { useEffect } from "react";
import { Outlet, useLocation } from "react-router";
import { Footer } from "@/components/customs/footer";
import { Navbar } from "@/components/customs/navbar";

/** A new page starts at its top, a link to an anchor (/#royans, #contact) goes to it. */
const useScrollToTarget = () => {
  const location = useLocation();
  useEffect(() => {
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [location]);
};

/** The public pages' frame: navbar, page, footer. */
export const LayoutWrapper = () => {
  useScrollToTarget();
  return (
    <div className="flex flex-1 flex-col text-lg leading-[1.6]">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};
