import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Companies from "@/pages/companies";
import Applications from "@/pages/applications";
import Goals from "@/pages/goals";
import Calculator from "@/pages/calculator";
import Analytics from "@/pages/analytics";
import Resources from "@/pages/resources";
import Achievements from "@/pages/achievements";
import Layout from "@/components/layout";
import { SettingsProvider } from "@/contexts/settings-context";

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/companies" component={Companies} />
        <Route path="/applications" component={Applications} />
        <Route path="/goals" component={Goals} />
        <Route path="/calculator" component={Calculator} />
        <Route path="/analytics" component={Analytics} />
        <Route path="/achievements" component={Achievements} />
        <Route path="/resources" component={Resources} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SettingsProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </SettingsProvider>
    </QueryClientProvider>
  );
}

export default App;
