import { Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { CookieConsent } from '@/components/CookieConsent';
import { Seo } from '@/components/Seo';
import { GamiNav } from '@/components/gami/GamiNav';
import { Providers } from '@/components/Providers';
import { AdminPage } from '@/pages/AdminPage';
import { AboutPage } from '@/pages/AboutPage';
import { AgentsPage } from '@/pages/AgentsPage';
import { AuthCallbackPage } from '@/pages/AuthCallbackPage';
import { AuthPage } from '@/pages/AuthPage';
import { BasePage } from '@/pages/BasePage';
import { FoundationPage } from '@/pages/FoundationPage';
import { GetAppPage } from '@/pages/GetAppPage';
import { DocsPage } from '@/pages/developers/DocsPage';
import { McpClientPage } from '@/pages/developers/McpClientPage';
import { McpServerPage } from '@/pages/developers/McpServerPage';
import { HomePage } from '@/pages/HomePage';
import { LegalLayout } from '@/pages/legal/LegalLayout';
import { PrivacyPage } from '@/pages/legal/PrivacyPage';
import { TermsPage } from '@/pages/legal/TermsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { NovaChatPage } from '@/pages/NovaChatPage';
import { RaisePage } from '@/pages/RaisePage';
import { PartnersPage } from '@/pages/PartnersPage';
import { QuestsPage } from '@/pages/QuestsPage';
import { SettlementPage } from '@/pages/SettlementPage';
import { StatusPage } from '@/pages/StatusPage';
import { WaitlistLivePage } from '@/pages/WaitlistLivePage';
import { WaitlistPage } from '@/pages/WaitlistPage';
import { WalletGuidePage } from '@/pages/WalletGuidePage';
import { WalletPage } from '@/pages/WalletPage';

function AppShell() {
  const { pathname } = useLocation();
  const isFoundation = pathname === '/foundation';

  return (
    <div
      className={
        isFoundation
          ? 'min-h-screen bg-[#F4F6FB] font-sans text-[#16141F] selection:bg-[#5B2FE0]/25'
          : 'hexagon-bg min-h-screen font-sans text-white selection:bg-gami-accent selection:text-white'
      }
    >
      <Seo />
      {!isFoundation ? <GamiNav /> : null}
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/foundation" element={<FoundationPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/agents" element={<AgentsPage />} />
          <Route path="/app" element={<WalletPage />} />
          <Route path="/get-app" element={<GetAppPage />} />
          <Route path="/app/wallet" element={<Navigate to="/wallet" replace />} />
          <Route path="/developers/docs" element={<DocsPage />} />
          <Route path="/developers/mcp-client" element={<McpClientPage />} />
          <Route path="/developers/mcp-server" element={<McpServerPage />} />
          <Route path="/developers/sdk" element={<Navigate to="/developers/mcp-client" replace />} />
          <Route path="/developers/api" element={<Navigate to="/developers/mcp-server" replace />} />
          <Route path="/partners" element={<PartnersPage />} />
          <Route path="/settlement" element={<SettlementPage />} />
          <Route path="/base" element={<BasePage />} />
          <Route path="/status" element={<StatusPage />} />
          <Route path="/raise" element={<RaisePage />} />
          <Route path="/waitlist" element={<WaitlistPage />} />
          <Route path="/waitlist/live" element={<WaitlistLivePage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/callback" element={<AuthCallbackPage />} />
          <Route path="/wallet" element={<WalletPage />} />
          <Route path="/wallet/guide" element={<WalletGuidePage />} />
          <Route path="/quests" element={<QuestsPage />} />
          <Route path="/nova" element={<NovaChatPage />} />
          <Route path="/legal" element={<LegalLayout />}>
            <Route path="terms" element={<TermsPage />} />
            <Route path="privacy" element={<PrivacyPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <CookieConsent />
    </div>
  );
}

export default function App() {
  return (
    <Providers>
      <AppShell />
    </Providers>
  );
}
