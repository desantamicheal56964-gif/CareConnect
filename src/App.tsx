import { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { MapsHelpModal } from './components/layout/MapsHelpModal';
import { AboutArchitectureModal } from './components/layout/AboutArchitectureModal';
import { ToastContainer } from './components/ui/Primitives';
import { HospitalTourModal } from './components/tour/HospitalTourModal';
import { BookingWizardModal } from './components/booking/BookingWizard';
import { FloatingChatButton } from './components/chat/FloatingChatButton';
import { AiHealthGuide } from './components/chat/AiHealthGuide';
import { GuidedDemoOverlay } from './components/demo/GuidedDemoOverlay';

import { HomePage } from './pages/HomePage';
import { FinderPage } from './pages/FinderPage';
import { DirectoryPage } from './pages/DirectoryPage';
import { HospitalDetailPage } from './pages/HospitalDetailPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { DashboardPage } from './pages/DashboardPage';
import { EmergencyPage } from './pages/EmergencyPage';
import { WelfarePage } from './pages/WelfarePage';
import { RecordsPage } from './pages/RecordsPage';
import { DonorsPage } from './pages/DonorsPage';
import { WellnessExtrasPage } from './pages/WellnessExtrasPage';

function SwasthPuneShell() {
  const {
    page,
    hospitals,
    aboutModalOpen,
    setAboutModalOpen,
    mapsHelpOpen,
    setMapsHelpOpen,
  } = useApp();

  const [bookingTarget, setBookingTarget] = useState<{ hospitalId: string; doctorId?: string } | null>(null);

  const openBooking = (hospitalId: string, doctorId?: string) => {
    setBookingTarget({ hospitalId, doctorId });
  };

  const bookingHospital = bookingTarget
    ? hospitals.find((h) => h.id === bookingTarget.hospitalId) ?? null
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-page text-body">
      <Navbar />

      <main className="flex-1">
        {page === 'home' && <HomePage onOpenBooking={openBooking} />}
        {page === 'finder' && <FinderPage onOpenBooking={openBooking} />}
        {page === 'directory' && <DirectoryPage onOpenBooking={openBooking} />}
        {page === 'detail' && <HospitalDetailPage onOpenBooking={openBooking} />}
        {page === 'guide' && <AiHealthGuide />}
        {page === 'appointments' && <AppointmentsPage />}
        {page === 'dashboard' && <DashboardPage onOpenBooking={openBooking} />}
        {page === 'emergency' && <EmergencyPage />}
        {page === 'welfare' && <WelfarePage />}
        {page === 'records' && <RecordsPage />}
        {page === 'donors' && <DonorsPage />}
        {page === 'wellness' && <WellnessExtrasPage />}
      </main>

      <Footer />
      <MobileBottomNav />
      <FloatingChatButton />
      <GuidedDemoOverlay />
      <ToastContainer />
      <HospitalTourModal />

      {bookingHospital && (
        <BookingWizardModal
          hospital={bookingHospital}
          initialDoctorId={bookingTarget?.doctorId}
          onClose={() => setBookingTarget(null)}
        />
      )}

      <AboutArchitectureModal open={aboutModalOpen} onClose={() => setAboutModalOpen(false)} />
      <MapsHelpModal open={mapsHelpOpen} onClose={() => setMapsHelpOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <SwasthPuneShell />
    </AppProvider>
  );
}
