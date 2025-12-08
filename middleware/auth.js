const jwt = require("jsonwebtoken");

module.exports = function (req, res, next) {
  const token =
    req.header("x-token") ||
    (req.header("authorization") && req.header("authorization").split(" ")[1]);
  if (!token)
    return res.status(401).json({ msg: "No hay token en la petición" });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || "change_me");
    req.uid = payload.uid;
    next();
  } catch (err) {
    return res.status(401).json({ msg: "Token no válido" });
  }
};
