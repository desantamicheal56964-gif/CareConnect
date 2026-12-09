import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Calendar, Clock, MapPin, Mic, MicOff, Navigation, PhoneOff, QrCode, RefreshCw, Video, VideoOff, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Appointment } from '../types';
import { Button, Card, Modal, TagBadge } from '../components/ui/Primitives';
import { TravelPlanner } from '../components/travel/TravelPlanner';
import { computeLeaveByTime, estimateQuickFastestRoadMinutes } from '../services/travel';

export function AppointmentsPage() {
  const { appointments, hospitals, userLocation, cancelAppointment, rescheduleAppointment, navigate } = useApp();
  const [qrAppt, setQrAppt] = useState<Appointment | null>(null);
  const [teleAppt, setTeleAppt] = useState<Appointment | null>(null);
  const [travelApptId, setTravelApptId] = useState<string | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);

  const upcoming = appointments.filter((a) => a.status === 'upcoming');
  const past = appointments.filter((a) => a.status !== 'upcoming');

  const handleQuickReschedule = (appt: Appointment) => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    rescheduleAppointment(appt.id, tomorrow, `${appt.doctorId}_${tomorrow}_2`, '10:00 AM');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-strong tracking-tight">My Visits, Beds &amp; Queue</h1>
          <p className="text-sm text-muted mt-0.5">
            See your token number, reserved seat or bed, and check-in QR pass.
          </p>
        </div>
        <Button variant="care" onClick={() => navigate('finder')}>
          Book Visit or Bed
        </Button>
      </div>

      {appointments.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <div className="text-base font-bold text-strong">No upcoming visits or bed bookings yet</div>
          <p className="text-sm text-muted max-w-md mx-auto">
            Pick a hospital in Pune to book a doctor visit, waiting chair, or hospital bed and get your check-in pass.
          </p>
          <Button variant="care" onClick={() => navigate('finder')}>
            Find a Hospital
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Upcoming */}
          <div className="space-y-3">
            <h2 className="text-base font-bold text-strong">Upcoming Visits &amp; Beds ({upcoming.length})</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {upcoming.map((appt) => {
                const isBed = appt.bookingKind === 'bed';
                const matchedHospital = hospitals.find((h) => h.id === appt.hospitalId);
                const estRoadMin = matchedHospital
                  ? estimateQuickFastestRoadMinutes(userLocation, matchedHospital)
                  : null;
                const leaveBy = estRoadMin != null ? computeLeaveByTime(appt.slotTime, estRoadMin, 15) : null;
                const showTravel = travelApptId === appt.id;
                return (
                  <Card key={appt.id} highlighted className="p-5 space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className={`text-xs font-semibold ${isBed ? 'text-info' : 'text-care'}`}>
                          {isBed ? `Bed Admission · Token #${appt.tokenNumber}` : `Token #${appt.tokenNumber}`}
                        </span>
                        <h3 className="font-bold text-base text-strong mt-0.5">{appt.hospitalName}</h3>
                        <p className="text-xs text-info font-medium">
                          {appt.doctorName} · {appt.bedType || appt.doctorSpecialty}
                        </p>
                        {appt.floorName && (
                          <p className="text-[11px] text-muted mt-0.5">{appt.floorName}</p>
                        )}
                      </div>
                      {appt.seatLabel && (
                        <TagBadge tone={isBed ? 'info' : 'care'}>
                          {isBed ? `Bed ${appt.seatLabel}` : `Seat ${appt.seatLabel}`}
                        </TagBadge>
                      )}
                    </div>

                    {/* Live Token Progress */}
                    <div className="pt-2.5 border-t border-borderSoft text-xs space-y-1.5">
                      <div className="flex justify-between font-medium text-strong">
                        <span>{isBed ? 'Bed ready for check-in' : `Now seeing: Token #${appt.nowServingToken} (est.)`}</span>
                        <span className="text-care font-semibold">Wait: ~{appt.estimatedWaitMinutes} min</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-pageAlt overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isBed ? 'bg-info' : 'bg-care'}`}
                          style={{
                            width: isBed
                              ? '90%'
                              : `${Math.min(95, Math.round((appt.nowServingToken / appt.tokenNumber) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs text-body">
                      <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-info" /> {appt.date}</span>
                      <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-info" /> {appt.slotTime}</span>
                      <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-info" /> Est. Fee: ₹{appt.fee}</span>
                      {leaveBy && (
                        <span className="font-semibold text-care tabular-nums">
                          Leave by {leaveBy.hhmm24}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-borderSoft">
                      <Button size="sm" variant={isBed ? 'info' : 'care'} onClick={() => setQrAppt(appt)}>
                        <QrCode className="w-3.5 h-3.5" /> {isBed ? 'Admission QR' : 'Check-In QR'}
                      </Button>
                      {matchedHospital && (
                        <Button
                          size="sm"
                          variant={showTravel ? 'info' : 'secondary'}
                          onClick={() => setTravelApptId(showTravel ? null : appt.id)}
                        >
                          <Navigation className="w-3.5 h-3.5" /> {showTravel ? 'Hide Route' : 'How to reach'}
                        </Button>
                      )}
                      {appt.teleconsult && (
                        <Button size="sm" variant="info" onClick={() => setTeleAppt(appt)}>
                          <Video className="w-3.5 h-3.5" /> Video Call
                        </Button>
                      )}
                      <Button size="sm" variant="secondary" onClick={() => handleQuickReschedule(appt)}>
                        <RefreshCw className="w-3.5 h-3.5" /> Move to Tomorrow
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => cancelAppointment(appt.id)}>
                        <XCircle className="w-3.5 h-3.5 text-emergency" /> Cancel
                      </Button>
                    </div>

                    {showTravel && matchedHospital && (
                      <div className="pt-2">
                        <TravelPlanner hospital={matchedHospital} appointmentTime={appt.slotTime} compact />
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Cancelled / Past */}
          {past.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-strong">Past &amp; Cancelled ({past.length})</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {past.map((appt) => (
                  <Card key={appt.id} className="p-4 opacity-80 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-strong">{appt.hospitalName}</div>
                      <div className="text-muted">{appt.doctorName} · {appt.date} {appt.slotTime}</div>
                    </div>
                    <TagBadge tone="neutral">{appt.status}</TagBadge>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* QR Check-in Modal */}
      {qrAppt && (
        <Modal
          open
          onClose={() => setQrAppt(null)}
          title={qrAppt.bookingKind === 'bed' ? 'Bed Admission QR Pass' : 'Reception Check-In QR Code'}
        >
          <div className="flex flex-col items-center text-center space-y-3 p-2">
            <QRCodeSVG
              value={JSON.stringify({
                id: qrAppt.id,
                kind: qrAppt.bookingKind || 'opd',
                token: qrAppt.tokenNumber,
                seatOrBed: qrAppt.seatLabel,
              })}
              size={180}
            />
            <div className="font-bold text-strong text-base">{qrAppt.hospitalName}</div>
            <div className="text-xs text-body">
              {qrAppt.doctorName} · {qrAppt.date} at {qrAppt.slotTime} · Token #{qrAppt.tokenNumber}
            </div>
            {qrAppt.seatLabel && (
              <TagBadge tone={qrAppt.bookingKind === 'bed' ? 'info' : 'care'}>
                {qrAppt.bookingKind === 'bed'
                  ? `Bed: ${qrAppt.seatLabel} (${qrAppt.bedType || 'Ward'})`
                  : `Seat: ${qrAppt.seatLabel}`}
              </TagBadge>
            )}
            {qrAppt.floorName && <div className="text-xs text-muted">{qrAppt.floorName}</div>}
          </div>
        </Modal>
      )}

      {/* Teleconsult Modal */}
      {teleAppt && (
        <Modal
          open
          onClose={() => setTeleAppt(null)}
          title={`Video Visit — ${teleAppt.doctorName}`}
          subtitle="Video consultation preview"
        >
          <div className="space-y-4">
            <div className="h-64 rounded-2xl bg-nav text-on-dark flex flex-col items-center justify-center gap-2 relative overflow-hidden">
              <div className="w-16 h-16 rounded-full bg-care flex items-center justify-center text-xl font-bold">
                {teleAppt.doctorName.split(' ').slice(1).map((x) => x[0]).join('')}
              </div>
              <div className="font-bold text-sm">{teleAppt.doctorName} ({teleAppt.doctorSpecialty})</div>
              <div className="text-xs text-nav-muted">Video room ready · {camOn ? 'Camera ON' : 'Camera OFF'}</div>
            </div>
            <div className="flex items-center justify-center gap-3">
              <Button size="sm" variant="secondary" onClick={() => setMicOn((v) => !v)}>
                {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4 text-emergency" />}
                <span>{micOn ? 'Mute' : 'Unmute'}</span>
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setCamOn((v) => !v)}>
                {camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4 text-emergency" />}
                <span>{camOn ? 'Stop Video' : 'Start Video'}</span>
              </Button>
              <Button size="sm" variant="emergency" onClick={() => setTeleAppt(null)}>
                <PhoneOff className="w-4 h-4" /> End Call
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
