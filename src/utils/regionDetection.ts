// Region detection utility for Agent Lex
// Maps browser locale and timezone to compliance regions

export interface DetectedRegion {
  code: string;
  label: string;
  confidence: 'high' | 'medium' | 'low';
}

const TIMEZONE_TO_REGION: Record<string, string> = {
  // Europe (GDPR)
  'Europe/London': 'UK',
  'Europe/Dublin': 'EU',
  'Europe/Paris': 'EU',
  'Europe/Berlin': 'EU',
  'Europe/Rome': 'EU',
  'Europe/Madrid': 'EU',
  'Europe/Amsterdam': 'EU',
  'Europe/Brussels': 'EU',
  'Europe/Vienna': 'EU',
  'Europe/Stockholm': 'EU',
  'Europe/Copenhagen': 'EU',
  'Europe/Helsinki': 'EU',
  'Europe/Warsaw': 'EU',
  'Europe/Prague': 'EU',
  'Europe/Athens': 'EU',
  'Europe/Lisbon': 'EU',
  'Europe/Zurich': 'EU',
  // North America
  'America/Los_Angeles': 'US-CA',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Phoenix': 'US',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'America/Montreal': 'CA',
  // South America
  'America/Sao_Paulo': 'BR',
  'America/Brasilia': 'BR',
  // Asia Pacific
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Australia/Perth': 'AU',
  'Australia/Brisbane': 'AU',
};

const LOCALE_TO_REGION: Record<string, string> = {
  // English variants
  'en-US': 'US',
  'en-GB': 'UK',
  'en-CA': 'CA',
  'en-AU': 'AU',
  // European languages
  'de-DE': 'EU',
  'de-AT': 'EU',
  'de-CH': 'EU',
  'fr-FR': 'EU',
  'fr-BE': 'EU',
  'fr-CH': 'EU',
  'fr-CA': 'CA',
  'it-IT': 'EU',
  'es-ES': 'EU',
  'nl-NL': 'EU',
  'nl-BE': 'EU',
  'pt-PT': 'EU',
  'pt-BR': 'BR',
  'pl-PL': 'EU',
  'sv-SE': 'EU',
  'da-DK': 'EU',
  'fi-FI': 'EU',
  'nb-NO': 'EU',
  'el-GR': 'EU',
  'cs-CZ': 'EU',
  'hu-HU': 'EU',
  'ro-RO': 'EU',
  'sk-SK': 'EU',
  'bg-BG': 'EU',
  'hr-HR': 'EU',
  'sl-SI': 'EU',
  'et-EE': 'EU',
  'lv-LV': 'EU',
  'lt-LT': 'EU',
};

const REGION_LABELS: Record<string, string> = {
  'EU': 'European Union (GDPR)',
  'UK': 'United Kingdom (UK GDPR)',
  'US': 'United States (ADA)',
  'US-CA': 'California (CCPA)',
  'CA': 'Canada (PIPEDA)',
  'AU': 'Australia (Privacy Act)',
  'BR': 'Brazil (LGPD)',
};

export function detectUserRegion(): DetectedRegion {
  let detectedCode: string | null = null;
  let confidence: DetectedRegion['confidence'] = 'low';

  // Try timezone first (more reliable)
  try {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (timezone && TIMEZONE_TO_REGION[timezone]) {
      detectedCode = TIMEZONE_TO_REGION[timezone];
      confidence = 'high';
    }
  } catch {
    // Timezone detection failed
  }

  // Fall back to locale
  if (!detectedCode) {
    try {
      const locale = navigator.language;
      if (locale && LOCALE_TO_REGION[locale]) {
        detectedCode = LOCALE_TO_REGION[locale];
        confidence = 'medium';
      } else if (locale) {
        // Try just the language part
        const lang = locale.split('-')[0];
        const country = locale.split('-')[1];
        
        // Guess based on language
        if (lang === 'en' && country === 'US') {
          detectedCode = 'US';
          confidence = 'medium';
        } else if (lang === 'en') {
          detectedCode = 'US'; // Default English to US
          confidence = 'low';
        } else if (['de', 'fr', 'it', 'es', 'nl', 'pl', 'sv', 'da', 'fi'].includes(lang)) {
          detectedCode = 'EU';
          confidence = 'low';
        } else if (lang === 'pt') {
          detectedCode = 'BR';
          confidence = 'low';
        }
      }
    } catch {
      // Locale detection failed
    }
  }

  // Default to EU (strictest) if nothing detected
  if (!detectedCode) {
    detectedCode = 'EU';
    confidence = 'low';
  }

  return {
    code: detectedCode,
    label: REGION_LABELS[detectedCode] || detectedCode,
    confidence,
  };
}

export function getRegionLabel(code: string): string {
  return REGION_LABELS[code] || code;
}
