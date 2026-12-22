export function ageFromDateOfBirth(value, today = new Date()) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  const monthNow = today.getMonth() + 1;
  const dayNow = today.getDate();
  const age = today.getFullYear() - year - Number(monthNow < month || (monthNow === month && dayNow < day));
  return age >= 0 ? age : null;
}
