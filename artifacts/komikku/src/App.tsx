import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect } from "react";
import NotFound from "@/pages/not-found";
import bgImage from "@assets/71f3fd867875a21b3e0149a1ef57c6f9_1779659165008.jpeg";

// Pages
import Home from "./pages/home";
import ComicsList from "./pages/comics/index";
import ComicDetail from "./pages/comics/detail";
import ComicAdd from "./pages/comics/add";
import ComicEdit from "./pages/comics/edit";
import WebsitesList from "./pages/websites/index";
import WebsiteAdd from "./pages/websites/add";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/comics" component={ComicsList} />
      <Route path="/comics/add" component={ComicAdd} />
      <Route path="/comics/:id/edit" component={ComicEdit} />
      <Route path="/comics/:id" component={ComicDetail} />
      <Route path="/websites" component={WebsitesList} />
      <Route path="/websites/add" component={WebsiteAdd} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  useEffect(() => {
    // Force dark mode
    document.documentElement.classList.add('dark');
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div 
          className="fixed inset-0 z-[-1] bg-cover bg-center bg-no-repeat w-full h-full"
          style={{ backgroundImage: `url(${bgImage})` }}
        />
        <div className="min-h-[100dvh] w-full text-foreground relative z-0 overflow-x-hidden">
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
