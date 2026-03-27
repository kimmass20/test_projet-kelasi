function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'Authentification requise' });
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.session || !req.session.userId) {
      return res.status(401).json({ error: 'Authentification requise' });
    }
    if (!roles.includes(req.session.userRole)) {
      return res.status(403).json({ error: 'Acces refuse pour ce role' });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
