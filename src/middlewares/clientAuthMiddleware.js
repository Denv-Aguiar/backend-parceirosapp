const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ error: 'Token nao fornecido' });
  }

  const [, token] = authHeader.split(' ');

  if (!token) {
    return res.status(401).json({ error: 'Token mal formatado' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Verifica se e token de cliente (nao de loja/admin)
    if (!decoded.clientId) {
      return res.status(401).json({ error: 'Token invalido para cliente' });
    }

    req.clientId = decoded.clientId;
    req.clientEmail = decoded.email;

    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Token invalido ou expirado' });
  }
};
