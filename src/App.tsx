import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { COMPUTER_PARTS, FlowMode, PARTS_BY_ID, PartId } from './data/computerParts';
import { Navbar } from './components/Navbar';
import { ComputerLabViewport } from './components/ComputerLabViewport';
import { ComponentCatalog } from './components/ComponentCatalog';
import { HowItWorksSection } from './components/HowItWorksSection';
import { AboutSection } from './components/AboutSection';
import { PartSoloModal } from './components/PartSoloModal';
import { OpeningLogoIntro } from './components/OpeningLogoIntro';
import { OwnerTrafficModal } from './components/OwnerTrafficModal';
import { PartWorkingsStrip } from './components/PartWorkingsStrip';
import { auth, isVerifiedOwner, signOutOwner } from './lib/firebase';
import {
  fetchPublicSiteConfig,
  PublicSiteConfig,
  recordPartView,
  recordSiteVisit,
} from './lib/trafficService';

export default function App() {
  const [selectedPart, setSelectedPart] = useState<PartId>('system');
  const [soloPartId, setSoloPartId] = useState<PartId | null>(null);
  const [explode, setExplode] = useState(0);
  const [flowMode, setFlowMode] = useState<FlowMode>('all');
  const [showGlass, setShowGlass] = useState(true);
  const [cpuCutaway, setCpuCutaway] = useState(false);
  const [tourActive, setTourActive] = useState(false);

  // Firebase Auth & Site Config state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);
  const [siteConfig, setSiteConfig] = useState<PublicSiteConfig>({
    announcement: '',
    featuredPart: 'system',
  });

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u && !isVerifiedOwner(u)) {
        void signOutOwner();
        setUser(null);
        setAuthReady(true);
        return;
      }
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load owner site notice/default part + record 1 session visit
  useEffect(() => {
    void recordSiteVisit();
    void fetchPublicSiteConfig().then((cfg) => {
      setSiteConfig(cfg);
      if (cfg.featuredPart && cfg.featuredPart !== 'system') {
        setSelectedPart(cfg.featuredPart);
        setFlowMode(PARTS_BY_ID[cfg.featuredPart].recommendedFlow);
      }
    });
  }, []);

  // Guided Tour smoothly cycles through every computer part in 3D
  useEffect(() => {
    if (!tourActive) return;

    const timer = window.setInterval(() => {
      setSelectedPart((prev) => {
        const idx = COMPUTER_PARTS.findIndex((p) => p.id === prev);
        const nextPart = COMPUTER_PARTS[(idx + 1) % COMPUTER_PARTS.length];
        setFlowMode(nextPart.recommendedFlow);
        return nextPart.id;
      });
    }, 5000);

    return () => window.clearInterval(timer);
  }, [tourActive]);

  const handleSelectPart = (id: PartId) => {
    setTourActive(false);
    setSelectedPart(id);
    if (id !== 'system') {
      void recordPartView(id, false);
    }
  };

  const handleToggleTour = () => {
    setTourActive((prev) => {
      const next = !prev;
      if (next) {
        setSelectedPart('motherboard');
        setFlowMode(PARTS_BY_ID.motherboard.recommendedFlow);
        setExplode(0.28);
        document.getElementById('lab')?.scrollIntoView({ behavior: 'smooth' });
      }
      return next;
    });
  };

  const handleInspectPart = (id: PartId) => {
    setTourActive(false);
    setSelectedPart(id);
    setFlowMode(PARTS_BY_ID[id].recommendedFlow);
    if (id === 'cpu') {
      setCpuCutaway(true);
    }
    void recordPartView(id, false);
    document.getElementById('lab')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleOpenSoloPart = (id: PartId) => {
    setTourActive(false);
    const targetId = id === 'system' ? 'cpu' : id;
    setSoloPartId(targetId);
    void recordPartView(targetId, true);
  };

  const handleSyncLabFlow = (partId: PartId, mode: FlowMode) => {
    setTourActive(false);
    setExplode(0);
    setSelectedPart(partId);
    setFlowMode(mode);
    void recordPartView(partId, false);
    document.getElementById('lab')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-100 flex flex-col">
      <OpeningLogoIntro />
      <Navbar tourActive={tourActive} onToggleTour={handleToggleTour} />

      <main className="flex-1">
        <ComputerLabViewport
          selectedPart={selectedPart}
          onSelectPart={handleSelectPart}
          onOpenSoloPart={handleOpenSoloPart}
          onOpenOwnerPanel={() => setOwnerModalOpen(true)}
          isOwner={isVerifiedOwner(user)}
          siteAnnouncement={siteConfig.announcement}
          explode={explode}
          onChangeExplode={setExplode}
          flowMode={flowMode}
          onChangeFlowMode={setFlowMode}
          showGlass={showGlass}
          onToggleGlass={() => setShowGlass((g) => !g)}
          cpuCutaway={cpuCutaway}
          onToggleCpuCutaway={() => setCpuCutaway((c) => !c)}
          tourActive={tourActive}
        />

        <PartWorkingsStrip
          selectedPart={selectedPart}
          onSelectPart={(id) => {
            handleSelectPart(id);
            setFlowMode(PARTS_BY_ID[id].recommendedFlow);
          }}
          onOpenSoloPart={handleOpenSoloPart}
        />

        <ComponentCatalog
          selectedPart={selectedPart}
          onInspectPart={handleInspectPart}
          onOpenSoloPart={handleOpenSoloPart}
        />

        <HowItWorksSection onSyncLabFlow={handleSyncLabFlow} />

        <AboutSection onOpenOwnerPanel={() => setOwnerModalOpen(true)} />
      </main>

      <PartSoloModal
        partId={soloPartId}
        onClose={() => setSoloPartId(null)}
        onChangePart={(id) => {
          setSoloPartId(id);
          void recordPartView(id, true);
        }}
      />

      <OwnerTrafficModal
        open={ownerModalOpen}
        onClose={() => setOwnerModalOpen(false)}
        authReady={authReady}
        user={user}
        siteConfig={siteConfig}
        onSiteConfigUpdated={(next) => setSiteConfig(next)}
      />
    </div>
  );
}
