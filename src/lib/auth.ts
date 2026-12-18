export function normalizeMozPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("258") && digits.length === 12) {
    return `+${digits}`;
  }
  if (digits.length === 9 && digits.startsWith("8")) {
    return `+258${digits}`;
  }
  return `+${digits}`;
}

/**
 * Converte telefone (+25884xxxxxxx) num identificador interno para Auth sem custo de SMS.
 */
export function phoneToAuthEmail(rawPhone: string): string {
  const normalized = normalizeMozPhone(rawPhone).replace("+", "");
  return `${normalized}@avicola.local`;
}
