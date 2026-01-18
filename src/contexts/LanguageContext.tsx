import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Language = 'en' | 'es' | 'fr' | 'de' | 'pt' | 'zh' | 'ja' | 'ko' | 'ar' | 'hi';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string>) => string;
  isRTL: boolean;
  availableLanguages: { code: Language; name: string; nativeName: string }[];
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const availableLanguages: { code: Language; name: string; nativeName: string }[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
  { code: 'de', name: 'German', nativeName: 'Deutsch' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
  { code: 'zh', name: 'Chinese', nativeName: '中文' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語' },
  { code: 'ko', name: 'Korean', nativeName: '한국어' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
];

const translations: Record<Language, Record<string, string>> = {
  en: {
    // Navigation
    'nav.home': 'Home',
    'nav.dashboard': 'Dashboard',
    'nav.pricing': 'Pricing',
    'nav.marketplace': 'Marketplace',
    'nav.plugins': 'Plugins',
    'nav.account': 'Account',
    'nav.signIn': 'Sign In',
    'nav.signUp': 'Sign Up',
    'nav.signOut': 'Sign Out',
    
    // Landing
    'landing.hero.title': 'Build Stunning Websites with AI',
    'landing.hero.subtitle': 'Create professional websites in minutes using natural language. No coding required.',
    'landing.hero.cta': 'Start Building Free',
    'landing.hero.demo': 'Watch Demo',
    'landing.features.title': 'Everything You Need',
    'landing.features.ai': 'AI-Powered Creation',
    'landing.features.aiDesc': 'Describe your vision, and our AI brings it to life instantly.',
    'landing.features.responsive': 'Responsive Design',
    'landing.features.responsiveDesc': 'Beautiful on every device, automatically optimized.',
    'landing.features.seo': 'SEO Optimized',
    'landing.features.seoDesc': 'Built-in SEO best practices for maximum visibility.',
    'landing.howItWorks.title': 'How It Works',
    'landing.howItWorks.step1': 'Describe Your Vision',
    'landing.howItWorks.step2': 'AI Creates Your Site',
    'landing.howItWorks.step3': 'Publish & Share',
    
    // Dashboard
    'dashboard.welcome': 'Welcome back',
    'dashboard.projects': 'Your Projects',
    'dashboard.newProject': 'New Project',
    'dashboard.noProjects': 'No projects yet',
    'dashboard.createFirst': 'Create your first project',
    
    // Chat
    'chat.placeholder': 'Describe what you want to build...',
    'chat.send': 'Send',
    'chat.thinking': 'Thinking...',
    'chat.voiceCommand': 'Voice Command',
    
    // Common
    'common.loading': 'Loading...',
    'common.error': 'Something went wrong',
    'common.retry': 'Try Again',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.view': 'View',
    'common.search': 'Search',
    'common.filter': 'Filter',
    'common.all': 'All',
    'common.free': 'Free',
    'common.premium': 'Premium',
    
    // Marketplace
    'marketplace.title': 'Template Marketplace',
    'marketplace.subtitle': 'Browse premium templates from our community',
    'marketplace.featured': 'Featured',
    'marketplace.trending': 'Trending',
    'marketplace.newest': 'Newest',
    'marketplace.useTemplate': 'Use Template',
    'marketplace.preview': 'Preview',
    'marketplace.reviews': 'Reviews',
    'marketplace.downloads': 'Downloads',
    
    // Plugins
    'plugins.title': 'Plugin Marketplace',
    'plugins.installed': 'Installed',
    'plugins.browse': 'Browse',
    'plugins.install': 'Install',
    'plugins.uninstall': 'Uninstall',
    'plugins.settings': 'Settings',
    
    // White-label
    'whitelabel.title': 'White-Label Settings',
    'whitelabel.branding': 'Branding',
    'whitelabel.domain': 'Custom Domain',
    'whitelabel.users': 'User Management',
    
    // Voice
    'voice.listening': 'Listening...',
    'voice.activated': 'Voice activated',
    'voice.command': 'Say a command',
    'voice.wakeWord': 'Say "Hey Gabriel" to activate',
  },
  es: {
    'nav.home': 'Inicio',
    'nav.dashboard': 'Panel',
    'nav.pricing': 'Precios',
    'nav.marketplace': 'Mercado',
    'nav.plugins': 'Plugins',
    'nav.account': 'Cuenta',
    'nav.signIn': 'Iniciar Sesión',
    'nav.signUp': 'Registrarse',
    'nav.signOut': 'Cerrar Sesión',
    'landing.hero.title': 'Crea Sitios Web Impresionantes con IA',
    'landing.hero.subtitle': 'Crea sitios web profesionales en minutos usando lenguaje natural.',
    'landing.hero.cta': 'Comienza Gratis',
    'landing.hero.demo': 'Ver Demo',
    'dashboard.welcome': 'Bienvenido de nuevo',
    'dashboard.projects': 'Tus Proyectos',
    'dashboard.newProject': 'Nuevo Proyecto',
    'chat.placeholder': 'Describe lo que quieres construir...',
    'chat.send': 'Enviar',
    'common.loading': 'Cargando...',
    'common.save': 'Guardar',
    'common.cancel': 'Cancelar',
    'marketplace.title': 'Mercado de Plantillas',
    'voice.listening': 'Escuchando...',
  },
  fr: {
    'nav.home': 'Accueil',
    'nav.dashboard': 'Tableau de bord',
    'nav.pricing': 'Tarifs',
    'nav.marketplace': 'Marketplace',
    'nav.plugins': 'Extensions',
    'nav.account': 'Compte',
    'nav.signIn': 'Connexion',
    'nav.signUp': 'Inscription',
    'nav.signOut': 'Déconnexion',
    'landing.hero.title': 'Créez des Sites Web Époustouflants avec l\'IA',
    'landing.hero.subtitle': 'Créez des sites professionnels en quelques minutes.',
    'landing.hero.cta': 'Commencer Gratuitement',
    'dashboard.welcome': 'Bon retour',
    'dashboard.projects': 'Vos Projets',
    'chat.placeholder': 'Décrivez ce que vous voulez créer...',
    'common.loading': 'Chargement...',
    'marketplace.title': 'Marketplace de Modèles',
  },
  de: {
    'nav.home': 'Startseite',
    'nav.dashboard': 'Dashboard',
    'nav.pricing': 'Preise',
    'nav.marketplace': 'Marktplatz',
    'nav.signIn': 'Anmelden',
    'nav.signOut': 'Abmelden',
    'landing.hero.title': 'Erstelle Beeindruckende Websites mit KI',
    'dashboard.welcome': 'Willkommen zurück',
    'dashboard.projects': 'Deine Projekte',
    'common.loading': 'Laden...',
  },
  pt: {
    'nav.home': 'Início',
    'nav.dashboard': 'Painel',
    'nav.pricing': 'Preços',
    'nav.signIn': 'Entrar',
    'nav.signOut': 'Sair',
    'landing.hero.title': 'Crie Sites Incríveis com IA',
    'dashboard.welcome': 'Bem-vindo de volta',
    'common.loading': 'Carregando...',
  },
  zh: {
    'nav.home': '首页',
    'nav.dashboard': '控制台',
    'nav.pricing': '定价',
    'nav.signIn': '登录',
    'nav.signOut': '退出',
    'landing.hero.title': '用AI创建精美网站',
    'landing.hero.subtitle': '用自然语言在几分钟内创建专业网站。无需编码。',
    'dashboard.welcome': '欢迎回来',
    'dashboard.projects': '您的项目',
    'common.loading': '加载中...',
  },
  ja: {
    'nav.home': 'ホーム',
    'nav.dashboard': 'ダッシュボード',
    'nav.pricing': '料金',
    'nav.signIn': 'ログイン',
    'nav.signOut': 'ログアウト',
    'landing.hero.title': 'AIで素晴らしいウェブサイトを作成',
    'dashboard.welcome': 'おかえりなさい',
    'common.loading': '読み込み中...',
  },
  ko: {
    'nav.home': '홈',
    'nav.dashboard': '대시보드',
    'nav.pricing': '가격',
    'nav.signIn': '로그인',
    'nav.signOut': '로그아웃',
    'landing.hero.title': 'AI로 멋진 웹사이트 만들기',
    'dashboard.welcome': '다시 오신 것을 환영합니다',
    'common.loading': '로딩 중...',
  },
  ar: {
    'nav.home': 'الرئيسية',
    'nav.dashboard': 'لوحة التحكم',
    'nav.pricing': 'الأسعار',
    'nav.signIn': 'تسجيل الدخول',
    'nav.signOut': 'تسجيل الخروج',
    'landing.hero.title': 'أنشئ مواقع مذهلة بالذكاء الاصطناعي',
    'dashboard.welcome': 'مرحباً بعودتك',
    'common.loading': 'جار التحميل...',
  },
  hi: {
    'nav.home': 'होम',
    'nav.dashboard': 'डैशबोर्ड',
    'nav.pricing': 'मूल्य निर्धारण',
    'nav.signIn': 'साइन इन',
    'nav.signOut': 'साइन आउट',
    'landing.hero.title': 'AI के साथ शानदार वेबसाइट बनाएं',
    'dashboard.welcome': 'वापसी पर स्वागत है',
    'common.loading': 'लोड हो रहा है...',
  },
};

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');
  
  useEffect(() => {
    // Check localStorage first
    const stored = localStorage.getItem('preferred_language') as Language;
    if (stored && availableLanguages.some(l => l.code === stored)) {
      setLanguageState(stored);
      return;
    }
    
    // Auto-detect from browser
    const browserLang = navigator.language.split('-')[0] as Language;
    if (availableLanguages.some(l => l.code === browserLang)) {
      setLanguageState(browserLang);
    }
  }, []);
  
  useEffect(() => {
    // Set RTL direction for Arabic
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);
  
  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('preferred_language', lang);
  };
  
  const t = (key: string, params?: Record<string, string>): string => {
    let text = translations[language]?.[key] || translations.en[key] || key;
    
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        text = text.replace(`{${k}}`, v);
      });
    }
    
    return text;
  };
  
  const isRTL = language === 'ar';
  
  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, isRTL, availableLanguages }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
}

export function useTranslation() {
  const { t, language, isRTL } = useLanguage();
  return { t, language, isRTL };
}
