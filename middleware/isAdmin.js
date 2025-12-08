const Usuario = require("../models/Usuario");

module.exports = async function (req, res, next) {
  try {
    const usuario = await Usuario.findById(req.uid);
    if (!usuario) {
      return res.status(404).json({ msg: "Usuario no encontrado" });
    }
    if (usuario.rol !== "ADMIN_ROLE") {
      return res
        .status(403)
        .json({ msg: "Acceso denegado. Se requiere rol de administrador" });
    }
    next();
  } catch (err) {
    return res.status(500).json({ msg: "Error al verificar permisos" });
  }
};
