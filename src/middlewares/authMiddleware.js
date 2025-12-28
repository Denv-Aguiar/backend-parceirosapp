const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader)
    return res.status(401).json({ error: "Token não fornecido." });

  const [bearer, token] = authHeader.split(" ");

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "super_secreto_2025"
    );

    req.userId = decoded.id || decoded.sub;
    req.storeId = decoded.storeId; // Adiciona storeId do token

    return next();
  } catch (err) {
    return res.status(401).json({ error: "Token inválido." });
  }
};
