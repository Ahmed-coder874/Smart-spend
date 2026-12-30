const { randomUUID } = require('crypto');

/**
 * Generates realistic sample expenses on first run only (when no data file exists).
 * Dates are anchored relative to today so dashboard monthly charts always look populated.
 */
function buildSeedExpenses() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed

  // Helper: builds a YYYY-MM-DD string for a given month offset and day (clamped to month length)
  const isoDate = (monthOffset, day) => {
    const target = new Date(year, month + monthOffset, 1);
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    const safeDay = Math.min(day, lastDay);
    const y = target.getFullYear();
    const m = String(target.getMonth() + 1).padStart(2, '0');
    const d = String(safeDay).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const samples = [
    // Current month
    { title: 'Monthly Apartment Rent', amount: 14500, category: 'Rent', dayOffset: 0, day: 1, description: 'Monthly rent payment for 2BHK apartment' },
    { title: 'Supermarket Groceries', amount: 2840.5, category: 'Food', dayOffset: 0, day: 3, description: 'Weekly groceries, fruits and dairy items' },
    { title: 'Electricity & Water Bill', amount: 1650, category: 'Bills', dayOffset: 0, day: 5, description: 'Monthly utility bill payment' },
    { title: 'Metro & Cab Commute', amount: 920, category: 'Travel', dayOffset: 0, day: 6, description: 'Daily commute passes and cab rides' },
    { title: 'Movie Night with Friends', amount: 780, category: 'Entertainment', dayOffset: 0, day: 8, description: 'Movie tickets and snacks' },
    { title: 'Online Course Subscription', amount: 1499, category: 'Education', dayOffset: 0, day: 10, description: 'Cloud computing certification course' },
    { title: 'Pharmacy & Medicines', amount: 540, category: 'Healthcare', dayOffset: 0, day: 12, description: 'Vitamins and first-aid supplies' },
    { title: 'Dinner at Italian Bistro', amount: 1350, category: 'Food', dayOffset: 0, day: 14, description: 'Weekend dinner outing' },
    // Previous month (-1)
    { title: 'House Rent', amount: 14500, category: 'Rent', dayOffset: -1, day: 1, description: 'Monthly apartment rent' },
    { title: 'Weekend Mall Shopping', amount: 3250, category: 'Shopping', dayOffset: -1, day: 4, description: 'Clothes and shoes' },
    { title: 'Internet & Mobile Recharge', amount: 1180, category: 'Bills', dayOffset: -1, day: 7, description: 'Broadband and prepaid mobile plans' },
    { title: 'Grocery Restock', amount: 3120, category: 'Food', dayOffset: -1, day: 12, description: 'Monthly pantry restocking' },
    { title: 'Dental Checkup', amount: 1200, category: 'Healthcare', dayOffset: -1, day: 18, description: 'Routine dental cleaning' },
    { title: 'Weekend Trip Fuel', amount: 2100, category: 'Travel', dayOffset: -1, day: 22, description: 'Fuel for weekend road trip' },
    { title: 'Concert Tickets', amount: 1800, category: 'Entertainment', dayOffset: -1, day: 26, description: 'Live music event pass' },
    // Two months ago (-2)
    { title: 'House Rent', amount: 14500, category: 'Rent', dayOffset: -2, day: 1, description: 'Monthly apartment rent' },
    { title: 'Semester Textbooks', amount: 2450, category: 'Education', dayOffset: -2, day: 3, description: 'Reference books for lab courses' },
    { title: 'Restaurant Brunch', amount: 1680, category: 'Food', dayOffset: -2, day: 9, description: 'Sunday brunch buffet' },
    { title: 'New Wireless Earbuds', amount: 2999, category: 'Shopping', dayOffset: -2, day: 15, description: 'Noise-cancelling earbuds' },
    { title: 'Electricity Bill', amount: 1420, category: 'Bills', dayOffset: -2, day: 19, description: 'Monthly power bill' },
    { title: 'Bus Pass Renewal', amount: 650, category: 'Travel', dayOffset: -2, day: 25, description: 'Monthly city bus pass' },
    // Three months ago (-3)
    { title: 'House Rent', amount: 14500, category: 'Rent', dayOffset: -3, day: 1, description: 'Monthly apartment rent' },
    { title: 'Gym Membership', amount: 1800, category: 'Healthcare', dayOffset: -3, day: 2, description: 'Monthly gym subscription' },
    { title: 'Home Decor Items', amount: 1450, category: 'Others', dayOffset: -3, day: 11, description: 'Desk lamp and organizers' },
    { title: 'Streaming Subscriptions', amount: 649, category: 'Entertainment', dayOffset: -3, day: 16, description: 'OTT and music streaming plans' },
    { title: 'Groceries & Snacks', amount: 2690, category: 'Food', dayOffset: -3, day: 21, description: 'Monthly grocery haul' },
    // Four & five months ago for a full 6-month chart
    { title: 'House Rent', amount: 14000, category: 'Rent', dayOffset: -4, day: 1, description: 'Monthly apartment rent' },
    { title: 'Train Tickets Home', amount: 1860, category: 'Travel', dayOffset: -4, day: 13, description: 'Round-trip train fare' },
    { title: 'Casual Wear Haul', amount: 2750, category: 'Shopping', dayOffset: -4, day: 20, description: 'T-shirts and jeans' },
    { title: 'House Rent', amount: 14000, category: 'Rent', dayOffset: -5, day: 1, description: 'Monthly apartment rent' },
    { title: 'Workshop Fee', amount: 950, category: 'Education', dayOffset: -5, day: 8, description: 'Weekend coding workshop registration' },
    { title: 'Cafe Catch-up', amount: 640, category: 'Food', dayOffset: -5, day: 17, description: 'Coffee and pastries with classmates' },
  ];

  const baseTime = Date.now();
  return samples.map((item, index) => {
    // Spread createdAt timestamps deterministically so "recent" ordering is stable
    const timestamp = new Date(baseTime - (samples.length - index) * 60000).toISOString();
    return {
      id: randomUUID(),
      title: item.title,
      amount: Math.round(item.amount * 100) / 100,
      category: item.category,
      date: isoDate(item.dayOffset, item.day),
      description: item.description,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  });
}

module.exports = { buildSeedExpenses };
