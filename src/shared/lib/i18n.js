import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import vi from '@/shared/locales/vi.json';
import en from '@/shared/locales/en.json';

const savedLang = localStorage.getItem('sorak-lang') || 'vi';

i18n.use(initReactI18next).init({
  resources: {
    vi: { translation: vi },
    en: { translation: en },
  },
  lng: savedLang,
  fallbackLng: 'vi',
  interpolation: {
    escapeValue: false, // React already escapes values
  },
});

i18n.on('languageChanged', (lng) => {
  localStorage.setItem('sorak-lang', lng);
  document.documentElement.lang = lng;
});

// Set initial html lang attribute
document.documentElement.lang = savedLang;

export function translateGender(gender, t) {
  if (!gender) return '—';
  const norm = String(gender).trim().toLowerCase();
  if (norm === 'nam' || norm === 'male' || norm === 'm') {
    return t ? t('common.male', 'Nam') : 'Nam';
  }
  if (norm === 'nữ' || norm === 'nu' || norm === 'female' || norm === 'f') {
    return t ? t('common.female', 'Nữ') : 'Nữ';
  }
  return gender;
}

export function translateTeacherPosition(position, t) {
  const isVi = (i18n.language || 'vi').startsWith('vi');
  if (!position) return isVi ? 'Giáo viên' : 'Teacher';
  const norm = String(position).trim().toLowerCase();
  if (norm === 'giáo viên' || norm === 'teacher' || norm === 'giáo viên mầm non') {
    return isVi ? position : norm === 'giáo viên mầm non' ? 'Preschool Teacher' : 'Teacher';
  }
  if (norm === 'chủ nhiệm' || norm === 'giáo viên chủ nhiệm' || norm === 'homeroom teacher') {
    return isVi ? position : 'Homeroom Teacher';
  }
  if (norm === 'trợ giảng' || norm === 'giáo viên bộ môn' || norm === 'assistant teacher') {
    return isVi ? position : 'Assistant Teacher';
  }
  if (norm === 'hiệu trưởng' || norm === 'principal') {
    return isVi ? position : 'Principal';
  }
  if (norm === 'phó hiệu trưởng' || norm === 'vice principal') {
    return isVi ? position : 'Vice Principal';
  }
  return t ? position : position;
}

export default i18n;
