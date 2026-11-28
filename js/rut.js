/**
 * Utilidades de RUT Chileno (formateo + validación Módulo 11)
 * y cálculo cronológico exacto de edad.
 */
window.RutUtils = (function () {
  function cleanRut(value) {
    return String(value || '')
      .replace(/[^0-9kK]/g, '')
      .toUpperCase();
  }

  function formatRut(value) {
    const cleaned = cleanRut(value);
    if (!cleaned) return '';
    if (cleaned.length === 1) return cleaned;

    const body = cleaned.slice(0, -1);
    const dv = cleaned.slice(-1);
    const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${formattedBody}-${dv}`;
  }

  function computeDv(bodyDigits) {
    let sum = 0;
    let multiplier = 2;
    for (let i = bodyDigits.length - 1; i >= 0; i--) {
      sum += parseInt(bodyDigits.charAt(i), 10) * multiplier;
      multiplier = multiplier === 7 ? 2 : multiplier + 1;
    }
    const remainder = 11 - (sum % 11);
    if (remainder === 11) return '0';
    if (remainder === 10) return 'K';
    return String(remainder);
  }

  function validateRut(value) {
    const cleaned = cleanRut(value);
    if (!cleaned) {
      return { valid: null, message: '' };
    }
    if (cleaned.length < 7) {
      return { valid: false, message: 'RUT incompleto' };
    }
    const body = cleaned.slice(0, -1);
    const dv = cleaned.slice(-1);
    if (!/^\d+$/.test(body)) {
      return { valid: false, message: 'Formato inválido' };
    }
    const expectedDv = computeDv(body);
    if (dv === expectedDv) {
      return { valid: true, message: 'RUT válido' };
    }
    return { valid: false, message: `DV esperado: -${expectedDv}` };
  }

  function calculateAgeFromBirthdate(isoDateStr) {
    if (!isoDateStr) return null;
    const parts = isoDateStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;

    const [year, month, day] = parts;
    const today = new Date();
    const birth = new Date(year, month - 1, day);
    if (birth > today || year < 1900) return null;

    let years = today.getFullYear() - year;
    let months = today.getMonth() - (month - 1);
    const days = today.getDate() - day;

    if (months < 0 || (months === 0 && days < 0)) {
      years--;
      months += 12;
    }
    if (days < 0) {
      months = (months + 11) % 12;
    }

    if (years < 0) return null;
    if (years === 0) {
      return {
        years: 0,
        display: `${Math.max(0, months)} meses`,
        numericYears: 0
      };
    }
    return {
      years,
      display: `${years} ${years === 1 ? 'año' : 'años'}`,
      numericYears: years
    };
  }

  return {
    cleanRut,
    formatRut,
    validateRut,
    calculateAgeFromBirthdate
  };
})();
