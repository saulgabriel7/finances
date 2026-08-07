import { Globe } from "lucide-react";
import { cn } from "@/lib/utils";

export type CountryInfo = {
  name: string;
  flag: string;
  currency: string;
  symbol: string;
};

export const countryList: CountryInfo[] = [
  // Países Principais & América do Sul
  { name: "Brasil", flag: "🇧🇷", currency: "BRL", symbol: "R$" },
  { name: "Estados Unidos", flag: "🇺🇸", currency: "USD", symbol: "$" },
  { name: "Espanha", flag: "🇪🇸", currency: "EUR", symbol: "€" },
  { name: "França", flag: "🇫🇷", currency: "EUR", symbol: "€" },
  { name: "Portugal", flag: "🇵🇹", currency: "EUR", symbol: "€" },
  { name: "Itália", flag: "🇮🇹", currency: "EUR", symbol: "€" },
  { name: "Alemanha", flag: "🇩🇪", currency: "EUR", symbol: "€" },
  { name: "Reino Unido", flag: "🇬🇧", currency: "GBP", symbol: "£" },
  { name: "Japão", flag: "🇯🇵", currency: "JPY", symbol: "¥" },
  { name: "Argentina", flag: "🇦🇷", currency: "ARS", symbol: "$" },
  { name: "Chile", flag: "🇨🇱", currency: "CLP", symbol: "$" },
  { name: "México", flag: "🇲🇽", currency: "MXN", symbol: "$" },
  { name: "Canadá", flag: "🇨🇦", currency: "CAD", symbol: "$" },
  { name: "Austrália", flag: "🇦🇺", currency: "AUD", symbol: "$" },
  { name: "Suíça", flag: "🇨🇭", currency: "CHF", symbol: "CHF" },
  { name: "Angola", flag: "🇦🇴", currency: "AOA", symbol: "Kz" },
  { name: "Moçambique", flag: "🇲🇿", currency: "MZN", symbol: "MT" },
  { name: "África do Sul", flag: "🇿🇦", currency: "ZAR", symbol: "R" },
  { name: "Índia", flag: "🇮🇳", currency: "INR", symbol: "₹" },
  { name: "Peru", flag: "🇵🇪", currency: "PEN", symbol: "S/" },
  { name: "Colômbia", flag: "🇨🇴", currency: "COP", symbol: "$" },
  { name: "Paraguai", flag: "🇵🇾", currency: "PYG", symbol: "₲" },
  { name: "Uruguai", flag: "🇺🇾", currency: "UYU", symbol: "$" },
  { name: "Bolívia", flag: "🇧🇴", currency: "BOB", symbol: "Bs." },
  { name: "Equador", flag: "🇪🇨", currency: "USD", symbol: "$" },
  { name: "Venezuela", flag: "🇻🇪", currency: "VES", symbol: "Bs." },

  // Países e Territórios do Caribe
  { name: "República Dominicana", flag: "🇩🇴", currency: "DOP", symbol: "RD$" },
  { name: "Haiti", flag: "🇭🇹", currency: "HTG", symbol: "G" },
  { name: "Cuba", flag: "🇨🇺", currency: "CUP", symbol: "$" },
  { name: "Jamaica", flag: "🇯🇲", currency: "JMD", symbol: "J$" },
  { name: "Porto Rico", flag: "🇵🇷", currency: "USD", symbol: "$" },
  { name: "Granada", flag: "🇬🇩", currency: "XCD", symbol: "EC$" },
  { name: "Bahamas", flag: "🇧🇸", currency: "BSD", symbol: "B$" },
  { name: "Barbados", flag: "🇧🇧", currency: "BBD", symbol: "Bds$" },
  { name: "Trindade e Tobago", flag: "🇹🇹", currency: "TTD", symbol: "TT$" },
  { name: "Curaçao", flag: "🇨🇼", currency: "ANG", symbol: "NAƒ" },
  { name: "Aruba", flag: "🇦🇼", currency: "AWG", symbol: "Afl." },
  { name: "Santa Lúcia", flag: "🇱🇨", currency: "XCD", symbol: "EC$" },
  { name: "São Vicente e Granadinas", flag: "🇻🇨", currency: "XCD", symbol: "EC$" },
  { name: "Antígua e Barbuda", flag: "🇦🇬", currency: "XCD", symbol: "EC$" },
  { name: "São Cristóvão e Nevis", flag: "🇰🇳", currency: "XCD", symbol: "EC$" },
  { name: "Dominica", flag: "🇩🇲", currency: "XCD", symbol: "EC$" },
  { name: "Belize", flag: "🇧🇿", currency: "BZD", symbol: "BZ$" },
  { name: "Guiana", flag: "🇬🇾", currency: "GYD", symbol: "G$" },
  { name: "Suriname", flag: "🇸🇷", currency: "SRD", symbol: "Sr$" },
  { name: "Guadalupe", flag: "🇬🇵", currency: "EUR", symbol: "€" },
  { name: "Martinica", flag: "🇲🇶", currency: "EUR", symbol: "€" },
  { name: "Ilhas Cayman", flag: "🇰🇾", currency: "KYD", symbol: "CI$" },
  { name: "Ilhas Virgens", flag: "🇻🇮", currency: "USD", symbol: "$" },
];

function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function getCountryInfo(countryName?: string | null): CountryInfo | null {
  if (!countryName) return null;
  const target = normalize(countryName.trim());

  // Busca exata ou parcial normalizada
  return (
    countryList.find((c) => {
      const normName = normalize(c.name);
      return normName === target || normName.includes(target) || target.includes(normName);
    }) ?? null
  );
}

export function CountryFlagAvatar({ country, className }: { country?: string | null; className?: string }) {
  const info = getCountryInfo(country);

  return (
    <span
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-lg font-semibold text-secondary-foreground shadow-xs transition-transform hover:scale-105",
        className,
      )}
      title={info ? `${info.name} (${info.currency})` : country || "País da missão"}
      aria-label={info ? `Bandeira de ${info.name}` : "Bandeira do país"}
    >
      {info ? info.flag : <Globe className="size-5 text-muted-foreground" />}
    </span>
  );
}

export const countrySuggestions = countryList.map((c) => c.name);
