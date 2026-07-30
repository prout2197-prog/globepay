/** Server-side virtual card generation (Luhn-valid test numbers). */

const BIN: Record<string, string> = {
  VISA: "424242",
  MASTERCARD: "553912",
};

function luhnCheckDigit(partial: string) {
  let sum = 0;
  let double = true;
  for (let i = partial.length - 1; i >= 0; i--) {
    let d = partial.charCodeAt(i) - 48;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    double = !double;
    sum += d;
  }
  return (10 - (sum % 10)) % 10;
}

function randomDigits(length: number) {
  let out = "";
  for (let i = 0; i < length; i++) out += Math.floor(Math.random() * 10).toString();
  return out;
}

export function makeActivationCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 8; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

export function generateCard(scheme: string, holder: string) {
  const bin = BIN[scheme.toUpperCase()] ?? BIN.VISA;
  const body = bin + randomDigits(15 - bin.length);
  const number = body + luhnCheckDigit(body);
  const now = new Date();
  const expiryYear = now.getFullYear() + 4;
  const expiryMonth = 1 + Math.floor(Math.random() * 12);

  return {
    number,
    last4: number.slice(-4),
    cvv: randomDigits(3),
    expiryMonth,
    expiryYear: expiryYear % 100,
    holder: holder.toUpperCase().slice(0, 26),
  };
}

export function formatCardNumber(number: string) {
  return (number.match(/.{1,4}/g) ?? []).join(" ");
}
