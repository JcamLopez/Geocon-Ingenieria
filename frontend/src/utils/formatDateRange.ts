const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

/** "2025-03" → "Mar 2025" */
function formatMonth(value: string) {
  const [year, month] = value.split('-');
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

/** "Mar 2025 – Jun 2025" o "Mar 2025 – En ejecución". */
export function formatDateRange(project: {
  startDate: string;
  isOngoing: boolean;
  endDate: string | null;
}) {
  const end = project.isOngoing || !project.endDate ? 'En ejecución' : formatMonth(project.endDate);
  return `${formatMonth(project.startDate)} – ${end}`;
}
