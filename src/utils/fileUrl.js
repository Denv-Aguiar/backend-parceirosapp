function buildFileUrl(relativePath) {
  if (!relativePath) return null;
  const base = process.env.APP_URL || `http://localhost:${process.env.PORT || 3333}`;
  const normalized = relativePath.startsWith("/") ? relativePath : `/${relativePath}`;
  return `${base}${normalized}`;
}

module.exports = { buildFileUrl };
