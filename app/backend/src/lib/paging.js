// Turns ?page=&limit= into safe integers.
module.exports = q => {
  const limit = Math.min(Math.max(parseInt(q.limit, 10) || 10, 1), 100);
  const page = Math.max(parseInt(q.page, 10) || 1, 1);
  return { limit, offset: (page - 1) * limit };
};
