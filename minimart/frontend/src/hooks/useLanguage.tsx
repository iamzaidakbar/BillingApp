import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Language = 'en' | 'es' | 'fr' | 'hi' | 'ar';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Translation files
const translations: Record<Language, Record<string, string>> = {
  en: {
    // Navbar
    'navbar.dashboard': 'Dashboard',
    'navbar.search': 'Search',
    'navbar.settings': 'Settings',
    'navbar.logout': 'Logout',
    'navbar.admin': 'Admin',
    'navbar.superUser': 'Super User',
    'navbar.silentCheckin': 'Silent Check-In',
    'navbar.notifications': 'Notifications',
    'navbar.language': 'Language',
    
    // Common
    'common.loading': 'Loading...',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.add': 'Add',
    'common.close': 'Close',
    'common.confirm': 'Confirm',
    'common.yes': 'Yes',
    'common.no': 'No',
    
    // Sidebar
    'sidebar.dashboard': 'Dashboard',
    'sidebar.favorites': 'Favorites',
    'sidebar.minimart': 'MiniMart',
    'sidebar.hotel': 'Hotel',
    'sidebar.adminPanel': 'Admin Panel',
    'sidebar.pos': 'POS',
    'sidebar.inventory': 'Inventory',
    'sidebar.categories': 'Categories',
    'sidebar.purchases': 'Purchases',
    'sidebar.invoices': 'Invoices',
    'sidebar.salesReports': 'Sales Reports',
    'sidebar.customers': 'Customers',
    'sidebar.rooms': 'Rooms',
    'sidebar.checkin': 'Check-In',
    'sidebar.checkout': 'Check-Out',
    'sidebar.bookings': 'Bookings',
    'sidebar.silentCheckin': 'Silent Check-In',
    'sidebar.stayReports': 'Stay Reports',
    'sidebar.hotelReports': 'Hotel Reports',
    'sidebar.analyticsV2': 'Analytics V2',
    'sidebar.addedToFavorites': 'Added to favorites',
    'sidebar.removedFromFavorites': 'Removed from favorites',
    'sidebar.failedToUpdateFavorite': 'Failed to update favorite',
  },
  es: {
    // Navbar
    'navbar.dashboard': 'Panel de Control',
    'navbar.search': 'Buscar',
    'navbar.settings': 'Configuración',
    'navbar.logout': 'Cerrar Sesión',
    'navbar.admin': 'Administrador',
    'navbar.superUser': 'Super Usuario',
    'navbar.silentCheckin': 'Registro Silencioso',
    'navbar.notifications': 'Notificaciones',
    'navbar.language': 'Idioma',
    
    // Common
    'common.loading': 'Cargando...',
    'common.save': 'Guardar',
    'common.cancel': 'Cancelar',
    'common.delete': 'Eliminar',
    'common.edit': 'Editar',
    'common.add': 'Agregar',
    'common.close': 'Cerrar',
    'common.confirm': 'Confirmar',
    'common.yes': 'Sí',
    'common.no': 'No',
    
    // Sidebar
    'sidebar.dashboard': 'Panel de Control',
    'sidebar.favorites': 'Favoritos',
    'sidebar.minimart': 'MiniMart',
    'sidebar.hotel': 'Hotel',
    'sidebar.adminPanel': 'Panel de Administración',
    'sidebar.pos': 'Punto de Venta',
    'sidebar.inventory': 'Inventario',
    'sidebar.categories': 'Categorías',
    'sidebar.purchases': 'Compras',
    'sidebar.invoices': 'Facturas',
    'sidebar.salesReports': 'Informes de Ventas',
    'sidebar.customers': 'Clientes',
    'sidebar.rooms': 'Habitaciones',
    'sidebar.checkin': 'Registro de Entrada',
    'sidebar.checkout': 'Registro de Salida',
    'sidebar.bookings': 'Reservas',
    'sidebar.silentCheckin': 'Registro Silencioso',
    'sidebar.stayReports': 'Informes de Estancias',
    'sidebar.hotelReports': 'Informes del Hotel',
    'sidebar.analyticsV2': 'Análisis V2',
    'sidebar.addedToFavorites': 'Agregado a favoritos',
    'sidebar.removedFromFavorites': 'Eliminado de favoritos',
    'sidebar.failedToUpdateFavorite': 'Error al actualizar favorito',
  },
  fr: {
    // Navbar
    'navbar.dashboard': 'Tableau de Bord',
    'navbar.search': 'Rechercher',
    'navbar.settings': 'Paramètres',
    'navbar.logout': 'Déconnexion',
    'navbar.admin': 'Administrateur',
    'navbar.superUser': 'Super Utilisateur',
    'navbar.silentCheckin': 'Enregistrement Silencieux',
    'navbar.notifications': 'Notifications',
    'navbar.language': 'Langue',
    
    // Common
    'common.loading': 'Chargement...',
    'common.save': 'Enregistrer',
    'common.cancel': 'Annuler',
    'common.delete': 'Supprimer',
    'common.edit': 'Modifier',
    'common.add': 'Ajouter',
    'common.close': 'Fermer',
    'common.confirm': 'Confirmer',
    'common.yes': 'Oui',
    'common.no': 'Non',
    
    // Sidebar
    'sidebar.dashboard': 'Tableau de Bord',
    'sidebar.favorites': 'Favoris',
    'sidebar.minimart': 'MiniMart',
    'sidebar.hotel': 'Hôtel',
    'sidebar.adminPanel': 'Panneau d\'Administration',
    'sidebar.pos': 'Point de Vente',
    'sidebar.inventory': 'Inventaire',
    'sidebar.categories': 'Catégories',
    'sidebar.purchases': 'Achats',
    'sidebar.invoices': 'Factures',
    'sidebar.salesReports': 'Rapports de Ventes',
    'sidebar.customers': 'Clients',
    'sidebar.rooms': 'Chambres',
    'sidebar.checkin': 'Enregistrement',
    'sidebar.checkout': 'Départ',
    'sidebar.bookings': 'Réservations',
    'sidebar.silentCheckin': 'Enregistrement Silencieux',
    'sidebar.stayReports': 'Rapports de Séjours',
    'sidebar.hotelReports': 'Rapports de l\'Hôtel',
    'sidebar.analyticsV2': 'Analyses V2',
    'sidebar.addedToFavorites': 'Ajouté aux favoris',
    'sidebar.removedFromFavorites': 'Retiré des favoris',
    'sidebar.failedToUpdateFavorite': 'Échec de la mise à jour du favori',
  },
  hi: {
    // Navbar
    'navbar.dashboard': 'डैशबोर्ड',
    'navbar.search': 'खोजें',
    'navbar.settings': 'सेटिंग्स',
    'navbar.logout': 'लॉग आउट',
    'navbar.admin': 'व्यवस्थापक',
    'navbar.superUser': 'सुपर उपयोगकर्ता',
    'navbar.silentCheckin': 'साइलेंट चेक-इन',
    'navbar.notifications': 'सूचनाएं',
    'navbar.language': 'भाषा',
    
    // Common
    'common.loading': 'लोड हो रहा है...',
    'common.save': 'सहेजें',
    'common.cancel': 'रद्द करें',
    'common.delete': 'हटाएं',
    'common.edit': 'संपादित करें',
    'common.add': 'जोड़ें',
    'common.close': 'बंद करें',
    'common.confirm': 'पुष्टि करें',
    'common.yes': 'हाँ',
    'common.no': 'नहीं',
    
    // Sidebar
    'sidebar.dashboard': 'डैशबोर्ड',
    'sidebar.favorites': 'पसंदीदा',
    'sidebar.minimart': 'मिनीमार्ट',
    'sidebar.hotel': 'होटल',
    'sidebar.adminPanel': 'व्यवस्थापक पैनल',
    'sidebar.pos': 'पीओएस',
    'sidebar.inventory': 'इन्वेंटरी',
    'sidebar.categories': 'श्रेणियां',
    'sidebar.purchases': 'खरीदारी',
    'sidebar.invoices': 'चालान',
    'sidebar.salesReports': 'बिक्री रिपोर्ट',
    'sidebar.customers': 'ग्राहक',
    'sidebar.rooms': 'कमरे',
    'sidebar.checkin': 'चेक-इन',
    'sidebar.checkout': 'चेक-आउट',
    'sidebar.bookings': 'बुकिंग',
    'sidebar.silentCheckin': 'साइलेंट चेक-इन',
    'sidebar.stayReports': 'रहने की रिपोर्ट',
    'sidebar.hotelReports': 'होटल रिपोर्ट',
    'sidebar.analyticsV2': 'एनालिटिक्स V2',
    'sidebar.addedToFavorites': 'पसंदीदा में जोड़ा गया',
    'sidebar.removedFromFavorites': 'पसंदीदा से हटाया गया',
    'sidebar.failedToUpdateFavorite': 'पसंदीदा अपडेट करने में विफल',
  },
  ar: {
    // Navbar
    'navbar.dashboard': 'لوحة التحكم',
    'navbar.search': 'بحث',
    'navbar.settings': 'الإعدادات',
    'navbar.logout': 'تسجيل الخروج',
    'navbar.admin': 'المسؤول',
    'navbar.superUser': 'مستخدم فائق',
    'navbar.silentCheckin': 'تسجيل دخول صامت',
    'navbar.notifications': 'الإشعارات',
    'navbar.language': 'اللغة',
    
    // Common
    'common.loading': 'جاري التحميل...',
    'common.save': 'حفظ',
    'common.cancel': 'إلغاء',
    'common.delete': 'حذف',
    'common.edit': 'تعديل',
    'common.add': 'إضافة',
    'common.close': 'إغلاق',
    'common.confirm': 'تأكيد',
    'common.yes': 'نعم',
    'common.no': 'لا',
    
    // Sidebar
    'sidebar.dashboard': 'لوحة التحكم',
    'sidebar.favorites': 'المفضلة',
    'sidebar.minimart': 'ميني مارت',
    'sidebar.hotel': 'الفندق',
    'sidebar.adminPanel': 'لوحة الإدارة',
    'sidebar.pos': 'نقطة البيع',
    'sidebar.inventory': 'المخزون',
    'sidebar.categories': 'الفئات',
    'sidebar.purchases': 'المشتريات',
    'sidebar.invoices': 'الفواتير',
    'sidebar.salesReports': 'تقارير المبيعات',
    'sidebar.customers': 'العملاء',
    'sidebar.rooms': 'الغرف',
    'sidebar.checkin': 'تسجيل الوصول',
    'sidebar.checkout': 'تسجيل المغادرة',
    'sidebar.bookings': 'الحجوزات',
    'sidebar.silentCheckin': 'تسجيل دخول صامت',
    'sidebar.stayReports': 'تقارير الإقامة',
    'sidebar.hotelReports': 'تقارير الفندق',
    'sidebar.analyticsV2': 'التحليلات V2',
    'sidebar.addedToFavorites': 'تمت الإضافة إلى المفضلة',
    'sidebar.removedFromFavorites': 'تمت الإزالة من المفضلة',
    'sidebar.failedToUpdateFavorite': 'فشل تحديث المفضلة',
  },
};

const languageNames: Record<Language, string> = {
  en: 'English',
  es: 'Español',
  fr: 'Français',
  hi: 'हिन्दी',
  ar: 'العربية',
};

export function LanguageProvider({ children }: { children: ReactNode }) {
  const getStoredLanguage = (): Language => {
    if (typeof window === 'undefined') return 'en';
    const stored = localStorage.getItem('language');
    return (stored === 'en' || stored === 'es' || stored === 'fr' || stored === 'hi' || stored === 'ar') 
      ? stored as Language 
      : 'en';
  };

  const [language, setLanguageState] = useState<Language>(getStoredLanguage);

  const setLanguage = (lang: Language) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('language', lang);
      setLanguageState(lang);
      // Update HTML lang attribute
      document.documentElement.lang = lang;
      // Update dir attribute for RTL languages
      if (lang === 'ar') {
        document.documentElement.dir = 'rtl';
      } else {
        document.documentElement.dir = 'ltr';
      }
    }
  };

  // Initialize language on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const stored = localStorage.getItem('language');
    const lang = (stored === 'en' || stored === 'es' || stored === 'fr' || stored === 'hi' || stored === 'ar') 
      ? stored as Language 
      : 'en';
    
    setLanguageState(lang);
    document.documentElement.lang = lang;
    if (lang === 'ar') {
      document.documentElement.dir = 'rtl';
    } else {
      document.documentElement.dir = 'ltr';
    }
  }, []);

  const t = (key: string): string => {
    return translations[language]?.[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

export { languageNames };
