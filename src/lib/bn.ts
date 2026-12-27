const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBn(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatBdt(amount: number): string {
  return `৳${toBn(amount)}`;
}

export function formatBnDate(isoDate: string | Date | null | undefined): string {
  if (!isoDate) return "—";
  const d = typeof isoDate === "string" ? new Date(isoDate) : isoDate;
  if (Number.isNaN(d.getTime())) return "—";
  const months = [
    "জানুয়ারি",
    "ফেব্রুয়ারি",
    "মার্চ",
    "এপ্রিল",
    "মে",
    "জুন",
    "জুলাই",
    "আগস্ট",
    "সেপ্টেম্বর",
    "অক্টোবর",
    "নভেম্বর",
    "ডিসেম্বর",
  ];
  return `${toBn(d.getDate())} ${months[d.getMonth()]}, ${toBn(d.getFullYear())}`;
}

export function ageGroupLabel(ageGroup: string): {
  label: string;
  badge: string;
  description: string;
} {
  switch (ageGroup) {
    case "primary":
      return {
        label: "প্রাথমিক স্তর",
        badge: "রঙিন খেলাঘর মোড",
        description: "ছোটদের জন্য বড় ফন্ট, রঙিন ছবি ও খেলার ছলে শেখা",
      };
    case "junior":
      return {
        label: "নিম্ন মাধ্যমিক",
        badge: "বিজ্ঞান ল্যাব মোড",
        description: "হাতে-কলমে পরীক্ষা, ৩ডি মডেল ও ধাপে ধাপে ধারণা",
      };
    default:
      return {
        label: "মাধ্যমিক ও উচ্চমাধ্যমিক",
        badge: "পরীক্ষা প্রস্তুতি মোড",
        description: "বোর্ড পরীক্ষার সৃজনশীল প্রশ্ন, সূত্র ও স্পষ্ট বিশ্লেষণ",
      };
  }
}
