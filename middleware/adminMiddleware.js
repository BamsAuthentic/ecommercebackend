const admin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    return next();
  }

  res.status(403).json({ message: "Accès réservé aux administrateurs" });
};

module.exports = { admin };
