import { useTranslation } from 'react-i18next';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const LANGUAGES = [
  { code: 'vi', label: 'Tiếng Việt', short: 'VI' },
  { code: 'en', label: 'English', short: 'EN' },
];

export function LanguageSwitcher({ className }) {
  const { i18n } = useTranslation();
  const currentLang = i18n.language?.startsWith('en') ? 'en' : 'vi';
  const active = LANGUAGES.find((l) => l.code === currentLang) || LANGUAGES[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            'inline-flex items-center gap-1.5 h-8 px-2.5 bg-white/95 dark:bg-card/95 hover:bg-muted/70 backdrop-blur-xs border border-border/80 rounded-none shadow-2xs select-none cursor-pointer transition-colors text-[12px] font-medium text-foreground focus:outline-none',
            className,
          )}
          data-node-id="language-switcher"
          aria-label={currentLang === 'en' ? 'Select language' : 'Chọn ngôn ngữ'}
        >
          <Globe className="size-3.5 text-muted-foreground shrink-0" />
          <span className="hidden sm:inline">{active.label}</span>
          <span className="sm:hidden">{active.short}</span>
          <ChevronDown className="size-3 text-muted-foreground shrink-0" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-40 p-1 rounded-none border border-border bg-white dark:bg-card shadow-xl z-50 text-foreground"
      >
        {LANGUAGES.map((lang) => {
          const isSelected = currentLang === lang.code;
          return (
            <DropdownMenuItem
              key={lang.code}
              onClick={() => i18n.changeLanguage(lang.code)}
              className="flex items-center justify-between h-8 px-2.5 text-[12.5px] rounded-none cursor-pointer hover:bg-muted/60"
            >
              <span className={cn(isSelected && 'font-semibold')}>{lang.label}</span>
              {isSelected && <Check className="size-3.5 text-[#1447e6] shrink-0" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default LanguageSwitcher;
