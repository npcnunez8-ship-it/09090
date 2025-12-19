const { readDb, writeDb } = require('./db');

const sanitizeNumber = (value, min = 1, max = 5) => {
  const num = Number(value);
  if (Number.isNaN(num)) return null;
  return Math.min(Math.max(num, min), max);
};

const buildRatingSummary = (snack, ratingEntries = []) => {
  const base = snack.ratings || { taste: 0, spiciness: 0, uniqueness: 0, count: 0 };
  const totalTaste = base.taste * (base.count || 0) + ratingEntries.reduce((acc, r) => acc + (r.taste || 0), 0);
  const totalSpice = base.spiciness * (base.count || 0) + ratingEntries.reduce((acc, r) => acc + (r.spiciness || 0), 0);
  const totalUnique = base.uniqueness * (base.count || 0) + ratingEntries.reduce((acc, r) => acc + (r.uniqueness || 0), 0);
  const count = (base.count || 0) + ratingEntries.length;

  if (count === 0) {
    return { taste: 0, spiciness: 0, uniqueness: 0, count: 0 };
  }

  return {
    taste: Number((totalTaste / count).toFixed(1)),
    spiciness: Number((totalSpice / count).toFixed(1)),
    uniqueness: Number((totalUnique / count).toFixed(1)),
    count
  };
};

const listSnacks = () => {
  const db = readDb();
  return db.snacks.map((snack) => {
    const ratingEntries = db.ratings[snack.id] || [];
    const summary = buildRatingSummary(snack, ratingEntries);
    return { ...snack, ratingSummary: summary };
  });
};

const getSnack = (id) => {
  const db = readDb();
  const snack = db.snacks.find((s) => s.id === id);
  if (!snack) return null;
  const ratingEntries = db.ratings[id] || [];
  const summary = buildRatingSummary(snack, ratingEntries);
  return { snack, ratingSummary: summary, ratingEntries };
};

const addSnack = (data) => {
  const required = ['name', 'country', 'description', 'type', 'imageUrl'];
  for (const field of required) {
    if (!data[field]) {
      return { error: `Missing field: ${field}` };
    }
  }

  const db = readDb();
  const nextId = db.snacks.reduce((max, snack) => Math.max(max, snack.id), 0) + 1;

  const newSnack = {
    id: nextId,
    name: data.name,
    country: data.country,
    description: data.description,
    type: data.type,
    imageUrl: data.imageUrl,
    photographer: data.photographer || 'Photo by User',
    tags: Array.isArray(data.tags) && data.tags.length ? data.tags : [data.type],
    ratings: {
      taste: sanitizeNumber(data.taste, 1, 5) || 3,
      spiciness: sanitizeNumber(data.spiciness, 1, 5) || 1,
      uniqueness: sanitizeNumber(data.uniqueness, 1, 5) || 3,
      count: 1
    }
  };

  db.snacks.push(newSnack);
  writeDb(db);

  return newSnack;
};

const addRating = (snackId, rating) => {
  const taste = sanitizeNumber(rating.taste);
  const spiciness = sanitizeNumber(rating.spiciness);
  const uniqueness = sanitizeNumber(rating.uniqueness);

  if ([taste, spiciness, uniqueness].some((v) => v === null)) {
    return { error: 'Ratings must be numbers between 1 and 5' };
  }

  const db = readDb();
  const snack = db.snacks.find((s) => s.id === snackId);
  if (!snack) {
    return { error: 'Snack not found' };
  }

  if (!db.ratings[snackId]) {
    db.ratings[snackId] = [];
  }

  db.ratings[snackId].push({
    taste,
    spiciness,
    uniqueness,
    timestamp: Date.now()
  });

  writeDb(db);

  const ratingEntries = db.ratings[snackId];
  const summary = buildRatingSummary(snack, ratingEntries);
  return { summary, entries: ratingEntries };
};

const getRatings = (snackId) => {
  const db = readDb();
  const snack = db.snacks.find((s) => s.id === snackId);
  if (!snack) {
    return { error: 'Snack not found' };
  }
  const ratingEntries = db.ratings[snackId] || [];
  const summary = buildRatingSummary(snack, ratingEntries);
  return { summary, entries: ratingEntries };
};

const addComment = (snackId, comment) => {
  if (!comment || !comment.text) {
    return { error: 'Comment text is required' };
  }

  const db = readDb();
  const snack = db.snacks.find((s) => s.id === snackId);
  if (!snack) {
    return { error: 'Snack not found' };
  }

  if (!db.comments[snackId]) {
    db.comments[snackId] = [];
  }

  const newComment = {
    text: comment.text.trim(),
    author: comment.author || 'Anonymous',
    timestamp: Date.now()
  };

  db.comments[snackId].push(newComment);
  writeDb(db);

  return db.comments[snackId];
};

const getComments = (snackId) => {
  const db = readDb();
  const snack = db.snacks.find((s) => s.id === snackId);
  if (!snack) {
    return { error: 'Snack not found' };
  }
  return db.comments[snackId] || [];
};

const computeOverallAverage = (summary) => {
  if (!summary || summary.count === 0) return 0;
  return Number(((summary.taste + summary.spiciness + summary.uniqueness) / 3).toFixed(2));
};

const getLeaderboard = () => {
  const snacks = listSnacks();

  const topRated = [...snacks].sort((a, b) => computeOverallAverage(b.ratingSummary) - computeOverallAverage(a.ratingSummary));

  const spiciest = [...snacks].sort((a, b) => b.ratingSummary.spiciness - a.ratingSummary.spiciness);

  const mostUnique = [...snacks].sort((a, b) => b.ratingSummary.uniqueness - a.ratingSummary.uniqueness);

  const byCountry = Object.values(
    snacks.reduce((acc, snack) => {
      if (!acc[snack.country]) {
        acc[snack.country] = [];
      }
      acc[snack.country].push(snack);
      return acc;
    }, {})
  )
    .map((countrySnacks) => countrySnacks.sort((a, b) => computeOverallAverage(b.ratingSummary) - computeOverallAverage(a.ratingSummary))[0])
    .sort((a, b) => computeOverallAverage(b.ratingSummary) - computeOverallAverage(a.ratingSummary));

  const sweetFoods = snacks
    .filter((snack) => snack.type === 'dessert' || (snack.tags || []).includes('sweet'))
    .sort((a, b) => computeOverallAverage(b.ratingSummary) - computeOverallAverage(a.ratingSummary));

  return {
    topRated,
    spiciest,
    mostUnique,
    byCountry,
    sweetFoods
  };
};

module.exports = {
  listSnacks,
  getSnack,
  addSnack,
  addRating,
  getRatings,
  addComment,
  getComments,
  getLeaderboard,
  computeOverallAverage
};

