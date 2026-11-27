import { normalizePlate } from './formatters';

const PLATE_REGEX = /^[A-Z]{3}([0-9]{4}|[0-9][A-Z][0-9]{2})$/;

export function validateRequiredText(value: string, label: string, minLength = 2): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return `Informe ${label}.`;
  }
  if (trimmed.length < minLength) {
    return `${label} deve ter pelo menos ${minLength} caracteres.`;
  }
  return null;
}

export function validatePhone(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  if (!digits) {
    return 'Informe o telefone do cliente.';
  }
  if (digits.length < 10 || digits.length > 11) {
    return 'Informe um telefone válido com DDD (10 ou 11 dígitos).';
  }
  return null;
}

export function validatePlate(value: string): string | null {
  const clean = normalizePlate(value);
  if (!clean) {
    return 'Informe a placa do veículo.';
  }
  if (!PLATE_REGEX.test(clean)) {
    return 'Placa inválida. Utilize o padrão ABC-1234 ou Mercosul ABC1D23.';
  }
  return null;
}

export function validateDate(value: string): string | null {
  if (!value.trim()) {
    return 'Informe a data do atendimento.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return 'Data em formato inválido.';
  }
  return null;
}
