import { useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import PortfolioPage from "./pages/PortfolioPage";
import CaseStudyPage from "./components/CaseStudyPage";
import AdminLogin from "./components/AdminLogin";
import AdminProjects from "./components/AdminProjects";

function getCurrentRoute() {
  return {
    pathname: window.location.pathname,
    hash: window.location.hash,
  };
}

export default function App() {
  const [route, setRoute] = useState(getCurrentRoute);
  const [session, setSession] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    const syncRoute = () => setRoute(getCurrentRoute());

    window.addEventListener("hashchange", syncRoute);
    window.addEventListener("popstate", syncRoute);

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setCheckingSession(false);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
      }
    );

    return () => {
      window.removeEventListener("hashchange", syncRoute);
      window.removeEventListener("popstate", syncRoute);
      authListener.subscription.unsubscribe();
    };
  }, []);

  if (route.pathname.startsWith("/admin")) {
    if (checkingSession) {
      return (
        <div className="min-h-screen bg-[#120c16] text-zinc-400 flex items-center justify-center text-sm">
          Checking session...
        </div>
      );
    }

    if (!session) {
      return <AdminLogin onSuccess={(newSession) => setSession(newSession)} />;
    }

    return <AdminProjects session={session} />;
  }

  if (route.hash.startsWith("#case-study-")) {
    const projectId = decodeURIComponent(route.hash.replace("#case-study-", ""));
    return (
      <CaseStudyPage
        projectId={projectId}
        onBack={() => {
          window.location.hash = "";
        }}
      />
    );
  }

  return <PortfolioPage />;
}