
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useStore } from '../store';
import { Customer, DecisionMakerStatus, InterestLevel, NextAction, DecisionMakerStatusLabels, InterestLevelLabels, NextActionLabels, getInterestLevelOptions, getNextActionOptions, isUrgentAction } from '../types';
import { getCurrentPosition, calculateDistance, formatDistance } from '../utils/location';
import { draftFollowUpEmail, getGeminiDisabledReason, isGeminiConfigured } from '../services/gemini';
import useToast from '../utils/useToast';

const CheckIn: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { customers, checkIn, isLoading, activeVisit, startVisit, endVisit, consumeOverride, user } = useStore();
  const [customer, setCustomer] = useState<Customer | undefined>(undefined);
  
  // Wizard Step State: 1=Timer, 2=Details, 3=Proof
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Timer State
  const [elapsedTime, setElapsedTime] = useState(0);

  // Form State
  const [status, setStatus] = useState<DecisionMakerStatus | null>(null);
  const [interest, setInterest] = useState<InterestLevel | null>(null);
  const [action, setAction] = useState<NextAction | null>(null);
  const [notes, setNotes] = useState('');
  
  // Proof State
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  // Submitting
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  // AI Feature State
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const [isDrafting, setIsDrafting] = useState(false);
  const aiReady = isGeminiConfigured();
  const aiDisabledReason = getGeminiDisabledReason();

  // Verification State
  const [userDistance, setUserDistance] = useState<number | null>(null);
  const [isLocating, setIsLocating] = useState(true);

  // Geofence Alert State
  const [showAlert, setShowAlert] = useState(false);
  const [alertDistance, setAlertDistance] = useState(0);

  // Cancel Confirmation Modal State
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  // --- Initialization ---
  useEffect(() => {
    const found = customers.find(c => c.id === id);
    if (!found) {
        navigate('/customers');
        return;
    }
    setCustomer(found);

    // Use cached/store location for passive distance display; do not auto-prompt on page load.
    if (user.location) {
        const dist = calculateDistance(user.location, found.location);
        setUserDistance(dist);
    } else {
        setUserDistance(null);
    }
    setIsLocating(false);

  }, [id, customers, navigate, user.location]);

  // --- Active Visit Sync ---
  useEffect(() => {
      if (activeVisit) {
          if (activeVisit.customerId === id) {
              // Current customer is active
              setStep(1); // Stay on Timer step
          } else {
              // Different customer is active - Logic handled in render
          }
      }
  }, [activeVisit, id]);

  useEffect(() => {
      const searchParams = new URLSearchParams(location.search);
      const tourStep = searchParams.get('tourStep');
      if (tourStep === 'details') {
          setStep(2);
          return;
      }
      if (tourStep === 'proof') {
          setStep(3);
      }
  }, [location.search]);

  // --- Timer Logic ---
  useEffect(() => {
    let interval: any;
    if (activeVisit && activeVisit.customerId === id) {
        const updateTimer = () => {
            const now = Date.now();
            setElapsedTime(Math.floor((now - activeVisit.startTime) / 1000));
        };
        updateTimer();
        interval = setInterval(updateTimer, 1000);
    } else {
        setElapsedTime(0);
    }
    return () => clearInterval(interval);
  }, [activeVisit, id]);


  // --- Formatting Time ---
  const formatTime = (seconds: number) => {
      const h = Math.floor(seconds / 3600);
      const m = Math.floor((seconds % 3600) / 60);
      const s = seconds % 60;
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // --- Camera Logic ---
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

    const startCamera = async () => {
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ 
                video: { facingMode: 'environment' } 
            });
            setStream(mediaStream);
            setIsCameraOpen(true);
        } catch (err: any) {
            console.error("Camera error", err);
            if (err && err.name === 'NotAllowedError') {
                toast.error('Camera permission denied', 'Please allow camera access in your browser settings.');
            } else if (err && err.name === 'NotFoundError') {
                toast.error('No camera device found', 'No camera hardware detected.');
            } else {
                toast.error('Unable to access camera', 'Please allow camera permissions.');
            }
        }
    };

  useEffect(() => {
    if (isCameraOpen && videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [isCameraOpen, stream]);

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setPhotoUrl(dataUrl);
        stopCamera();
      }
    }
  };

  // --- Action Handlers ---

  const handleStartVisit = async () => {
      if (!customer) return;
      setIsStarting(true);
      try {
          const pos = await getCurrentPosition();
          startVisit(customer.id, pos);
      } catch (e: any) {
          // Improved error handling with specific messages
          const errorName = e?.name || '';
          const errorMessage = e?.message || '';
          
          if (errorName === 'NotAllowedError' || errorMessage.includes('Permission denied')) {
              toast.error('Location permission denied', 'Please enable location access in your browser settings to start a visit.');
          } else if (errorName === 'NetworkError' || errorMessage.includes('Network')) {
              toast.error('Network error', 'Unable to get location. Check your internet connection.');
          } else if (errorName === 'NotFoundError') {
              toast.error('Location device not found', 'No location service available on this device.');
          } else if (errorMessage.includes('timed out')) {
              toast.error('Location timeout', 'Location request took too long. Please try again.');
          } else {
              toast.error('Location error', 'We need your location to start the visit timer. Please try again.');
          }
      } finally {
          setIsStarting(false);
      }
  };

  const handleCheckOut = () => {
      setStep(2);
  };

  const handleDraftEmail = async () => {
      if (!customer || !interest) return;
      if (!aiReady) {
          toast.error('AI is unavailable', aiDisabledReason || undefined);
          return;
      }

      setIsDrafting(true);
      try {
          const outcomeText = `${DecisionMakerStatusLabels[status!]} - ${InterestLevelLabels[interest].label}`;
          const result = await draftFollowUpEmail(customer.name, outcomeText, notes);
          setEmailDraft(result);
      } catch (e) {
          console.error(e);
          setEmailDraft("Could not draft email.");
      } finally {
          setIsDrafting(false);
      }
  };

  const handleValidationAndSubmit = async () => {
      if (!activeVisit) return;
      
      setIsSubmitting(true);
      try {
          // 1. Get End Location
          const currentPos = await getCurrentPosition();
          
          // 2. Calculate Drift from Start Location (Place of Check In)
          const dist = calculateDistance(activeVisit.startLocation, currentPos);
          
          // 3. Buffer Check (100 meters = 0.1km)
          if (dist > 0.1) {
              setAlertDistance(dist);
              setShowAlert(true);
              setIsSubmitting(false);
              return;
          }

          // 4. If valid, proceed
          await performSubmit(currentPos);
      } catch (e) {
          const errorCode = (e as { code?: number } | null)?.code;
          if (errorCode !== 1) {
              console.error("Location validation failed", e);
          }
          toast.error('Location verification failed', 'Could not verify location for checkout. Please ensure GPS is on and try again.');
          setIsSubmitting(false);
      }
  };
  
  const handleForceSubmit = async () => {
      const success = await consumeOverride();
      if (success) {
          setShowAlert(false);
          // Pass null location or current location if available, but effectively we bypassed the check
          // Ideally we fetch location again or reuse cached if needed, but for now reuse known data logic
          let pos = customer!.location;
          try { pos = await getCurrentPosition(); } catch {}
          await performSubmit(pos);
      } else {
          toast.error('Override limit reached', 'You have used all daily geofence overrides. Please contact your administrator.');
      }
  };

  const performSubmit = async (endLocation: {lat: number, lng: number}) => {
    // Check all required fields
    if (!customer) {
        setIsSubmitting(false);
        toast.error('Missing customer', 'No customer found.');
        return;
    }
    if (!status) {
        setIsSubmitting(false);
        toast.error('Missing input', 'Please select who you met.');
        return;
    }
    if (!interest) {
        setIsSubmitting(false);
        toast.error('Missing input', 'Please select outcome/interest level.');
        return;
    }
    if (!action) {
        setIsSubmitting(false);
        toast.error('Missing input', 'Please select next action.');
        return;
    }

    try {
        await checkIn({
            customerId: customer.id,
            customerName: customer.name,
            timestamp: new Date().toISOString(),
            decisionMakerStatus: status,
            interestLevel: interest,
            nextAction: action,
            notes,
            location: endLocation,
            photoUrl: photoUrl || undefined,
            requiresUrgentAction: isUrgentAction(action),
            durationSeconds: elapsedTime
        });
        // Success
        toast.success('Visit recorded', 'Check-in completed successfully!');
        navigate('/visits');
    } catch (error) {
        console.error("Check-in failed", error);
        setIsSubmitting(false);
        toast.error('Check-in failed', 'Could not save visit. Please try again.');
    }
  };

  if (!customer) return null;

  // --- Cancel Confirmation Modal ---
  if (showCancelConfirm) {
      return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
              <div className="bg-[#1e293b] w-full max-w-sm rounded-3xl border border-yellow-500/50 p-6 shadow-2xl relative overflow-hidden text-center">
                  <div className="w-20 h-20 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-yellow-500"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                  </div>
                  
                  <h2 className="text-2xl font-bold text-strong mb-2">Cancel Check-in?</h2>
                  <p className="text-glass-muted text-sm mb-6">
                      Are you sure you want to cancel this check-in? Your visit timer and data will be discarded.
                  </p>

                  <div className="space-y-3">
                      <button 
                        onClick={() => {
                            endVisit();
                            navigate('/customers');
                        }}
                        className="w-full py-4 bg-red-600 hover:bg-red-500 rounded-xl font-bold text-on-accent shadow-lg shadow-red-500/20"
                      >
                          Yes, Cancel
                      </button>
                      
                      <button 
                        onClick={() => setShowCancelConfirm(false)}
                        className="w-full py-4 bg-glass-200 hover:bg-glass-300 rounded-xl font-bold text-strong"
                      >
                          Keep Check-in
                      </button>
                  </div>
              </div>
          </div>
      );
  }

  // --- Geofence Alert Modal ---
  if (showAlert) {
      const overridesLeft = 3 - user.dailyOverridesUsed;
      const canOverride = overridesLeft > 0;

      return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
              <div className="bg-[#1e293b] w-full max-w-sm rounded-3xl border border-red-500/50 p-6 shadow-2xl relative overflow-hidden text-center">
                  <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-500"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                  </div>
                  
                  <h2 className="text-2xl font-bold text-strong mb-2">Location Alert</h2>
                  <p className="text-glass-muted text-sm mb-6">
                      You are <strong>{formatDistance(alertDistance)}</strong> away from your check-in point. 
                      You must be within 100m to complete the visit.
                  </p>

                  <div className="bg-glass-200 rounded-xl p-4 mb-6">
                       <div className="text-xs font-bold text-glass-muted uppercase tracking-wider mb-2">Daily Tolerance Passes</div>
                       <div className="flex items-center justify-center gap-2">
                           {[1,2,3].map(i => (
                               <div key={i} className={`w-3 h-3 rounded-full ${i <= overridesLeft ? 'bg-green-500' : 'bg-red-900'}`}></div>
                           ))}
                       </div>
                       <div className="text-sm font-bold text-strong mt-2">{overridesLeft} remaining today</div>
                  </div>

                  <div className="space-y-3">
                      {canOverride ? (
                          <button 
                            onClick={handleForceSubmit}
                            className="w-full py-4 bg-red-600 hover:bg-red-500 rounded-xl font-bold text-on-accent shadow-lg shadow-red-500/20"
                          >
                              Use Pass & Submit
                          </button>
                      ) : (
                          <button 
                            disabled
                            className="w-full py-4 bg-gray-600 rounded-xl font-bold text-gray-300 cursor-not-allowed opacity-50"
                          >
                              Blocked - Contact Admin
                          </button>
                      )}
                      
                      <button 
                        onClick={() => { setShowAlert(false); setIsSubmitting(false); }}
                        className="w-full py-4 bg-glass-200 hover:bg-glass-300 rounded-xl font-bold text-strong"
                      >
                          Return & Move Closer
                      </button>
                  </div>
              </div>
          </div>
      );
  }

  // --- Step 1: Timer ---
  if (step === 1) {
      const isVisitActiveHere = activeVisit && activeVisit.customerId === customer.id;
      const isVisitActiveElsewhere = activeVisit && activeVisit.customerId !== customer.id;
      
      // Progress indicator component
      const StepIndicator = () => (
        <div className="flex items-center justify-center gap-1 mb-4">
          <div className="flex-1 h-1 bg-emerald-500 rounded-full"></div>
          <div className="text-xs font-semibold text-glass-muted uppercase tracking-wide px-3 py-1 bg-glass-100 rounded-full">Step 1 of 3</div>
          <div className="flex-1 h-1 bg-glass-300 rounded-full"></div>
        </div>
      );

      if (isVisitActiveElsewhere) {
          const activeCustomer = customers.find(c => c.id === activeVisit.customerId);
          return (
            <div className="h-[calc(100vh-100px)] flex flex-col items-center justify-center animate-in fade-in p-4">
                <div className="w-full max-w-sm  backdrop-blur-xl border border-border-glass rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-orange-500 to-transparent"></div>
                    <div className="absolute -top-10 -right-10 w-32 h-32 bg-orange-500/10 rounded-full blur-2xl"></div>
                    
                    <div className="w-20 h-20 bg-orange-500/10 rounded-full flex items-center justify-center mx-auto mb-6 relative">
                        <div className="absolute inset-0 border-2 border-orange-500/30 rounded-full animate-ping"></div>
                        <div className="absolute inset-0 border border-orange-500/50 rounded-full animate-pulse"></div>
                        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-orange-400 relative z-10">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                            <path d="M12 8v4"/>
                            <path d="M12 16h.01"/>
                        </svg>
                    </div>

                    <h2 className="text-2xl font-bold text-strong mb-2">Active Visit Detected</h2>
                    <p className="text-glass-muted mb-6 text-sm leading-relaxed">
                        You have an open visit in progress. Please complete it before starting a new one.
                    </p>

                    <div className=" rounded-xl p-4 mb-8 border border-border-glass shadow-inner">
                        <div className="text-[10px] text-glass-muted uppercase tracking-widest font-bold mb-1">Ongoing Visit At</div>
                        <div className="text-lg font-bold text-strong">
                            {activeCustomer?.name || 'Unknown Location'}
                        </div>
                        {activeCustomer && (
                             <div className="text-xs text-glass-muted mt-1">{activeCustomer.district}</div>
                        )}
                    </div>

                    <button 
                        onClick={() => navigate(`/checkin/${activeVisit.customerId}`)}
                        className="w-full py-4 bg-gradient-to-r from-orange-600 to-red-600 rounded-xl font-bold text-on-accent shadow-lg shadow-orange-600/20 hover:scale-[1.02] transition-transform flex items-center justify-center gap-3 group"
                    >
                        <span>Resume Visit</span>
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:translate-x-1 transition-transform"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                    </button>
                </div>
            </div>
          );
      }

      return (
        <div className="h-[calc(100vh-100px)] flex flex-col items-center justify-center animate-in fade-in">
            <div className="w-full max-w-md space-y-12 text-center px-4">
                <div>
                    <h1 className="text-3xl font-bold text-strong mb-2 tracking-tight">{customer.name}</h1>
                    <p className="text-glass-muted flex items-center justify-center gap-2 text-sm">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                        {customer.district}
                        {userDistance !== null && ` • ${formatDistance(userDistance)}`}
                    </p>
                </div>

                <StepIndicator />

                <div className="relative flex justify-center py-8">
                    {/* Background Glow Effects */}
                    <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full blur-3xl transition-opacity duration-1000 ${isVisitActiveHere ? 'bg-brand-500/20 opacity-100' : 'bg-blue-500/5 opacity-0'}`}></div>
                    
                    <button
                        onClick={isVisitActiveHere ? handleCheckOut : handleStartVisit}
                        disabled={isStarting}
                        data-tour="checkin-start-button"
                        className={`relative z-10 w-64 h-64 rounded-full flex flex-col items-center justify-center transition-all duration-500 border-4 backdrop-blur-sm group disabled:opacity-50 disabled:cursor-wait ${
                            isVisitActiveHere 
                            ? 'bg-gradient-to-br from-red-500/10 to-pink-600/10 border-red-500 shadow-[0_0_60px_rgba(239,68,68,0.3)] hover:shadow-[0_0_80px_rgba(239,68,68,0.4)]' 
                            : 'bg-gradient-to-br from-brand-500/10 to-blue-600/10 border-brand-500 shadow-[0_0_60px_rgba(99,102,241,0.3)] hover:shadow-[0_0_80px_rgba(99,102,241,0.4)]'
                        } hover:scale-105 active:scale-95`}
                    >
                        {/* Animated Border Ring */}
                        {isVisitActiveHere && (
                            <div className="absolute inset-[-4px] rounded-full border-2 border-red-500/50 animate-[ping_3s_cubic-bezier(0,0,0.2,1)_infinite]"></div>
                        )}

                        <div className={`mb-3 transition-colors duration-300 ${isVisitActiveHere ? 'text-red-400' : 'text-brand-400'}`}>
                            {isStarting ? (
                                <div className="w-10 h-10 border-4 border-current border-t-transparent rounded-full animate-spin"/>
                            ) : isVisitActiveHere ? (
                                <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="translate-x-1"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                            )}
                        </div>
                        
                        <div className="text-5xl font-black text-strong tracking-widest tabular-nums leading-none">
                            {isStarting ? '...' : isVisitActiveHere ? formatTime(elapsedTime) : 'GO'}
                        </div>
                        
                        <div className={`text-sm font-bold uppercase tracking-[0.2em] mt-3 transition-colors duration-300 ${isVisitActiveHere ? 'text-red-200' : 'text-brand-200'}`}>
                            {isStarting ? 'Locating...' : isVisitActiveHere ? 'Check Out' : 'Start Visit'}
                        </div>
                    </button>
                </div>

                <div className="text-glass-muted text-sm px-8">
                    {isVisitActiveHere 
                        ? <span className="text-red-300 animate-pulse">● Recording visit time in background...</span> 
                        : "Tap the button when you arrive at the customer location to begin tracking."}
                </div>

                {isVisitActiveHere && (
                    <div className="mt-8">
                        <button
                            onClick={() => setShowCancelConfirm(true)}
                            className="px-6 py-3 bg-gray-600 hover:bg-gray-700 rounded-xl font-bold text-strong transition-colors border border-gray-500 text-sm"
                        >
                            Cancel Check-in
                        </button>
                    </div>
                )}
            </div>
        </div>
      );
  }

  // --- Step 2: Details ---
  if (step === 2) {
      const StepIndicator = () => (
        <div className="flex items-center justify-center gap-1 mb-6">
          <div className="flex-1 h-1 bg-emerald-500 rounded-full"></div>
          <div className="flex-1 h-1 bg-emerald-500 rounded-full"></div>
          <div className="text-xs font-semibold text-glass-muted uppercase tracking-wide px-3 py-1 bg-glass-100 rounded-full">Step 2 of 3</div>
          <div className="flex-1 h-1 bg-glass-300 rounded-full"></div>
        </div>
      );

      return (
          <div className="max-w-xl mx-auto pb-24 animate-in slide-in-from-right duration-300">
             <StepIndicator />
             
             <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-strong">Visit Details</h2>
                <div className="text-right">
                    <div className="text-xs text-glass-muted uppercase tracking-wider mb-1">Total Time</div>
                    <div className="font-mono font-bold text-brand-400 text-xl bg-brand-500/10 px-3 py-1 rounded-lg border border-brand-500/20">
                        {formatTime(elapsedTime)}
                    </div>
                </div>
             </div>

             <div className="space-y-8" data-tour="checkin-selections">
                 {/* Stage 1 */}
                 <div>
                    <label className="block text-sm font-bold text-glass-muted mb-4 uppercase tracking-wider">
                        1. Who did you meet?
                    </label>
                    <div className="grid grid-cols-1 gap-3">
                        {[
                            {
                                id: DecisionMakerStatus.MET_DECISION_MAKER,
                                label: 'Decision Maker',
                                desc: 'Manager / Owner',
                                icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
                                color: 'emerald'
                            },
                            {
                                id: DecisionMakerStatus.MET_EMPLOYEE_ONLY,
                                label: 'Employee Only',
                                desc: 'Staff / Reception',
                                icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>,
                                color: 'blue'
                            },
                            {
                                id: DecisionMakerStatus.NO_CONTACT,
                                label: 'No Contact',
                                desc: 'Closed / Refused',
                                icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>,
                                color: 'gray'
                            }
                        ].map(opt => (
                            <button
                                key={opt.id}
                                onClick={() => { setStatus(opt.id); setInterest(null); setAction(null); }}
                                className={`flex items-center gap-4 p-4 rounded-2xl border transition-all duration-200 ${
                                    status === opt.id 
                                    ? `bg-${opt.color}-500/20 border-${opt.color}-500 text-strong shadow-[0_0_20px_rgba(0,0,0,0.3)] scale-[1.02]` 
                                    : 'bg-glass-200 border-border-glass text-glass-muted hover:bg-glass-300'
                                }`}
                            >
                                <div className={status === opt.id ? `text-${opt.color}-400` : 'text-glass-muted'}>{opt.icon}</div>
                                <div className="text-left flex-1">
                                    <div className="font-bold">{opt.label}</div>
                                    <div className="text-xs opacity-70">{opt.desc}</div>
                                </div>
                                {status === opt.id && <svg className={`text-${opt.color}-500`} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
                            </button>
                        ))}
                    </div>
                 </div>

                 {/* Stage 2 */}
                 {status && (
                    <div className="animate-in slide-in-from-bottom-2 fade-in">
                        <label className="block text-sm font-bold text-glass-muted mb-4 uppercase tracking-wider">
                            2. Outcome / Interest
                        </label>
                        <div className="grid grid-cols-1 gap-2">
                             {getInterestLevelOptions(status).map(opt => {
                                const info = InterestLevelLabels[opt];
                                return (
                                    <button
                                        key={opt}
                                        onClick={() => { setInterest(opt); setAction(null); }}
                                        className={`p-4 rounded-xl border text-sm font-bold transition-all text-left flex items-center gap-3 ${
                                            interest === opt
                                            ? `bg-${info.color}-500/20 border-${info.color}-500 text-strong shadow-lg`
                                            : 'bg-glass-200 border-border-glass text-glass-muted hover:bg-glass-300'
                                        }`}
                                    >
                                        <div className={`w-2 h-2 rounded-full bg-${info.color}-500`}></div>
                                        {info.label}
                                    </button>
                                );
                             })}
                        </div>
                    </div>
                 )}

                 {/* Stage 3 */}
                 {interest && (
                    <div className="animate-in slide-in-from-bottom-2 fade-in">
                        <label className="block text-sm font-bold text-glass-muted mb-4 uppercase tracking-wider">
                            3. Next Action
                        </label>
                        <div className="grid grid-cols-1 gap-2">
                             {getNextActionOptions(interest).map(opt => {
                                const isUrgent = isUrgentAction(opt);
                                return (
                                    <button
                                        key={opt}
                                        onClick={() => setAction(opt)}
                                        className={`p-4 rounded-xl border text-sm font-medium transition-all text-left flex items-center justify-between group ${
                                            action === opt
                                            ? `bg-brand-500/20 border-brand-500 text-on-accent shadow-lg`
                                            : 'bg-glass-200 border-border-glass text-glass-muted hover:bg-glass-300'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            {isUrgent && <span className="relative flex h-3 w-3">
                                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                                            </span>}
                                            {NextActionLabels[opt]}
                                        </div>
                                        {action === opt && <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
                                    </button>
                                );
                             })}
                        </div>
                    </div>
                 )}

                 {/* Notes */}
                 {action && (
                     <div className="animate-in slide-in-from-bottom-2 fade-in">
                        <label className="block text-sm font-bold text-glass-muted mb-4 uppercase tracking-wider">
                            Notes
                        </label>
                        <textarea
                            rows={3}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Add key discussion points..."
                            className="w-full bg-glass-200 border border-border-glass rounded-xl p-4 text-strong placeholder-glass-muted focus:ring-2 focus:ring-brand-500 focus:outline-none transition-all focus:bg-glass-300"
                        />
                        {notes.length > 5 && (
                             <button 
                                onClick={handleDraftEmail}
                                disabled={isDrafting || !aiReady}
                                className="mt-3 text-xs text-brand-400 hover:text-brand-300 flex items-center gap-2 bg-brand-500/10 px-3 py-2 rounded-lg border border-brand-500/20 transition-colors"
                                title={!aiReady ? aiDisabledReason || 'AI unavailable' : undefined}
                            >
                                {isDrafting ? <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin"/> : <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>}
                                {isDrafting ? 'Drafting...' : aiReady ? 'Draft Follow-up Email with AI' : 'AI Draft unavailable'}
                            </button>
                        )}
                        {emailDraft && (
                            <div className="mt-3 p-4 bg-brand-500/10 border border-brand-500/20 rounded-xl text-sm text-brand-100 animate-in fade-in">
                                <div className="text-[10px] uppercase font-bold text-brand-300 mb-2">AI Draft</div>
                                {emailDraft}
                            </div>
                        )}
                     </div>
                 )}

                 <button
                    disabled={!action}
                    onClick={() => setStep(3)}
                    className="w-full py-4 bg-gradient-to-r from-brand-600 to-indigo-600 rounded-xl font-bold text-on-accent text-lg shadow-lg shadow-brand-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-[1.02] active:scale-[0.98]"
                 >
                    Next: Visual Proof
                 </button>
             </div>
          </div>
      );
  }

  // --- Step 3: Proof & Submit ---
  if (step === 3) {
      const StepIndicator = () => (
        <div className="flex items-center justify-center gap-1 mb-6">
          <div className="flex-1 h-1 bg-emerald-500 rounded-full"></div>
          <div className="flex-1 h-1 bg-emerald-500 rounded-full"></div>
          <div className="flex-1 h-1 bg-emerald-500 rounded-full"></div>
          <div className="text-xs font-semibold text-glass-muted uppercase tracking-wide px-3 py-1 bg-glass-100 rounded-full">Step 3 of 3</div>
        </div>
      );

      return (
        <div className="max-w-xl mx-auto pb-24 animate-in slide-in-from-right duration-300">
            <StepIndicator />
            
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-strong">Visual Proof</h2>
            </div>
            
            <div
                data-tour="checkin-photo-capture"
                className="relative w-full aspect-[3/4] md:aspect-video rounded-3xl overflow-hidden border-2 border-dashed border-border-glass mb-8 group hover:border-brand-500/50 transition-colors"
            >
                {photoUrl ? (
                    <div className="relative w-full h-full group">
                        <img src={photoUrl} alt="Evidence" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                            <button 
                                onClick={() => setPhotoUrl(null)}
                                className="bg-red-500 text-on-accent px-6 py-3 rounded-full font-bold shadow-lg hover:scale-105 transition-transform flex items-center gap-2"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/><line x1="9" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="9" y2="15"/></svg>
                                Retake Photo
                            </button>
                        </div>
                    </div>
                ) : isCameraOpen ? (
                     <div className="relative w-full h-full bg-black">
                        <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                        <div className="absolute bottom-8 left-0 right-0 flex items-center justify-center gap-8">
                            <button onClick={stopCamera} className="p-4 bg-white/10 rounded-full backdrop-blur-md text-strong hover:bg-white/20 transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                            </button>
                            <button onClick={capturePhoto} className="w-20 h-20 bg-white rounded-full border-4 border-glass-200 shadow-xl hover:scale-105 transition-transform"></button>
                        </div>
                     </div>
                ) : (
                    <button 
                        onClick={startCamera}
                        className="w-full h-full flex flex-col items-center justify-center text-glass-muted hover:text-strong transition-colors"
                    >
                        <div className="w-20 h-20 bg-glass-300 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg">
                            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                        </div>
                        <span className="font-bold text-lg">Tap to Capture Photo</span>
                    </button>
                )}
            </div>

            <div className="flex gap-4">
                <button
                    onClick={() => setStep(2)}
                    className="flex-1 py-4 bg-glass-200 hover:bg-glass-300 rounded-xl font-bold text-strong transition-colors border border-border-glass"
                >
                    Back
                </button>
                <button
                    onClick={handleValidationAndSubmit}
                    disabled={isSubmitting}
                    data-tour="checkin-complete-visit-button"
                    className="flex-[2] py-4 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-xl font-bold text-on-accent shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-3 disabled:opacity-50 hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                    {isSubmitting ? (
                        <>
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
                            Verifying...
                        </>
                    ) : (
                        <>
                            Complete Visit
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                        </>
                    )}
                </button>
            </div>
        </div>
      );
  }

  return null;
};

export default CheckIn;
