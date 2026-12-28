export type VoiceLang = 'en' | 'ml' | 'both';

export type KioskVoiceCue =
  | 'welcome'
  | 'enter_pin'
  | 'pin_incorrect'
  | 'pick_file'
  | 'file_uploaded'
  | 'crop_saved'
  | 'confirm_order'
  | 'pay_upi'
  | 'pay_cash'
  | 'payment_confirmed'
  | 'session_warning_2m'
  | 'session_expired'
  | 'session_used'
  | 'thank_you_visit_again';

export type StudioGuideKey =
  | 'fit_a4'
  | 'duplex_a4'
  | 'half_a4'
  | 'id_card'
  | 'passport_4'
  | 'passport_8'
  | 'pin_crop'
  | 'free_crop'
  | 'rotate'
  | 'reset_crop'
  | 'save_crop'
  | 'apply_a4'
  | 'preview_file'
  | 'remove_file'
  | 'color_mode'
  | 'bw_mode'
  | 'single_sided'
  | 'double_sided';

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
  enter_pin: {
    en: 'Please enter the counter PIN shown below the scanner.',
    ml: 'സ്കാനറിന് താഴെ കാണുന്ന കൗണ്ടർ പിൻ നൽകുക.',
  },
  pin_incorrect: {
    en: 'Incorrect PIN. Please check the counter standee and try again.',
    ml: 'തെറ്റായ പിൻ. കൗണ്ടറിൽ പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.',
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
    en: 'Payment confirmed. Your order is sent to the counter. Thank you, visit again.',
    ml: 'പേയ്‌മെന്റ് ഉറപ്പായി. ഓർഡർ കൗണ്ടറിലേക്ക് അയച്ചു. നന്ദി, വീണ്ടും സന്ദർശിക്കുക.',
  },
  session_warning_2m: {
    en: 'Only 2 minutes left. Please complete your order quickly.',
    ml: '2 മിനിറ്റ് മാത്രമേ ബാക്കിയുള്ളൂ. ദയവായി ഓർഡർ വേഗം പൂർത്തിയാക്കുക.',
  },
  session_expired: {
    en: 'This window has expired. Please scan the counter QR code once more.',
    ml: 'ഈ സെഷൻ അവസാനിച്ചു. ദയവായി കൗണ്ടറിലെ QR കോഡ് വീണ്ടും സ്കാൻ ചെയ്യുക.',
  },
  session_used: {
    en: 'This session is already used. Please scan the counter QR code once more for a new order.',
    ml: 'ഈ സെഷൻ ഉപയോഗിച്ചുകഴിഞ്ഞു. പുതിയ ഓർഡറിനായി QR കോഡ് വീണ്ടും സ്കാൻ ചെയ്യുക.',
  },
  thank_you_visit_again: {
    en: 'Thank you for printing with us. Please visit again.',
    ml: 'ഞങ്ങളോടൊപ്പം പ്രിന്റ് ചെയ്തതിന് നന്ദി. വീണ്ടും സന്ദർശിക്കുക.',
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
  free_crop: {
    en: 'Free crop mode enabled.',
    ml: 'ഫ്രീ ക്രോപ്പ് ഓൺ ചെയ്തു.',
  },
  rotate: {
    en: 'Image rotated.',
    ml: 'ഫോട്ടോ തിരിച്ചു.',
  },
  reset_crop: {
    en: 'Crop reset.',
    ml: 'ക്രോപ്പ് റീസെറ്റ് ചെയ്തു.',
  },
  save_crop: {
    en: 'Crop saved. Check the A4 preview below.',
    ml: 'ക്രോപ്പ് സേവ് ചെയ്തു. താഴെയുള്ള പ്രിവ്യൂ പരിശോധിക്കുക.',
  },
  apply_a4: {
    en: 'Applied to A4 sheet.',
    ml: 'A4 ഷീറ്റിലേക്ക് സേവ് ചെയ്തു.',
  },
  preview_file: {
    en: 'Opening file preview.',
    ml: 'ഫയൽ പ്രിവ്യൂ തുറക്കുന്നു.',
  },
  remove_file: {
    en: 'File removed.',
    ml: 'ഫയൽ നീക്കം ചെയ്തു.',
  },
  color_mode: {
    en: 'Color print selected.',
    ml: 'കളർ പ്രിന്റ് തിരഞ്ഞെടുത്തു.',
  },
  bw_mode: {
    en: 'Black and white print selected.',
    ml: 'ബ്ലാക്ക് ആൻഡ് വൈറ്റ് പ്രിന്റ് തിരഞ്ഞെടുത്തു.',
  },
  single_sided: {
    en: 'One-sided print selected.',
    ml: 'ഒരു വശം പ്രിന്റ് തിരഞ്ഞെടുത്തു.',
  },
  double_sided: {
    en: 'Two-sided print selected.',
    ml: 'രണ്ട് വശം പ്രിന്റ് തിരഞ്ഞെടുത്തു.',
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

export function speakKioskCue(
  cue: KioskVoiceCue,
  lang: VoiceLang,
  options?: { volume?: number; interrupt?: boolean }
) {
  const entry = KIOSK_CUE_TEXT[cue];
  speakTextWithFallback(entry.en, entry.ml, lang, {
    fallbackChimeIfNoMl: true,
    volume: options?.volume,
    interrupt: options?.interrupt,
  });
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
    `Your print is ready. Please collect order ${orderNumber} from the counter. Thank you, visit again.`,
    `നിങ്ങളുടെ പ്രിന്റ് തയ്യാറാണ്. ഓർഡർ ${orderNumber} കൗണ്ടറിൽ നിന്ന് എടുക്കുക. നന്ദി, വീണ്ടും സന്ദർശിക്കുക.`,
    lang,
    { fallbackChimeIfNoMl: true, volume }
  );
}
