import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TourGuideClient } from '@sjmc11/tourguidejs/src/Tour';
import type { TourGuideStep } from '@sjmc11/tourguidejs/src/types/TourGuideStep';
import '@sjmc11/tourguidejs/dist/css/tour.min.css';
import { useStore } from '../store';

// Mobile-responsive styling for tour dialog
const tourDialogStyles = `
  /* Tour Dialog Responsive Styles */
  .tour-guide__dialog {
    padding: 1rem !important;
  }

  /* Mobile: Small screens */
  @media (max-width: 640px) {
    .tour-guide__dialog {
      padding: 0.75rem !important;
      left: 0.5rem !important;
      right: 0.5rem !important;
      max-width: none !important;
      width: calc(100vw - 1rem) !important;
    }

    .tour-guide__title {
      font-size: 1rem !important;
      margin-bottom: 0.75rem !important;
    }

    .tour-guide__content {
      font-size: 0.875rem !important;
      line-height: 1.4 !important;
      margin-bottom: 1rem !important;
    }

    .tour-guide__buttons {
      gap: 0.5rem !important;
      flex-wrap: wrap !important;
    }

    .tour-guide__buttons button {
      flex: 1 !important;
      min-height: 2.5rem !important;
      font-size: 0.875rem !important;
      padding: 0.5rem !important;
    }

    .tour-guide__step-number {
      font-size: 0.75rem !important;
    }

    .tour-guide__progress {
      height: 2px !important;
    }
  }

  /* Tablet: Medium screens */
  @media (min-width: 641px) and (max-width: 1024px) {
    .tour-guide__dialog {
      padding: 1rem !important;
      max-width: 380px !important;
    }

    .tour-guide__title {
      font-size: 1.125rem !important;
    }

    .tour-guide__content {
      font-size: 0.95rem !important;
    }
  }

  /* Desktop: Large screens */
  @media (min-width: 1025px) {
    .tour-guide__dialog {
      padding: 1.25rem !important;
      max-width: 440px !important;
    }
  }

  /* General responsive adjustments */
  .tour-guide__dot {
    width: 8px !important;
    height: 8px !important;
    margin: 0 3px !important;
  }

  .tour-guide__close-btn {
    width: 24px !important;
    height: 24px !important;
    font-size: 18px !important;
  }

  /* Hide step dots */
  .tg-dialog-dots {
    display: none !important;
  }

  .tour-guide__dot {
    display: none !important;
  }

  /* RTL adjustments for Arabic */
  [dir="rtl"] .tour-guide__dialog {
    direction: rtl !important;
    text-align: right !important;
  }

  [dir="rtl"] .tour-guide__buttons {
    flex-direction: row-reverse !important;
  }
`;

// Inject styles into the document
if (typeof document !== 'undefined') {
  const styleElement = document.createElement('style');
  styleElement.textContent = tourDialogStyles;
  document.head.appendChild(styleElement);
}

const TOUR_STATUS_KEY = 'salespro_journey_tour_status';
const LEGACY_TOUR_SKIP_KEY = 'salespro_skipped_tour';

type JourneyStep = {
  id: string;
  title: string;
  content: string;
  audioFile: string;
  selector: string;
  route?: string;
  fallbackSelector?: string;
};

type MutableGuideStep = {
  target: string | Element | null;
};

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });

const findVisibleElement = (selector: string): HTMLElement | null => {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(selector));
  return (
    nodes.find((node) => {
      const style = window.getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      const opacity = parseFloat(style.opacity);
      return (
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        opacity > 0 &&
        rect.width > 0 &&
        rect.height > 0
      );
    }) ?? null
  );
};

const waitForVisibleElement = async (
  selector: string,
  timeoutMs = 5000
): Promise<HTMLElement | null> => {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const element = findVisibleElement(selector);
    if (element) return element;
    await sleep(100); // Check more frequently
  }
  console.warn(`[Tour] Timeout waiting for element: ${selector}`);
  return null;
};

const buildJourneySteps = (customerId: string | null): JourneyStep[] => {
  const checkInBase = customerId ? `/checkin/${customerId}` : '/customers';
  const checkInDetails = customerId ? `/checkin/${customerId}?tourStep=details` : '/customers';
  const checkInProof = customerId ? `/checkin/${customerId}?tourStep=proof` : '/customers';
  const callBase = customerId ? `/calls/${customerId}` : '/customers';

  return [
    {
      id: 'g1-customers-page',
      title: 'بدء الزيارات',
      content:
      'نبدأ من صفحة العملاء. هنا تبحث عن العميل المناسب وتبدأ الزيارة اليومية خطوة بخطوة.',
      audioFile:
      '/audio/g1-customers-page.mp3',
      selector: '[data-tour="customers-page"]',
      route: '/customers',
    },
    {
      id: 'g1-customer-card',
      title: 'بطاقة العميل',
      content:
      'هذه بطاقة العميل وفيها الاسم والموقع والتصنيف. منها تتخذ قرار الزيارة أو الاتصال بسرعة.',
      audioFile:
      '/audio/g1-customer-card.mp3',
      selector: '[data-tour="customer-card"]',
      route: '/customers',
    },
    {
      id: 'g1-checkin-button',
      title: 'زر تسجيل الزيارة',
      content:
      'اضغط زر تسجيل الزيارة لفتح شاشة تسجيل الدخول للعميل وبدء متابعة زمن الزيارة.',
      audioFile:
      '/audio/g1-checkin-button.mp3',
      selector: '[data-tour="customer-checkin-button"]',
      route: '/customers',
    },
    {
      id: 'g1-start-visit',
      title: 'بدء الزيارة',
      content:
      'هنا يبدأ العداد الفعلي. عند الوصول للعميل اضغط البدء لتوثيق وقت الزيارة.',
      audioFile:
      '/audio/g1-start-visit.mp3',
      selector: '[data-tour="checkin-start-button"]',
      route: checkInBase,
    },
    {
      id: 'g1-checkout',
      title: 'تسجيل الخروج من الزيارة',
      content:
      'بعد بدء الزيارة يتحول نفس الزر إلى تسجيل خروج. استخدمه للانتقال إلى مرحلة إدخال النتائج.',
      audioFile:
      '/audio/g1-checkout.mp3',
      selector: '[data-tour="checkin-start-button"]',
      route: checkInBase,
    },
    {
      id: 'g1-selections',
      title: 'اختيارات نتيجة الزيارة',
      content:
      'سجّل من قابلت، مستوى الاهتمام، والخطوة التالية. هذا الجزء مهم جداً لصحة التقارير.',
      audioFile:
      '/audio/g1-selections.mp3',
      selector: '[data-tour="checkin-selections"]',
      route: checkInDetails,
    },
    {
      id: 'g1-photo-capture',
      title: 'التقاط صورة الإثبات',
      content:
      'في هذه المرحلة تلتقط صورة إثبات للزيارة، ثم تنتقل للحفظ النهائي للبيانات.',
      audioFile:
      '/audio/g1-photo-capture.mp3',
      selector: '[data-tour="checkin-photo-capture"]',
      route: checkInProof,
    },
    {
      id: 'g1-saved-to-visits',
      title: 'الحفظ في صفحة الزيارات',
      content:
      'بعد الإكمال، تظهر الزيارة في صفحة النشاطات ضمن الزيارات والمكالمات الحديثة.',
      audioFile:
      '/audio/g1-saved-to-visits.mp3',
      selector: '[data-tour="visits-activity-list"]',
      route: '/visits',
      fallbackSelector: '[data-tour="visits-page"]',
    },
    {
      id: 'g2-call-button',
      title: 'المكالمات',
      content:
      'نفس المنطق يبدأ من بطاقة العميل، لكن هذه المرة عبر زر الاتصال لتوثيق مكالمة كاملة.',
      audioFile:
      '/audio/g2-call-button.mp3',
      selector: '[data-tour="customer-call-button"]',
      route: '/customers',
    },
    {
      id: 'g2-call-alert-modal',
      title: 'تنبيه المكالمة النشطة',
      content:
      'قد تظهر رسالة تنبيه إذا كانت هناك مكالمة نشطة. أغلقها أو أكمل حسب احتياجك.',
      audioFile:
      '/audio/g2-call-alert-modal.mp3',
      selector: '[data-tour="call-alert-modal"], .alert-modal, [role="alertdialog"]',
      fallbackSelector: '[data-tour="calls-start-button"]',
      route: null,
    },
    {
      id: 'g2-start-call',
      title: 'بدء المكالمة',
      content:
      'هنا تبدأ المؤقت الخاص بالمكالمة، ويُسجل زمن الاتصال من البداية للنهاية.',
      audioFile:
      '/audio/g2-start-call.mp3',
      selector: '[data-tour="calls-start-button"]',
      route: callBase,
    },
    {
      id: 'g2-call-selections',
      title: 'نتيجة المكالمة',
      content:
      'اختر حالة المكالمة والخطوة التالية، ثم أضف ملاحظات واضحة لسهولة متابعة العميل.',
      audioFile:
      '/audio/g2-call-selections.mp3',
      selector: '[data-tour="calls-selections"]',
      route: callBase,
    },
    {
      id: 'g2-save-call',
      title: 'حفظ المكالمة',
      content:
      'عند الضغط على حفظ، يتم إنهاء المكالمة وتسجيلها مباشرة ضمن النشاطات.',
      audioFile:
      '/audio/g2-save-call.mp3',
      selector: '[data-tour="calls-save-button"]',
      route: callBase,
    },
    {
      id: 'g2-saved-to-visits',
      title: 'ظهور المكالمة في النشاط',
      content:
      'ستجد المكالمة محفوظة في نفس صفحة النشاط مع الزيارات، مما يسهل متابعة اليوم بالكامل.',
      audioFile:
      '/audio/g2-saved-to-visits.mp3',
      selector: '[data-tour="visits-activity-list"]',
      route: '/visits',
      fallbackSelector: '[data-tour="visits-page"]',
    },
    {
      id: 'g3-create-routes',
      title: 'إنشاء خط السير',
      content:
      'من لوحة التحكم استخدم زر تحسين المسار لتوليد مسارات زيارة منظمة حسب العملاء.',
      audioFile:
      '/audio/g3-create-routes.mp3',
      selector: '[data-tour="dashboard-route-optimize-button"]',
      route: '/dashboard',
    },
    {
      id: 'g3-route-description',
      title: 'وصف المسار',
      content:
      'بعد إنشاء المسار، تظهر بطاقة فيها عدد العملاء، المسافة، والوقت التقديري مع ترتيب الزيارات.',
      audioFile:
      '/audio/g3-route-description.mp3',
      selector: '[data-tour="dashboard-route-card"]',
      route: '/dashboard',
      fallbackSelector: '[data-tour="dashboard-route-optimize-button"]',
    },
    {
      id: 'g4-targeted-customers',
      title: 'العملاء المستهدفون',
      content:
      'استخدم فلتر العملاء المستهدفين للتركيز على الحسابات التي تؤثر مباشرة في تحقيق الهدف.',
      audioFile:
      '/audio/g4-targeted-customers.mp3',
      selector: '[data-tour="customers-filter-target"]',
      route: '/customers',
    },
    {
      id: 'g4-nearby-customers',
      title: 'العملاء القريبون',
      content:
      'فلتر العملاء القريبين يعرض العملاء ضمن نطاق قريب من موقعك الحالي لتقليل وقت الحركة.',
      audioFile:
      '/audio/g4-nearby-customers.mp3',
      selector: '[data-tour="customers-filter-nearby"]',
      route: '/customers',
    },
    {
      id: 'journey-finish',
      title: 'انهاء الجولة',
      content:
      'الآن أصبحت الرحلة الكاملة واضحة: زيارات، مكالمات، مسارات، وعملاء مستهدفون وقريبون.',
      audioFile:
      '/audio/journey-finish.mp3',
      selector: '[data-tour="customers-page"]',
      route: '/customers',
    },
  ];
};

const SalesJourneyTour: React.FC = () => {
  const navigate = useNavigate();
  const customers = useStore((state) => state.customers);
  const fetchCustomers = useStore((state) => state.fetchCustomers);

  const [isRunning, setIsRunning] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  const guideRef = useRef<TourGuideClient | null>(null);
  const speechTokenRef = useRef(0);
  const skipNextAfterEnterStepIdRef = useRef<string | null>(null);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);

  const stopVoice = useCallback(() => {
    speechTokenRef.current += 1;
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current.currentTime = 0;
      currentAudioRef.current = null;
    }
  }, []);

  const playLocalAudio = useCallback(
    (audioPath: string) => {
      stopVoice();
      
      const token = speechTokenRef.current;
      const audio = new Audio(audioPath);
      currentAudioRef.current = audio;

      const advanceOnce = () => {
        if (speechTokenRef.current !== token) return;
        guideRef.current?.nextStep().catch(() => undefined);
      };

      audio.onended = () => {
        setTimeout(advanceOnce, 600);
      };

      audio.onerror = () => {
        console.warn(`[Tour] Failed to load audio: ${audioPath}, advancing after 4 seconds`);
        setTimeout(advanceOnce, 4000);
      };

      audio.play().catch(err => {
        console.log('[Tour] Audio autoplay prevented by browser policy:', err);
        setTimeout(advanceOnce, 4000);
      });
    },
    [stopVoice]
  );

  const prepareStep = useCallback(
    async (step: JourneyStep, mutableStep: MutableGuideStep) => {
      try {
        if (step.route) {
          navigate(step.route);
          await sleep(450);
        }

        // Skip modal-only steps if the modal is not visible
        if (step.id === 'g2-call-alert-modal') {
          const modalExists = await waitForVisibleElement(step.selector, 1000);
          if (!modalExists) {
            console.log(`[Tour] Step "${step.id}" (alert modal) not visible, advancing to next...`);
            skipNextAfterEnterStepIdRef.current = step.id;
            mutableStep.target = document.body;
            return;
          }
        }

        // Set different timeouts based on step type
        let timeoutMs = 5000;
        if (step.id.includes('checkin') || step.id.includes('checkout')) {
          timeoutMs = 8000; // More time for CheckIn page to load and location permission
        }

        // Try to find the primary target with timeout
        console.log(`[Tour] Looking for selector: ${step.selector} (timeout: ${timeoutMs}ms)`);
        const target = await waitForVisibleElement(step.selector, timeoutMs);
        if (target) {
          mutableStep.target = target;
          console.log(`[Tour] Step "${step.id}" found target element`);
          return;
        }

        // Try fallback selector if primary fails
        if (step.fallbackSelector) {
          console.log(`[Tour] Primary selector failed, trying fallback: ${step.fallbackSelector}`);
          const fallback = await waitForVisibleElement(step.fallbackSelector, 2000);
          if (fallback) {
            mutableStep.target = fallback;
            console.log(`[Tour] Step "${step.id}" found fallback element`);
            return;
          }
        }

        // If no target found, highlight the whole body to avoid crash
        console.warn(`Tour step "${step.id}" could not find target element, using body`);
        mutableStep.target = document.body;
      } catch (e) {
        // If anything goes wrong in step preparation, fall back to body
        console.error(`Error preparing tour step "${step.id}":`, e);
        mutableStep.target = document.body;
      }
    },
    [navigate]
  );

  const resolvePrimaryCustomerId = useCallback(async (): Promise<string | null> => {
    let list = customers;
    if (list.length === 0) {
      try {
        await fetchCustomers();
      } catch {
        // If fetch fails we continue with non-customer-dependent steps.
      }
      list = useStore.getState().customers;
    }

    return list[0]?.id ?? null;
  }, [customers, fetchCustomers]);

  const getGuide = useCallback((): TourGuideClient => {
    if (guideRef.current) return guideRef.current;

    // Responsive dialog width based on viewport
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const dialogMaxWidth = isMobile ? 280 : 440;

    const guide = new TourGuideClient({
      debug: false,
      completeOnFinish: false,
      showStepDots: true,
      showStepProgress: true,
      stepDotsPlacement: 'footer',
      closeButton: true,
      keyboardControls: true,
      exitOnEscape: true,
      exitOnClickOutside: true,
      autoScroll: true,
      autoScrollSmooth: true,
      targetPadding: isMobile ? 8 : 14,
      dialogMaxWidth: dialogMaxWidth,
      nextLabel: 'التالي',
      prevLabel: 'السابق',
      finishLabel: 'إنهاء',
      steps: [],
    });

    guide.onBeforeExit(() => {
      stopVoice();
    });

    guide.onAfterExit(() => {
      setIsRunning(false);
      const prevStatus = localStorage.getItem(TOUR_STATUS_KEY);
      if (prevStatus !== 'completed') {
        localStorage.setItem(TOUR_STATUS_KEY, 'stopped');
      }
    });

    guide.onFinish(() => {
      stopVoice();
      localStorage.setItem(TOUR_STATUS_KEY, 'completed');
    });

    guideRef.current = guide;
    return guide;
  }, [stopVoice]);

  const startJourneyTour = useCallback(async () => {
    if (isStarting) return;
    setIsStarting(true);

    try {
      const customerId = await resolvePrimaryCustomerId();
      const steps = buildJourneySteps(customerId);
      const guide = getGuide();

      if (guide.isVisible) {
        await guide.exit().catch(() => undefined);
      }

      const tourSteps: TourGuideStep[] = steps.map((step) => ({
        title: step.title,
        content: `<div class="sales-tour-content"><p>${step.content}</p></div>`,
        target: document.body,
        beforeEnter: async (_currentStep, nextStep) => {
          await prepareStep(step, nextStep as unknown as MutableGuideStep);
        },
        beforeLeave: async () => {
          stopVoice();
        },
        afterEnter: () => {
          if (skipNextAfterEnterStepIdRef.current === step.id) {
            skipNextAfterEnterStepIdRef.current = null;
            // Defer until tourguide clears its internal "promise waiting" flag.
            setTimeout(() => {
              void guideRef.current?.nextStep().catch(() => undefined);
            }, 60);
            return;
          }
          // Play local audio file
          playLocalAudio(step.audioFile);
        },
      })) as unknown as TourGuideStep[];

      await guide.setOptions({ steps: tourSteps });
      guide.activeStep = 0;
      setIsRunning(true);
      await guide.start();
    } catch (e) {
      console.error('Error starting journey tour:', e);
      setIsStarting(false);
    } finally {
      setIsStarting(false);
    }
  }, [getGuide, isStarting, prepareStep, resolvePrimaryCustomerId, playLocalAudio, stopVoice]);

  const handleToggle = useCallback(async () => {
    if (guideRef.current?.isVisible) {
      stopVoice();
      await guideRef.current.exit().catch(() => undefined);
      return;
    }

    await startJourneyTour();
  }, [startJourneyTour, stopVoice]);

  useEffect(() => {
    return () => {
      stopVoice();
    };
  }, [stopVoice]);

  // Set the global function for the TourButton to use
  useEffect(() => {
    setTourStartFunction(startJourneyTour);
  }, [startJourneyTour]);

  return null;
};

// Ref for accessing tour from external buttons
let globalTourStartFunction: (() => Promise<void>) | null = null;

export const setTourStartFunction = (fn: () => Promise<void>) => {
  globalTourStartFunction = fn;
};

// Export a separate button component for use in other layouts
export const TourButton: React.FC = () => {
  const [isStarting, setIsStarting] = useState(false);
  
  const handleStartTour = async () => {
    if (globalTourStartFunction && !isStarting) {
      setIsStarting(true);
      try {
        await globalTourStartFunction();
      } finally {
        setIsStarting(false);
      }
    }
  };

  return (
   <button
  type="button"
  onClick={handleStartTour}
  disabled={isStarting}
  className="group p-2 rounded-lg text-glass-muted hover:text-brand-400 hover:bg-brand-400/10 transition-all duration-300 relative"
  title="ابدأ الجولة التعريفية"
>
  {isStarting ? (
    <svg xmlns="http://www.w3.org/2000/svg" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="animate-spin">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  ) : (
    /* The Light Bulb with a "Tilt" animation on hover */
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="25" 
      height="25" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className="transition-transform duration-300 group-hover:animate-bounce-subtle"
    >
      <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A5 5 0 0 0 8 8c0 1.3.5 2.6 1.5 3.5.8.8 1.3 1.5 1.5 2.5" />
      <path d="M9 18h6" />
      <path d="M10 22h4" />
    </svg>
  )}
  
  {/* Optional: A small pulse dot to grab attention even before hover */}
  {!isStarting && (
    <span className="absolute top-1 right-1 flex h-2 w-2">
      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
      <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-500"></span>
    </span>
  )}
</button>
  );
};

export default SalesJourneyTour;
