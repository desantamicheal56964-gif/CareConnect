import { useEffect, useMemo, useState } from 'react';
import { Accessibility, Droplets, MapPin, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PUNE_AREA_PRESETS } from '../lib/geo';
import type { HospitalBloodStock } from '../types';
import { Button, Card, TagBadge } from '../components/ui/Primitives';

const BLOOD_GROUPS: Array<keyof HospitalBloodStock> = ['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'];

export function DonorsPage() {
  const { hospitals, donors, registerDonor, navigate, volunteerHospitalId, setVolunteerHospitalId, pushToast } = useApp();
  const [group, setGroup] = useState<keyof HospitalBloodStock>('O+');
  const [areaFilter, setAreaFilter] = useState('All');

  const [donorName, setDonorName] = useState('');
  const [donorGroup, setDonorGroup] = useState<keyof HospitalBloodStock>('O+');
  const [donorArea, setDonorArea] = useState('Hadapsar');

  const prefilledHospital = useMemo(
    () => hospitals.find((h) => h.id === volunteerHospitalId) ?? null,
    [hospitals, volunteerHospitalId]
  );
  const [rideHospitalName, setRideHospitalName] = useState(prefilledHospital?.name ?? '');
  const [ridePickupArea, setRidePickupArea] = useState('Kondhwa');
  const [rideMobilityNote, setRideMobilityNote] = useState('Wheelchair / elderly assistance needed');
  const [rideSubmitted, setRideSubmitted] = useState(false);

  useEffect(() => {
    if (prefilledHospital) {
      setRideHospitalName(prefilledHospital.name);
      setRideSubmitted(false);
    }
  }, [prefilledHospital]);

  const matchingHospitals = useMemo(() => {
    return hospitals
      .filter((h) => h.bloodStock[group] > 0)
      .sort((a, b) => b.bloodStock[group] - a.bloodStock[group])
      .slice(0, 9);
  }, [hospitals, group]);

  const matchingDonors = useMemo(() => {
    return donors.filter(
      (d) =>
        d.bloodGroup === group &&
        (areaFilter === 'All' || d.area.toLowerCase().includes(areaFilter.toLowerCase()))
    );
  }, [donors, group, areaFilter]);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!donorName.trim()) return;
    registerDonor({
      firstName: donorName.trim(),
      bloodGroup: donorGroup,
      area: donorArea,
      available: true,
    });
    setDonorName('');
  };

  const handleRideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rideHospitalName.trim()) return;
    setRideSubmitted(true);
    pushToast({
      title: 'Volunteer Ride Request Saved',
      description: `Local volunteer help requested for ${rideHospitalName}.`,
      tone: 'care',
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-strong tracking-tight flex items-center gap-2">
            <Droplets className="w-6 h-6 text-emergency" /> Pune Community Care, Rides &amp; Blood Donors
          </h1>
          <p className="text-sm text-muted mt-0.5">
            Find volunteer blood donors, request an elderly/wheelchair volunteer ride, and check hospital blood stock.
          </p>
        </div>
        <span className="text-xs text-muted">Sample stock & local community list</span>
      </div>

      {/* Volunteer Ride Request Card (prefilled from TravelPlanner when mobility need is active) */}
      <Card highlighted={Boolean(prefilledHospital)} className="p-5 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-base text-strong flex items-center gap-2">
            <Accessibility className="w-4 h-4 text-info" /> Community Volunteer Ride Request
          </h2>
          {prefilledHospital && (
            <button
              type="button"
              onClick={() => setVolunteerHospitalId(null)}
              className="text-muted hover:text-strong underline cursor-pointer"
            >
              Clear pre-filled hospital
            </button>
          )}
        </div>
        {rideSubmitted ? (
          <div className="p-3 rounded-xl bg-care-light border border-care-border text-strong font-medium">
            Request saved for <strong>{rideHospitalName}</strong> from <strong>{ridePickupArea}</strong> ({rideMobilityNote}). Note: this is a local demo request — for urgent medical transport call 108.
          </div>
        ) : (
          <form onSubmit={handleRideSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-2.5 items-end">
            <div>
              <label className="block font-semibold text-strong mb-1">Destination Hospital</label>
              <input
                type="text"
                required
                value={rideHospitalName}
                onChange={(e) => setRideHospitalName(e.target.value)}
                placeholder="Hospital name in Pune"
                className="w-full px-3 py-2 rounded-xl bg-surfaceSoft border border-borderSoft text-strong"
              />
            </div>
            <div>
              <label className="block font-semibold text-strong mb-1">Pickup Area</label>
              <select
                value={ridePickupArea}
                onChange={(e) => setRidePickupArea(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-surfaceSoft border border-borderSoft text-strong"
              >
                {PUNE_AREA_PRESETS.map((a) => (
                  <option key={a.name} value={a.name}>{a.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-strong mb-1">Assistance Note</label>
              <input
                type="text"
                value={rideMobilityNote}
                onChange={(e) => setRideMobilityNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-surfaceSoft border border-borderSoft text-strong"
              />
            </div>
            <Button type="submit" variant="info">
              Request Volunteer Ride
            </Button>
          </form>
        )}
      </Card>

      {/* Blood Group Selector */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-strong mr-1">Blood Group:</span>
          {BLOOD_GROUPS.map((bg) => (
            <button
              key={bg}
              type="button"
              onClick={() => setGroup(bg)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                group === bg
                  ? 'bg-emergency text-on-dark'
                  : 'bg-surfaceSoft text-strong border border-borderSoft hover:bg-pageAlt'
              }`}
            >
              {bg}
            </button>
          ))}
        </div>

        <select
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value)}
          className="px-3 py-1.5 rounded-xl bg-surfaceSoft border border-borderSoft text-xs text-strong"
        >
          <option value="All">All Pune Areas</option>
          {PUNE_AREA_PRESETS.map((a) => (
            <option key={a.name} value={a.name}>{a.name}</option>
          ))}
        </select>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Hospital Blood Stock */}
        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-base font-bold text-strong">
            Hospitals with {group} Blood Units (Estimated)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {matchingHospitals.map((h) => (
              <Card key={h.id} className="p-3.5 space-y-2 text-xs">
                <div className="flex justify-between items-start gap-2">
                  <div className="font-bold text-sm text-strong">{h.name}</div>
                  <TagBadge tone="care">{h.bloodStock[group]} units</TagBadge>
                </div>
                <div className="text-muted flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-info" /> {h.area}
                </div>
                <Button size="sm" variant="secondary" className="w-full" onClick={() => navigate('detail', { hospitalId: h.id })}>
                  View Hospital & Phone
                </Button>
              </Card>
            ))}
          </div>
        </div>

        {/* Community Donors + Register */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-4 space-y-3 text-xs">
            <h2 className="font-bold text-base text-strong">Matching Pune Volunteer Donors ({matchingDonors.length})</h2>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {matchingDonors.map((d) => (
                <div key={d.id} className="p-2.5 rounded-xl bg-surfaceSoft border border-borderSoft flex items-center justify-between">
                  <div>
                    <div className="font-bold text-strong">{d.firstName}</div>
                    <div className="text-muted">{d.area} · {d.isDemo ? 'Demo' : 'Local Entry'}</div>
                  </div>
                  <TagBadge tone="emergency">{d.bloodGroup}</TagBadge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4 space-y-3 text-xs">
            <h2 className="font-bold text-base text-strong flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-care" /> Register as Volunteer Donor (Local Only)
            </h2>
            <form onSubmit={handleRegister} className="space-y-2.5">
              <input
                type="text"
                required
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="First name + Initial (e.g. Rohan P.)"
                className="w-full px-3 py-2 rounded-xl bg-surfaceSoft border border-borderSoft text-strong"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={donorGroup}
                  onChange={(e) => setDonorGroup(e.target.value as keyof HospitalBloodStock)}
                  className="px-3 py-2 rounded-xl bg-surfaceSoft border border-borderSoft text-strong"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
                <select
                  value={donorArea}
                  onChange={(e) => setDonorArea(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-surfaceSoft border border-borderSoft text-strong"
                >
                  {PUNE_AREA_PRESETS.map((a) => (
                    <option key={a.name} value={a.name}>{a.name}</option>
                  ))}
                </select>
              </div>
              <Button type="submit" variant="care" className="w-full">
                Register Locally & Earn Donor Badge
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
