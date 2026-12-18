export function RiskBanner({ compact = false }: { compact?: boolean }) {
  return (
    <p
      className={`text-xs leading-relaxed text-[#5B665E] ${
        compact ? "" : "mt-5"
      }`}
    >
      O retorno não é garantido. Podes receber mais ou menos do que investiste,
      conforme o resultado real do lote.
    </p>
  );
}
