/**
 * calculateWage — LaborLink Wage Engine
 * No human input. Pure formula. Immutable once calculated.
 */
function calculateWage(checkIn, checkOut, agreedDailyRate, advanceDeducted = 0, consecutiveDays = 0) {
  const msWorked   = new Date(checkOut) - new Date(checkIn);
  const hoursWorked = msWorked / (1000 * 60 * 60);
  const hourlyRate  = agreedDailyRate / 8;

  // Base pay (capped at 8 hours)
  const regularHours = Math.min(hoursWorked, 8);
  const basePay      = Math.round(regularHours * hourlyRate);

  // Overtime (> 8 hours at 1.5x)
  let overtimePay = 0;
  if (hoursWorked > 8) {
    overtimePay = Math.round((hoursWorked - 8) * hourlyRate * 1.5);
  }

  // Night differential (check-in between 10 PM and 6 AM)
  let nightDiff = 0;
  const checkInHour = new Date(checkIn).getHours();
  if (checkInHour >= 22 || checkInHour < 6) {
    nightDiff = Math.round(basePay * 0.20);
  }

  // Rest day bonus (every 7th consecutive day = extra full day rate)
  let restDayBonus = 0;
  if (consecutiveDays >= 7 && consecutiveDays % 7 === 0) {
    restDayBonus = Math.round(agreedDailyRate);
  }

  const grossPay = Math.round(basePay + overtimePay + nightDiff + restDayBonus);
  const netPay   = Math.round(grossPay - advanceDeducted);

  return {
    hoursWorked:     parseFloat(hoursWorked.toFixed(2)),
    basePay,
    overtimePay,
    nightDiff,
    restDayBonus,
    grossPay,
    advanceDeducted: Math.round(advanceDeducted),
    netPay,
  };
}

module.exports = calculateWage;

// ─── Test cases ───────────────────────────────────────────────────────────────
if (require.main === module) {
  const today = '2024-08-04';

  console.log('\n── Test 1: Normal 8-hour day at ₹480/day ──');
  console.log(calculateWage(
    new Date(`${today}T07:00:00`),
    new Date(`${today}T15:00:00`),
    480, 0, 1
  ));
  // Expected: basePay=480, overtime=0, net=480

  console.log('\n── Test 2: 10.5 hours (overtime) ──');
  console.log(calculateWage(
    new Date(`${today}T07:00:00`),
    new Date(`${today}T17:30:00`),
    480, 0, 1
  ));
  // Expected: basePay=480, overtime=~135, net=~615

  console.log('\n── Test 3: Night shift (check-in at 11 PM) ──');
  console.log(calculateWage(
    new Date(`${today}T23:00:00`),
    new Date(`${today}T07:00:00.000+05:30`),
    480, 0, 1
  ));
  // Expected: nightDiff = basePay * 0.20

  console.log('\n── Test 4: 7th consecutive day (rest day bonus) ──');
  console.log(calculateWage(
    new Date(`${today}T07:00:00`),
    new Date(`${today}T15:00:00`),
    480, 0, 7
  ));
  // Expected: restDayBonus=480, net=960

  console.log('\n── Test 5: With ₹100 advance deduction ──');
  console.log(calculateWage(
    new Date(`${today}T07:00:00`),
    new Date(`${today}T15:00:00`),
    480, 100, 1
  ));
  // Expected: grossPay=480, advanceDeducted=100, netPay=380
}
