export type VoiceLang = 'en' | 'ml' | 'both';

export type KioskVoiceCue =
  | 'welcome'
  | 'pick_file'
  | 'file_uploaded'
  | 'crop_saved'
  | 'confirm_order'
  | 'pay_upi'
  | 'pay_cash'
  | 'payment_confirmed';

export type StudioGuideKey =
  | 'fit_a4'
  | 'duplex_a4'
  | 'half_a4'
  | 'id_card'
  | 'passport_4'
  | 'passport_8'
  | 'pin_crop'
  | 'save_crop';

interface QueuedUtterance {
  text: string;
  langTag: string;
  volume: number;
  rate: number;
}

const speechQueue: QueuedUtterance[] = [];
let isSpeaking = false;

const KIOSK_CUE_TEXT: Record<KioskVoiceCue, { en: string; ml: string }> = {
  welcome: {
    en: 'Welcome. Please choose what you want to print.',
    ml: 'സ്വാഗതം. പ്രിന്റ് ചെയ്യേണ്ടത് തിരഞ്ഞെടുക്കുക.',
  },
  pick_file: {
    en: 'Please select your file to upload.',
    ml: 'അപ്‌ലോഡ് ചെയ്യാനുള്ള ഫയൽ തിരഞ്ഞെടുക്കുക.',
  },
  file_uploaded: {
    en: 'File uploaded. Check copies, color, and layout.',
    ml: 'ഫയൽ അപ്‌ലോഡ് ചെയ്തു. കോപ്പിയും കളറും പരിശോധിക്കുക.',
  },
  crop_saved: {
    en: 'Crop saved. Check the preview.',
    ml: 'ക്രോപ്പ് സേവ് ചെയ്തു. പ്രിവ്യൂ കാണുക.',
  },
  confirm_order: {
    en: 'Please confirm your pages, copies, and total amount.',
    ml: 'പേജുകളും തുകയും ഉറപ്പാക്കുക.',
  },
  pay_upi: {
    en: 'Please complete your UPI payment.',
    ml: 'ദയവായി UPI പേയ്‌മെന്റ് പൂർത്തിയാക്കുക.',
  },
  pay_cash: {
    en: 'Order received. Please pay cash at the counter.',
    ml: 'ഓർഡർ ലഭിച്ചു. കൗണ്ടറിൽ ക്യാഷ് നൽകുക.',
  },
  payment_confirmed: {
    en: 'Payment confirmed. Your order is sent to the counter.',
    ml: 'പേയ്‌മെന്റ് ഉറപ്പായി. ഓർഡർ കൗണ്ടറിലേക്ക് അയച്ചു.',
  },
};

const STUDIO_GUIDES: Record<StudioGuideKey, { en: string; ml: string }> = {
  fit_a4: {
    en: 'Full A4 sheet selected.',
    ml: 'ഫുൾ A4 ഷീറ്റ് തിരഞ്ഞെടുത്തു.',
  },
  duplex_a4: {
    en: 'Front and back A4 selected for two-sided printing.',
    ml: 'രണ്ട് വശങ്ങളുള്ള പ്രിന്റിംഗിനായി ഫ്രണ്ട് ആൻഡ് ബാക്ക് A4 തിരഞ്ഞെടുത്തു.',
  },
  half_a4: {
    en: 'Two photos on one A4 layout selected.',
    ml: 'ഒരു A4 ഷീറ്റിൽ രണ്ട് ഫോട്ടോ വരുന്ന ലേഔട്ട് തിരഞ്ഞെടുത്തു.',
  },
  id_card: {
    en: 'ID card two-in-one layout selected.',
    ml: 'ഐഡി കാർഡ് ലേഔട്ട് തിരഞ്ഞെടുത്തു.',
  },
  passport_4: {
    en: 'Four passport photos layout selected.',
    ml: 'നാല് പാസ്‌പോർട്ട് ഫോട്ടോ ലേഔട്ട് തിരഞ്ഞെടുത്തു.',
  },
  passport_8: {
    en: 'Eight passport photos layout selected.',
    ml: 'എട്ട് പാസ്‌പോർട്ട് ഫോട്ടോ ലേഔട്ട് തിരഞ്ഞെടുത്തു.',
  },
  pin_crop: {
    en: 'Pin crop enabled. Drag the four corners to straighten.',
    ml: 'പിൻ ക്രോപ്പ് ഓൺ ചെയ്തു. നാല് മൂലകളും വലിച്ച് നേരെയാക്കുക.',
  },
  save_crop: {
    en: 'Crop saved. Check the A4 preview below.',
    ml: 'ക്രോപ്പ് സേവ് ചെയ്തു. താഴെയുള്ള പ്രിവ്യൂ പരിശോധിക്കുക.',
  },
};

export function hasMalayalamVoice(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  return window.speechSynthesis
    .getVoices()
    .some((v) => v.lang.toLowerCase().startsWith('ml'));
}

function playSoftChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(784, ctx.currentTime);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // Ignore audio block
  }
}

function processQueue() {
  if (isSpeaking || speechQueue.length === 0) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    speechQueue.length = 0;
    return;
  }

  const next = speechQueue.shift()!;
  const voices = window.speechSynthesis.getVoices();
  const isMl = next.langTag.toLowerCase().startsWith('ml');
  const chosenVoice = isMl
    ? voices.find((v) => v.lang.toLowerCase().startsWith('ml'))
    : voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));

  isSpeaking = true;
  try {
    const utter = new SpeechSynthesisUtterance(next.text);
    utter.voice = chosenVoice || null;
    utter.lang = chosenVoice?.lang || next.langTag;
    utter.volume = Math.max(0, Math.min(1, next.volume));
    utter.rate = next.rate;

    const done = () => {
      isSpeaking = false;
      processQueue();
    };
    utter.onend = done;
    utter.onerror = done;

    window.speechSynthesis.speak(utter);
  } catch {
    isSpeaking = false;
    processQueue();
  }
}

export function clearVoiceQueue() {
  speechQueue.length = 0;
  isSpeaking = false;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Call once inside a user tap/click handler on mobile (iOS Safari / Android Chrome)
 * to unlock Web Speech API audio.
 */
export function unlockBrowserVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const silent = new SpeechSynthesisUtterance('');
    silent.volume = 0;
    window.speechSynthesis.speak(silent);
  } catch {
    // Ignore
  }
}

export function speakTextWithFallback(
  textEn: string,
  textMl: string,
  lang: VoiceLang,
  options?: { fallbackChimeIfNoMl?: boolean; volume?: number; rate?: number; interrupt?: boolean }
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  const volume = options?.volume ?? 0.9;
  const rate = options?.rate ?? 0.96;
  const mlAvailable = hasMalayalamVoice();

  if (options?.interrupt) {
    clearVoiceQueue();
  }

  if (lang === 'both') {
    speechQueue.push({ text: textEn, langTag: 'en-IN', volume, rate });
    if (mlAvailable) {
      speechQueue.push({ text: textMl, langTag: 'ml-IN', volume, rate });
    } else if (options?.fallbackChimeIfNoMl) {
      playSoftChime();
    }
  } else if (lang === 'ml') {
    if (mlAvailable) {
      speechQueue.push({ text: textMl, langTag: 'ml-IN', volume, rate });
    } else {
      if (options?.fallbackChimeIfNoMl) playSoftChime();
      speechQueue.push({ text: textEn, langTag: 'en-IN', volume, rate });
    }
  } else {
    speechQueue.push({ text: textEn, langTag: 'en-IN', volume, rate });
  }

  processQueue();
}

export function speakKioskCue(cue: KioskVoiceCue, lang: VoiceLang, volume?: number) {
  const entry = KIOSK_CUE_TEXT[cue];
  speakTextWithFallback(entry.en, entry.ml, lang, { fallbackChimeIfNoMl: true, volume });
}

export function speakStudioGuide(
  key: StudioGuideKey,
  lang: VoiceLang,
  enabled: boolean,
  volume?: number
) {
  if (!enabled) return;
  const g = STUDIO_GUIDES[key];
  speakTextWithFallback(g.en, g.ml, lang, {
    fallbackChimeIfNoMl: true,
    volume,
    interrupt: true,
  });
}

export function speakPrintReadyOnce(
  orderNumber: string,
  lang: VoiceLang,
  announcedMapRef: { current: Record<string, boolean> },
  orderKey: string,
  volume?: number
) {
  if (announcedMapRef.current[orderKey]) return;
  announcedMapRef.current[orderKey] = true;

  speakTextWithFallback(
    `Your print is ready. Please collect order ${orderNumber} from the counter.`,
    `നിങ്ങളുടെ പ്രിന്റ് തയ്യാറാണ്. ഓർഡർ ${orderNumber} കൗണ്ടറിൽ നിന്ന് എടുക്കുക.`,
    lang,
    { fallbackChimeIfNoMl: true, volume }
  );
}
