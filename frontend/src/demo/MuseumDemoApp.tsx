import { LanguageContext, useVisitorText, readLanguage, type VisitorLanguage } from './visitorLanguage';
import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Landmark, Lock, MapPin, Menu, Phone, Ticket, X } from 'lucide-react';
import { GlobalChatbotWidget } from './GlobalChatbotWidget';
import { HomePage } from './pages/HomePage';
import { VISITOR_ROUTES, type VisitorPageId } from './pages/visitorTypes';
import { ARTIFACTS_COLLECTION, VME_INFO, type MuseumArtifact } from './vmeData';

const AntiquesPage = lazy(() =>
  import('./pages/AntiquesPage').then((m) => ({ default: m.AntiquesPage }))
);
const ArchitectureGardenPage = lazy(() =>
  import('./pages/ArchitectureGardenPage').then((m) => ({ default: m.ArchitectureGardenPage }))
);
const ArtifactDetailPage = lazy(() =>
  import('./pages/ArtifactDetailPage').then((m) => ({ default: m.ArtifactDetailPage }))
);
const ArtifactLookupPage = lazy(() =>
  import('./pages/ArtifactLookupPage').then((m) => ({ default: m.ArtifactLookupPage }))
);
const BookingPage = lazy(() =>
  import('./pages/BookingPage').then((m) => ({ default: m.BookingPage }))
);
const BronzeDrumBuildingPage = lazy(() =>
  import('./pages/BronzeDrumBuildingPage').then((m) => ({ default: m.BronzeDrumBuildingPage }))
);
const CollectionPage = lazy(() =>
  import('./pages/CollectionPage').then((m) => ({ default: m.CollectionPage }))
);
const ExhibitionPage = lazy(() =>
  import('./pages/ExhibitionPage').then((m) => ({ default: m.ExhibitionPage }))
);
const KiteBuildingArtifactsPage = lazy(() =>
  import('./pages/KiteBuildingArtifactsPage').then((m) => ({
    default: m.KiteBuildingArtifactsPage,
  }))
);
const KnowledgeGraphPage = lazy(() =>
  import('./pages/KnowledgeGraphPage').then((m) => ({ default: m.KnowledgeGraphPage }))
);
const VisitInfoPage = lazy(() =>
  import('./pages/VisitInfoPage').then((m) => ({ default: m.VisitInfoPage }))
);

function SubpageFallback() {
  const t = useVisitorText();
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 flex items-center justify-center">
      <div className="flex items-center gap-3 rounded-xl border border-[#E4E4E7] bg-white px-5 py-3 shadow-xs">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#E4E4E7] border-t-[#78350F]" />
        <span className="text-sm text-[#475569]">{t("Đang tải nội dung trang...")}</span>
      </div>
    </div>
  );
}

function resolveVisitorRouteFromHash(): {
  page: VisitorPageId;
  artifactId: string | null;
  graphNodeId: string | null;
} {
  if (typeof window === 'undefined') {
    return { page: 'home', artifactId: null, graphNodeId: null };
  }
  const rawHash = window.location.hash.replace(/^#/, '');
  const [hashPath, hashQuery = ''] = rawHash.split('?');

  if (
    window.location.pathname.startsWith('/knowledge-graph') ||
    hashPath.startsWith('/knowledge-graph')
  ) {
    const params = new URLSearchParams(hashQuery || window.location.search);
    return {
      page: 'knowledge-graph',
      artifactId: null,
      graphNodeId: params.get('node'),
    };
  }

  if (hashPath.startsWith('/hien-vat/')) {
    const id = hashPath.slice('/hien-vat/'.length).replace(/\/+$/, '');
    if (ARTIFACTS_COLLECTION.some((a) => a.id === id)) {
      return { page: 'hien-vat', artifactId: id, graphNodeId: null };
    }
    return { page: 'suu-tap', artifactId: null, graphNodeId: null };
  }
  const matched = VISITOR_ROUTES.find((r) => {
    const cleanTarget = r.hash.replace(/^#/, '');
    return hashPath === cleanTarget || (r.id !== 'home' && hashPath.startsWith(cleanTarget));
  });
  return { page: matched?.id ?? 'home', artifactId: null, graphNodeId: null };
}

const HEADER_NAV_IDS: VisitorPageId[] = [
  'home',
  'trung-bay',
  'suu-tap',
  'co-vat',
  'tra-cuu-co-vat',
  'knowledge-graph',
  'tham-quan',
];

interface MuseumDemoAppProps {
  onOpenAdmin: () => void;
}

export function MuseumDemoApp({ onOpenAdmin }: MuseumDemoAppProps) {
  const [activeLang, setActiveLang] = useState<VisitorLanguage>(readLanguage);
  useEffect(() => {
    const previousLang = document.documentElement.lang;
    document.documentElement.lang = activeLang.toLowerCase();
    try { localStorage.setItem('vme-visitor-language', activeLang); } catch { /* Storage may be unavailable. */ }
    return () => { document.documentElement.lang = previousLang; };
  }, [activeLang]);
  return (
    <LanguageContext.Provider value={activeLang}>
      <VisitorSite onOpenAdmin={onOpenAdmin} activeLang={activeLang} setActiveLang={setActiveLang} />
    </LanguageContext.Provider>
  );
}

function VisitorSite({ onOpenAdmin, activeLang, setActiveLang }: MuseumDemoAppProps & {
  activeLang: VisitorLanguage;
  setActiveLang: (language: VisitorLanguage) => void;
}) {
  const t = useVisitorText();
  const [routeState, setRouteState] = useState(resolveVisitorRouteFromHash);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Global Multimodal Chatbot state — persists across every subpage
  const [chatbotOpen, setChatbotOpen] = useState(false);
  const [chatbotArtifact, setChatbotArtifact] = useState<MuseumArtifact | null>(null);

  useEffect(() => {
    const syncFromUrl = () => {
      if (
        window.location.pathname.startsWith('/admin') ||
        window.location.hash.startsWith('#/admin')
      ) {
        return;
      }
      setRouteState(resolveVisitorRouteFromHash());
    };
    window.addEventListener('hashchange', syncFromUrl);
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncFromUrl);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, []);

  const activePage = routeState.page;
  const activeArtifact =
    activePage === 'hien-vat'
      ? ARTIFACTS_COLLECTION.find((a) => a.id === routeState.artifactId) ?? ARTIFACTS_COLLECTION[0]
      : null;

  const currentRouteMeta =
    VISITOR_ROUTES.find((r) => r.id === activePage) ?? VISITOR_ROUTES[0];
  const currentPageLabel = t(activeArtifact ? activeArtifact.name : currentRouteMeta.pageTitle);

  useEffect(() => {
    document.title = `${currentPageLabel} — ${t(VME_INFO.brand)}`;
  }, [currentPageLabel, t]);

  const navigateToPage = useCallback((page: VisitorPageId) => {
    const target = VISITOR_ROUTES.find((r) => r.id === page) ?? VISITOR_ROUTES[0];
    window.location.hash = target.hash;
    setRouteState({ page: target.id, artifactId: null, graphNodeId: null });
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const navigateToArtifact = useCallback((artifact: MuseumArtifact) => {
    window.location.hash = `#/hien-vat/${artifact.id}`;
    setRouteState({ page: 'hien-vat', artifactId: artifact.id, graphNodeId: null });
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const navigateToKnowledgeGraph = useCallback((nodeId?: string) => {
    window.location.hash = nodeId
      ? `#/knowledge-graph?node=${encodeURIComponent(nodeId)}`
      : '#/knowledge-graph';
    setRouteState({ page: 'knowledge-graph', artifactId: null, graphNodeId: nodeId ?? null });
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleAskChatbotAboutArtifact = useCallback((artifact: MuseumArtifact) => {
    setChatbotArtifact(artifact);
    setChatbotOpen(true);
  }, []);

  const handleOpenChatbotFromGraph = useCallback((artifact: MuseumArtifact | null) => {
    setChatbotArtifact(artifact);
    setChatbotOpen(true);
  }, []);

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#09090B] flex flex-col selection:bg-[#18181B] selection:text-white">
      {/* Persistent Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-[#FAFAFA]/94 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 sm:h-20 items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigateToPage('home')}
              className="flex items-center gap-3 min-w-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B] rounded-lg p-1"
            >
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#18181B] text-white shadow-xs">
                <Landmark className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block font-serif text-base sm:text-lg font-semibold tracking-tight text-[#09090B] truncate">
                  {t(VME_INFO.brand)}
                </span>
                <span className="block font-mono text-[10px] uppercase tracking-widest text-[#78350F]">
                  {VME_INFO.shortCode}
                </span>
              </span>
            </button>

            <nav aria-label={t("Điều hướng chính")} className="hidden lg:flex items-center gap-4 xl:gap-5">
              {HEADER_NAV_IDS.map((id) => {
                const route = VISITOR_ROUTES.find((r) => r.id === id)!;
                const active =
                  activePage === route.id ||
                  (route.id === 'suu-tap' && activePage === 'hien-vat') ||
                  (route.id === 'trung-bay' &&
                    (activePage === 'hien-vat-toa-canh-dieu' ||
                      activePage === 'toa-trong-dong' ||
                      activePage === 'vuon-kien-truc'));
                return (
                  <button
                    key={route.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => navigateToPage(route.id)}
                    className={`relative py-2 text-sm transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B] rounded ${
                      active
                        ? 'font-semibold text-[#09090B]'
                        : 'font-medium text-[#475569] hover:text-[#09090B]'
                    }`}
                  >
                    {t(route.label)}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#78350F]"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="ml-auto flex shrink-0 items-center gap-2">
              <div
                role="group"
                aria-label={t("Ngôn ngữ trưng bày")}
                className="inline-flex items-center rounded-lg border border-[#E4E4E7] bg-white p-0.5 text-xs font-mono"
              >
                {(['VI', 'EN'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    aria-pressed={activeLang === lang}
                    lang={lang.toLowerCase()}
                    aria-label={lang === 'EN' ? 'English' : 'Tiếng Việt'}
                    onClick={() => setActiveLang(lang)}
                    className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer ${
                      activeLang === lang
                        ? 'bg-[#18181B] text-white font-semibold'
                        : 'text-[#475569] hover:text-[#09090B]'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => navigateToPage('dat-ve')}
                className={`hidden md:inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B] focus-visible:ring-offset-2 ${
                  activePage === 'dat-ve'
                    ? 'bg-[#78350F] text-white'
                    : 'bg-[#18181B] text-white hover:opacity-90'
                }`}
              >
                <Ticket className="w-4 h-4" aria-hidden="true" />
                {t("Đặt vé")}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? t("Đóng menu điều hướng") : t("Mở menu điều hướng")}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#E4E4E7] bg-white text-[#18181B] cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E4E4E7] bg-white px-4 py-4 space-y-1.5">
            {VISITOR_ROUTES.filter(
              (r) =>
                r.id !== 'hien-vat-toa-canh-dieu' &&
                r.id !== 'toa-trong-dong' &&
                r.id !== 'vuon-kien-truc'
            ).map((route) => {
              const active =
                activePage === route.id ||
                (route.id === 'suu-tap' && activePage === 'hien-vat') ||
                (route.id === 'trung-bay' &&
                  (activePage === 'hien-vat-toa-canh-dieu' ||
                    activePage === 'toa-trong-dong' ||
                    activePage === 'vuon-kien-truc'));
              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() => navigateToPage(route.id)}
                  className={`w-full text-left block rounded-lg px-3 py-2.5 text-sm transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#18181B] text-white font-semibold'
                      : 'text-[#18181B] font-medium hover:bg-[#F4F4F5]'
                  }`}
                >
                  {t(route.label)}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Active Visitor Subpage */}
      <main className="flex-1">
        <Suspense fallback={<SubpageFallback />}>
          {activePage === 'home' && (
            <HomePage
              onNavigate={navigateToPage}
              onSelectArtifact={navigateToArtifact}
              onOpenChatbot={() => setChatbotOpen(true)}
            />
          )}
          {activePage === 'trung-bay' && <ExhibitionPage onNavigate={navigateToPage} />}
          {activePage === 'toa-trong-dong' && (
            <BronzeDrumBuildingPage
              onNavigate={navigateToPage}
              onOpenChatbot={() => setChatbotOpen(true)}
            />
          )}
          {activePage === 'vuon-kien-truc' && (
            <ArchitectureGardenPage
              onNavigate={navigateToPage}
              onOpenChatbot={() => setChatbotOpen(true)}
            />
          )}
          {activePage === 'suu-tap' && (
            <CollectionPage
              onNavigate={navigateToPage}
              onSelectArtifact={navigateToArtifact}
            />
          )}
          {activePage === 'co-vat' && (
            <AntiquesPage
              onNavigate={navigateToPage}
              onOpenChatbot={() => setChatbotOpen(true)}
            />
          )}
          {activePage === 'hien-vat-toa-canh-dieu' && (
            <KiteBuildingArtifactsPage
              onNavigate={navigateToPage}
              onOpenChatbot={() => setChatbotOpen(true)}
            />
          )}
          {activePage === 'hien-vat' && activeArtifact && (
            <ArtifactDetailPage
              artifact={activeArtifact}
              onNavigate={navigateToPage}
              onSelectArtifact={navigateToArtifact}
              onAskChatbotAboutArtifact={handleAskChatbotAboutArtifact}
              onOpenKnowledgeGraph={navigateToKnowledgeGraph}
            />
          )}
          {activePage === 'tra-cuu-co-vat' && (
            <ArtifactLookupPage
              onNavigate={navigateToPage}
              onSelectArtifact={navigateToArtifact}
              onAskChatbotAboutArtifact={handleAskChatbotAboutArtifact}
              onOpenKnowledgeGraph={navigateToKnowledgeGraph}
            />
          )}
          {activePage === 'knowledge-graph' && (
            <KnowledgeGraphPage
              key={routeState.graphNodeId ?? 'default'}
              initialNodeParam={routeState.graphNodeId}
              onNavigate={navigateToPage}
              onSelectArtifact={navigateToArtifact}
              onOpenChatbotWithArtifact={handleOpenChatbotFromGraph}
            />
          )}
          {activePage === 'dat-ve' && <BookingPage onNavigate={navigateToPage} />}
          {activePage === 'tham-quan' && <VisitInfoPage onNavigate={navigateToPage} />}
        </Suspense>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E4E4E7] bg-[#18181B] text-zinc-300">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 text-white">
                <Landmark className="w-5 h-5 text-amber-300" aria-hidden="true" />
                <span className="font-serif text-lg font-semibold">{t(VME_INFO.brand)}</span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                {t("Cổng thông tin điện tử dành cho khách tham quan Bảo tàng Dân tộc học Việt Nam.")}
              </p>
            </div>

            <div className="space-y-2.5 text-xs sm:text-sm">
              <div className="font-semibold text-white">{t("Thông tin liên hệ Bảo tàng")}</div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span>{t(VME_INFO.address)}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span>{VME_INFO.phone}</span>
              </div>
              <div className="text-zinc-400">Email: {VME_INFO.email}</div>
            </div>

            <div className="space-y-2.5 text-xs sm:text-sm">
              <div className="font-semibold text-white">{t("Các trang chức năng")}</div>
              <div className="grid grid-cols-2 gap-2">
                {VISITOR_ROUTES.map((route) => (
                  <button
                    key={route.id}
                    type="button"
                    onClick={() => navigateToPage(route.id)}
                    className="text-left text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {t(route.label)}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="inline-flex items-center gap-1.5 text-left text-amber-300 hover:text-amber-200 transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t("Cổng Quản trị")}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 pb-12 sm:pb-0 sm:pr-52 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400">
            <span>{t("© Bảo tàng Dân tộc học Việt Nam")}</span>
            <span>{t("Thông tin tham khảo từ vme.org.vn, covatvietnam.info, petrotimes.vn & notes.vn")}</span>
          </div>
        </div>
      </footer>

      {/* Floating Visitor Support Widget (z-40) — available on every visitor page */}
      <GlobalChatbotWidget
        isOpen={chatbotOpen}
        onToggle={() => setChatbotOpen((v) => !v)}
        onClose={() => setChatbotOpen(false)}
        currentPageLabel={currentPageLabel}
        attachedArtifact={chatbotArtifact}
        onClearAttachedArtifact={() => setChatbotArtifact(null)}
        onNavigate={navigateToPage}
        onSelectArtifact={navigateToArtifact}
      />
    </div>
  );
}
