// Bookings of every status together: { requested: 2, confirmed: 1, ... } -> 3
export const totalBookings = (numbers) =>
  Object.values(numbers.bookings).reduce((sum, count) => sum + count, 0);
