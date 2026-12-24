export function isValidDateOnly(value: string): boolean {
  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isAtLeast18(value: string): boolean {
  const [year, month, day] = value.split("-").map(Number);

  const today = new Date();

  let age = today.getUTCFullYear() - year;

  const birthdayHasPassed =
    today.getUTCMonth() + 1 > month ||
    (today.getUTCMonth() + 1 === month && today.getUTCDate() >= day);

  if (!birthdayHasPassed) {
    age -= 1;
  }

  return age >= 18;
}
