import { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Armchair,
  BedDouble,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Printer,
  Share2,
  User,
  Video,
} from 'lucide-react';
import type { Appointment, Doctor, Hospital, PriorityCategory } from '../../types';
import { useApp } from '../../context/AppContext';
import { getDoctorsForHospital, getNext7Days, getSlotsForDoctorAndDate } from '../../data/doctors';
import { canReserveSeatsAtomically, createReservationWindow } from '../../lib/layout/reservation';
import { Button, Modal, TagBadge } from '../ui/Primitives';
import { HospitalTourPanel } from '../tour/HospitalTourModal';
import { TravelPlanner } from '../travel/TravelPlanner';

interface BookingWizardModalProps {
  hospital: Hospital | null;
  initialDoctorId?: string;
  initialBookingKind?: 'opd' | 'bed';
  onClose: () => void;
}

function downloadIcs(appt: Appointment) {
  const start = appt.date.replace(/-/g, '') + 'T100000';
  const end = appt.date.replace(/-/g, '') + 'T104500';
  const summary =
    appt.bookingKind === 'bed'
      ? `Hospital Bed Reserved: ${appt.seatLabel || 'Ward Bed'} (${appt.hospitalName})`
      : `Doctor Visit: ${appt.doctorName} (${appt.hospitalName})`;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SwasthPune//Appointment//EN',
    'BEGIN:VEVENT',
    `UID:${appt.id}@swasthpune.local`,
    `DTSTAMP:${start}Z`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${summary}`,
    `LOCATION:${appt.hospitalName}, ${appt.hospitalAddress}`,
    `DESCRIPTION:Token #${appt.tokenNumber} | ${appt.bookingKind === 'bed' ? 'Bed' : 'Seat'}: ${appt.seatLabel || 'General'} | Reason: ${appt.reason}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `swasthpune-${appt.id}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export function BookingWizardModal({
  hospital,
  initialDoctorId,
  initialBookingKind = 'opd',
  onClose,
}: BookingWizardModalProps) {
  const {
    appointments,
    addAppointment,
    seatReservations,
    addSeatReservation,
    healthRecords,
    pushToast,
    navigate,
  } = useApp();

  const doctors = useMemo(() => (hospital ? getDoctorsForHospital(hospital) : []), [hospital]);
  const days = useMemo(() => getNext7Days(), []);

  const [bookingKind, setBookingKind] = useState<'opd' | 'bed'>(initialBookingKind);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(
    () => doctors.find((d) => d.id === initialDoctorId) ?? doctors[0] ?? null
  );
  const [selectedDate, setSelectedDate] = useState<string>(days[0]?.date ?? '');
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [selectedSlotTime, setSelectedSlotTime] = useState<string>('');

  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [selectedSeatLabels, setSelectedSeatLabels] = useState<string[]>([]);
  const [selectedBedType, setSelectedBedType] = useState<string | undefined>(undefined);
  const [selectedFloorName, setSelectedFloorName] = useState<string | undefined>(undefined);
  const [seatPriority, setSeatPriority] = useState<PriorityCategory>('general');
  const [seatPartySize, setSeatPartySize] = useState<number>(1);

  const [patientName, setPatientName] = useState('Aarav Sharma');
  const [patientAge, setPatientAge] = useState('32');
  const [patientPhone, setPatientPhone] = useState('9822012345');
  const [reason, setReason] = useState('Consultation & fever checkup');
  const [bookingForOther, setBookingForOther] = useState(false);
  const [teleconsult, setTeleconsult] = useState(false);
  const [sharedRecordIds, setSharedRecordIds] = useState<string[]>([]);

  const [confirmedAppt, setConfirmedAppt] = useState<Appointment | null>(null);

  if (!hospital) return null;

  const activeDoctor = selectedDoctor ?? doctors[0];
  const slots = activeDoctor ? getSlotsForDoctorAndDate(activeDoctor.id, selectedDate, appointments) : [];

  const handleKindSwitch = (kind: 'opd' | 'bed') => {
    setBookingKind(kind);
    setSelectedSeatIds([]);
    setSelectedSeatLabels([]);
    setSelectedBedType(undefined);
    setSelectedFloorName(undefined);
    if (kind === 'bed' && reason === 'Consultation & fever checkup') {
      setReason('Hospital bed admission & doctor care');
    } else if (kind === 'opd' && reason === 'Hospital bed admission & doctor care') {
      setReason('Consultation & fever checkup');
    }
  };

  const handleConfirmBooking = () => {
    if (!activeDoctor || !selectedSlotId) return;

    const { from, until } = createReservationWindow(selectedDate, selectedSlotTime);
    if (
      selectedSeatIds.length > 0 &&
      !canReserveSeatsAtomically(seatReservations, hospital.id, selectedSeatIds, from, until)
    ) {
      pushToast({
        title: bookingKind === 'bed' ? 'Bed just reserved' : 'Seat just reserved',
        description: `Someone else held that ${bookingKind === 'bed' ? 'bed' : 'seat'} for this time. Please pick another.`,
        tone: 'warning',
      });
      setStep(3);
      return;
    }

    const tokenNumber = 14 + (appointments.length % 25);
    const apptId = `${bookingKind === 'bed' ? 'bed' : 'appt'}_${Date.now()}`;
    const appt: Appointment = {
      id: apptId,
      hospitalId: hospital.id,
      hospitalName: hospital.name,
      hospitalAddress: hospital.address,
      doctorId: activeDoctor.id,
      doctorName: activeDoctor.name,
      doctorSpecialty: activeDoctor.specialty,
      date: selectedDate,
      slotId: selectedSlotId,
      slotTime: selectedSlotTime,
      patientName: patientName.trim() || 'Patient',
      patientAge: Number(patientAge) || 30,
      patientPhone: patientPhone.trim() || '9822000000',
      reason: reason.trim() || (bookingKind === 'bed' ? 'Bed Admission' : 'General Consultation'),
      bookingForOther,
      teleconsult: bookingKind === 'bed' ? false : teleconsult,
      sharedRecordIds,
      seatId: selectedSeatIds[0],
      seatLabel: selectedSeatLabels.join(', ') || undefined,
      bookingKind,
      bedType: bookingKind === 'bed' ? selectedBedType || 'General Ward Bed' : undefined,
      floorName: bookingKind === 'bed' ? selectedFloorName || '1st Floor (Wards & Maternity)' : undefined,
      tokenNumber,
      nowServingToken: Math.max(1, tokenNumber - 3),
      estimatedWaitMinutes: bookingKind === 'bed' ? 5 : Math.max(5, hospital.averageOpdWaitMinutes - 4),
      fee: bookingKind === 'bed' ? activeDoctor.consultationFee * 2 : activeDoctor.consultationFee,
      status: 'upcoming',
      createdAt: new Date().toISOString(),
    };

    const res = addAppointment(appt);
    if (!res.ok) {
      pushToast({ title: 'Slot Unavailable', description: res.error, tone: 'emergency' });
      setStep(2);
      return;
    }

    if (selectedSeatIds.length > 0) {
      addSeatReservation({
        id: `sr_${Date.now()}`,
        hospitalId: hospital.id,
        seatIds: selectedSeatIds,
        seatLabels: selectedSeatLabels,
        appointmentId: apptId,
        reservedFrom: from,
        reservedUntil: until,
        priorityCategory: seatPriority,
        partySize: seatPartySize,
      });
    }

    setConfirmedAppt(appt);
    setStep(5);
    pushToast({
      title: bookingKind === 'bed' ? 'Hospital Bed Confirmed!' : 'Appointment Confirmed!',
      description:
        bookingKind === 'bed'
          ? `Bed ${appt.seatLabel || 'Assigned'} at ${hospital.name}`
          : `Token #${tokenNumber} at ${hospital.name}`,
      tone: 'care',
    });
  };

  const stepLabels =
    bookingKind === 'bed'
      ? ['1. Booking Type & Doctor', '2. Check-In Time', '3. Pick Bed', '4. Patient', '5. Bed Pass']
      : ['1. Booking Type & Doctor', '2. Date & Slot', '3. Waiting Seat', '4. Patient', '5. Confirmed'];

  return (
    <Modal
      open
      onClose={onClose}
      title={`${bookingKind === 'bed' ? 'Book a Hospital Bed' : 'Book Visit'} — ${hospital.name}`}
      subtitle={`${hospital.area} · Simple sample booking & seat/bed pass`}
      maxWidth="max-w-4xl"
    >
      <div className="space-y-5">
        {/* Progress Stepper */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {stepLabels.map((lbl, idx) => {
            const num = (idx + 1) as 1 | 2 | 3 | 4 | 5;
            const active = step === num;
            const done = step > num;
            return (
              <div
                key={lbl}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border ${
                  active
                    ? 'bg-care text-on-dark border-care'
                    : done
                    ? 'bg-care-light text-care border-care-border'
                    : 'bg-surfaceSoft text-muted border-borderSoft'
                }`}
              >
                {lbl}
              </div>
            );
          })}
        </div>

        {/* Step 1: Booking Kind (OPD Visit vs Hospital Bed) & Doctor */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleKindSwitch('opd')}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  bookingKind === 'opd'
                    ? 'border-care bg-care-light/40 shadow-sm'
                    : 'border-borderSoft bg-surface hover:bg-surfaceSoft'
                }`}
              >
                <div className={`p-2 rounded-lg ${bookingKind === 'opd' ? 'bg-care text-on-dark' : 'bg-surfaceSoft text-strong'}`}>
                  <Armchair className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-strong">OPD Doctor Visit + Seat</div>
                  <div className="text-xs text-muted mt-0.5">
                    See a doctor and reserve a waiting-hall chair before visiting.
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleKindSwitch('bed')}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  bookingKind === 'bed'
                    ? 'border-info bg-info-light/60 shadow-sm'
                    : 'border-borderSoft bg-surface hover:bg-surfaceSoft'
                }`}
              >
                <div className={`p-2 rounded-lg ${bookingKind === 'bed' ? 'bg-info text-on-dark' : 'bg-surfaceSoft text-strong'}`}>
                  <BedDouble className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-strong">Hospital Bed Booking</div>
                  <div className="text-xs text-muted mt-0.5">
                    Reserve a Ward, Maternity, ICU, or Emergency bed ({hospital.beds.generalAvailable} Ward · {hospital.beds.icuAvailable} ICU free).
                  </div>
                </div>
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-muted">
              <span>{bookingKind === 'bed' ? 'Choose admitting doctor:' : 'Choose a doctor (sample profiles):'}</span>
              <TagBadge tone="warning">Sample Schedule</TagBadge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {doctors.map((doc) => {
                const chosen = activeDoctor?.id === doc.id;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => setSelectedDoctor(doc)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      chosen ? 'border-care bg-care-light/40 shadow-sm' : 'border-borderSoft bg-surface hover:bg-surfaceSoft'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-xl bg-nav text-on-dark font-bold flex items-center justify-center shrink-0">
                        {doc.initials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-sm text-strong truncate">{doc.name}</div>
                        <div className="text-xs text-info font-medium">{doc.specialty}</div>
                        <div className="text-[11px] text-muted mt-0.5">{doc.qualifications} · {doc.yearsOfExperience} yrs exp</div>
                        <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
                          <span className="font-bold text-strong tabular-nums">₹{doc.consultationFee}</span>
                          <span className="text-muted">· {doc.demoRegNo}</span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end">
              <Button variant={bookingKind === 'bed' ? 'info' : 'care'} onClick={() => setStep(2)}>
                Continue to Date &amp; Time
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Date & Slot */}
        {step === 2 && activeDoctor && (
          <div className="space-y-4">
            <div className="text-xs text-muted">
              {bookingKind === 'bed' ? 'Bed admission check-in under' : 'Booking with'}{' '}
              <strong className="text-strong">{activeDoctor.name}</strong> ({activeDoctor.specialty})
            </div>

            {/* 7-day strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {days.map((d) => (
                <button
                  key={d.date}
                  type="button"
                  onClick={() => {
                    setSelectedDate(d.date);
                    setSelectedSlotId('');
                  }}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold shrink-0 cursor-pointer ${
                    selectedDate === d.date
                      ? 'bg-nav text-on-dark border-nav-border'
                      : 'bg-surfaceSoft text-strong border-borderSoft hover:bg-pageAlt'
                  }`}
                >
                  <div>{d.label}</div>
                  <div className="text-[10px] opacity-80">{d.dayShort}</div>
                </button>
              ))}
            </div>

            {/* Slots by Period */}
            {(['Morning', 'Afternoon', 'Evening'] as const).map((period) => {
              const group = slots.filter((s) => s.period === period);
              return (
                <div key={period} className="space-y-1.5">
                  <div className="text-xs font-bold text-strong">{period}</div>
                  <div className="flex flex-wrap gap-2">
                    {group.map((slot) => {
                      const disabled = slot.status !== 'available';
                      const chosen = selectedSlotId === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            setSelectedSlotId(slot.id);
                            setSelectedSlotTime(slot.time);
                          }}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                            disabled
                              ? 'bg-pageAlt text-muted border-borderSoft line-through opacity-60 cursor-not-allowed'
                              : chosen
                              ? 'bg-care text-on-dark border-care cursor-pointer'
                              : 'bg-surface text-strong border-borderSoft hover:border-care cursor-pointer'
                          }`}
                        >
                          {slot.time}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            <div className="flex justify-between pt-2">
              <Button variant="secondary" onClick={() => setStep(1)}>Back</Button>
              <Button variant={bookingKind === 'bed' ? 'info' : 'care'} disabled={!selectedSlotId} onClick={() => setStep(3)}>
                {bookingKind === 'bed' ? 'Choose Hospital Bed' : 'Choose Waiting Seat (Optional)'}
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Seat OR Bed Selection */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="p-3 rounded-xl bg-info-light border border-borderSoft flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-strong font-medium">
                {bookingKind === 'bed' ? (
                  <>
                    <BedDouble className="w-4 h-4 text-info" />
                    <span>
                      Tap any green hospital bed with a pillow for check-in at <strong>{selectedSlotTime}</strong>, or click <strong>Assign Best Bed</strong>.
                    </span>
                  </>
                ) : (
                  <>
                    <Armchair className="w-4 h-4 text-info" />
                    <span>
                      Optional: Pick a waiting chair for <strong>{selectedSlotTime}</strong>.
                    </span>
                  </>
                )}
              </div>
              {selectedSeatLabels.length > 0 && (
                <TagBadge tone={bookingKind === 'bed' ? 'info' : 'care'}>
                  {bookingKind === 'bed' ? 'Bed' : 'Seat'}: {selectedSeatLabels.join(', ')}
                </TagBadge>
              )}
            </div>

            <HospitalTourPanel
              hospital={hospital}
              selectionMode={bookingKind === 'bed' ? 'bed-only' : 'seat-only'}
              initialFloorLevel={bookingKind === 'bed' ? 1 : 0}
              selectedSeatIds={selectedSeatIds}
              onSeatsConfirmed={(ids, labels, prio, size, meta) => {
                setSelectedSeatIds(ids);
                setSelectedSeatLabels(labels);
                setSeatPriority(prio);
                setSeatPartySize(size);
                if (meta?.bedType) setSelectedBedType(meta.bedType);
                if (meta?.floorName) setSelectedFloorName(meta.floorName);
              }}
            />

            <div className="flex flex-wrap justify-between gap-2 pt-2">
              <Button variant="secondary" onClick={() => setStep(2)}>Back</Button>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSelectedSeatIds([]);
                    setSelectedSeatLabels([]);
                    setStep(4);
                  }}
                >
                  {bookingKind === 'bed' ? 'Assign at Reception Instead' : 'Skip Seat'}
                </Button>
                <Button variant={bookingKind === 'bed' ? 'info' : 'care'} onClick={() => setStep(4)}>
                  {selectedSeatLabels.length > 0
                    ? `Keep ${bookingKind === 'bed' ? 'Bed' : 'Seat'} (${selectedSeatLabels.join(', ')}) & Continue`
                    : 'Continue to Patient Details'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Patient Details */}
        {step === 4 && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap gap-3">
              <label className="inline-flex items-center gap-2 font-medium text-strong cursor-pointer">
                <input
                  type="checkbox"
                  checked={bookingForOther}
                  onChange={(e) => setBookingForOther(e.target.checked)}
                  className="accent-care"
                />
                Booking for a family member / elderly parent
              </label>
              {bookingKind === 'opd' && activeDoctor?.teleconsultEligible && (
                <label className="inline-flex items-center gap-2 font-medium text-info cursor-pointer">
                  <input
                    type="checkbox"
                    checked={teleconsult}
                    onChange={(e) => setTeleconsult(e.target.checked)}
                    className="accent-info"
                  />
                  <Video className="w-3.5 h-3.5" /> Video call instead of visiting in person
                </label>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-strong mb-1">Patient Full Name</label>
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surfaceSoft border border-borderSoft text-strong"
                />
              </div>
              <div>
                <label className="block font-semibold text-strong mb-1">Age</label>
                <input
                  type="number"
                  value={patientAge}
                  onChange={(e) => setPatientAge(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surfaceSoft border border-borderSoft text-strong"
                />
              </div>
              <div>
                <label className="block font-semibold text-strong mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surfaceSoft border border-borderSoft text-strong"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-strong mb-1">
                {bookingKind === 'bed' ? 'Admission Reason / Ward Notes' : 'Symptoms / Visit Reason'}
              </label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-surfaceSoft border border-borderSoft text-strong"
              />
            </div>

            {healthRecords.length > 0 && (
              <div className="p-3 rounded-xl bg-surfaceSoft border border-borderSoft space-y-1.5">
                <div className="font-semibold text-strong">Share Records from Health Vault:</div>
                <div className="flex flex-wrap gap-2">
                  {healthRecords.map((rec) => {
                    const checked = sharedRecordIds.includes(rec.id);
                    return (
                      <label key={rec.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface border border-borderSoft cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSharedRecordIds((prev) =>
                              checked ? prev.filter((id) => id !== rec.id) : [...prev, rec.id]
                            )
                          }
                        />
                        <span>{rec.title}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-between pt-2">
              <Button variant="secondary" onClick={() => setStep(3)}>Back</Button>
              <Button variant={bookingKind === 'bed' ? 'info' : 'care'} onClick={handleConfirmBooking}>
                {bookingKind === 'bed' ? 'Confirm Bed & Get Admission QR' : 'Confirm Visit & Get QR'}
              </Button>
            </div>
          </div>
        )}

        {/* Step 5: Confirmation */}
        {step === 5 && confirmedAppt && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-care-light border border-care-border flex flex-col sm:flex-row items-center gap-5">
              <div className="p-3 bg-surface rounded-xl border border-borderSoft shrink-0">
                <QRCodeSVG
                  value={JSON.stringify({
                    id: confirmedAppt.id,
                    kind: confirmedAppt.bookingKind || 'opd',
                    token: confirmedAppt.tokenNumber,
                    hospital: confirmedAppt.hospitalName,
                    seatOrBed: confirmedAppt.seatLabel || 'General',
                  })}
                  size={112}
                />
              </div>
              <div className="space-y-1.5 text-xs flex-1">
                <div className="flex items-center gap-2 text-care font-bold text-base">
                  <CheckCircle2 className="w-5 h-5" />{' '}
                  {confirmedAppt.bookingKind === 'bed' ? 'Hospital Bed Confirmed!' : 'Visit Confirmed!'}
                </div>
                <div className="text-strong font-bold text-sm">{confirmedAppt.hospitalName}</div>
                <div className="text-body">
                  {confirmedAppt.doctorName} ({confirmedAppt.doctorSpecialty})
                </div>
                <div className="flex flex-wrap gap-3 text-strong font-semibold pt-1">
                  <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-care" /> {confirmedAppt.date}</span>
                  <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-care" /> {confirmedAppt.slotTime}</span>
                  <span className="inline-flex items-center gap-1"><User className="w-3.5 h-3.5 text-care" /> Token #{confirmedAppt.tokenNumber}</span>
                </div>
                {confirmedAppt.seatLabel && (
                  <div className="pt-1 flex flex-wrap gap-2">
                    <TagBadge tone={confirmedAppt.bookingKind === 'bed' ? 'info' : 'care'}>
                      {confirmedAppt.bookingKind === 'bed'
                        ? `Bed: ${confirmedAppt.seatLabel} (${confirmedAppt.bedType || 'Ward'})`
                        : `Reserved Seat: ${confirmedAppt.seatLabel}`}
                    </TagBadge>
                    {confirmedAppt.floorName && (
                      <TagBadge tone="neutral">{confirmedAppt.floorName}</TagBadge>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => downloadIcs(confirmedAppt)}>
                  <Download className="w-3.5 h-3.5" /> Add to Calendar (.ics)
                </Button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `SwasthPune ${confirmedAppt.bookingKind === 'bed' ? 'Bed' : 'Visit'} Confirmed: ${confirmedAppt.hospitalName} on ${confirmedAppt.date} at ${confirmedAppt.slotTime}. ${confirmedAppt.seatLabel ? `Bed/Seat: ${confirmedAppt.seatLabel}. ` : ''}Token #${confirmedAppt.tokenNumber}.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-borderSoft text-xs font-semibold text-strong hover:bg-pageAlt"
                >
                  <Share2 className="w-3.5 h-3.5 text-care" /> Share on WhatsApp
                </a>
                <Button size="sm" variant="secondary" onClick={() => window.print()}>
                  <Printer className="w-3.5 h-3.5" /> Print Slip
                </Button>
              </div>
              <Button
                variant="care"
                onClick={() => {
                  onClose();
                  navigate('appointments');
                }}
              >
                View My Visits &amp; Beds
              </Button>
            </div>

            <TravelPlanner hospital={hospital} appointmentTime={confirmedAppt.slotTime} compact />
          </div>
        )}
      </div>
    </Modal>
  );
}

