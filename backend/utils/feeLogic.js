const LATE_FINE_AMOUNT = 500;

const addDays = (date, days) => {
  const source = date instanceof Date ? date : new Date(date);
  const year = source.getFullYear();
  const month = source.getMonth();
  const day = source.getDate();
  return new Date(Date.UTC(year, month, day + days));
};

const calculateDueDate = (generationDate) => addDays(generationDate, 7);

const calculateFeeAmount = ({ currentAmount, previousUnpaidAmount = 0, includeLateFine = false }) => {
  const total = Number(currentAmount || 0) + Number(previousUnpaidAmount || 0);
  return includeLateFine ? total + LATE_FINE_AMOUNT : total;
};

const getMonthLabel = (value) => {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};

module.exports = {
  LATE_FINE_AMOUNT,
  calculateDueDate,
  calculateFeeAmount,
  getMonthLabel,
};
