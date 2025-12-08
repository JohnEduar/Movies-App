const { Router } = require("express");
const { check, validationResult } = require("express-validator");
const jwt = require("jsonwebtoken");
const Usuario = require("../models/Usuario");
const auth = require("../middleware/auth");
const isAdmin = require("../middleware/isAdmin");

const router = Router();

// Registro de usuario
router.post(
  "/register",
  [
    check("nombre").notEmpty().withMessage("El nombre es obligatorio"),
    check("email").isEmail().withMessage("Email inválido"),
    check("password")
      .isLength({ min: 6 })
      .withMessage("La contraseña debe tener al menos 6 caracteres"),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    try {
      const { nombre, email, password } = req.body;
      let usuario = await Usuario.findOne({ email });
      if (usuario)
        return res.status(400).json({ msg: "El email ya está registrado" });
      usuario = new Usuario({ nombre, email, password });
      await usuario.save();
      const payload = { uid: usuario._id };
      const token = jwt.sign(payload, process.env.JWT_SECRET || "change_me", {
        expiresIn: "2h",
      });
      const usuarioResp = usuario.toObject();
      delete usuarioResp.password;
      res.status(201).json({ usuario: usuarioResp, token });
    } catch (error) {
      res
        .status(500)
        .json({ msg: "Error al registrar usuario", error: error.message });
    }
  }
);

// Login
router.post(
  "/login",
  [
    check("email").isEmail().withMessage("Email inválido"),
    check("password").notEmpty().withMessage("La contraseña es obligatoria"),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    try {
      const { email, password } = req.body;
      const usuario = await Usuario.findOne({ email });
      if (!usuario)
        return res
          .status(400)
          .json({ msg: "Usuario o contraseña incorrectos" });
      const isMatch = await usuario.comparePassword(password);
      if (!isMatch)
        return res
          .status(400)
          .json({ msg: "Usuario o contraseña incorrectos" });
      const payload = { uid: usuario._id };
      const token = jwt.sign(payload, process.env.JWT_SECRET || "change_me", {
        expiresIn: "2h",
      });
      const usuarioResp = usuario.toObject();
      delete usuarioResp.password;
      res.json({ usuario: usuarioResp, token });
    } catch (error) {
      res
        .status(500)
        .json({ msg: "Error al iniciar sesión", error: error.message });
    }
  }
);

// Obtener usuario actual (requiere autenticación)
router.get("/me", auth, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.uid).select("-password");
    if (!usuario) return res.status(404).json({ msg: "Usuario no encontrado" });
    res.json({ usuario });
  } catch (error) {
    res
      .status(500)
      .json({ msg: "Error al obtener usuario", error: error.message });
  }
});

// Obtener todos los usuarios (solo admin)
router.get("/", [auth, isAdmin], async (req, res) => {
  try {
    const usuarios = await Usuario.find()
      .select("nombre email rol estado createdAt updatedAt")
      .sort({ createdAt: -1 });
    res.json(usuarios);
  } catch (error) {
    res
      .status(500)
      .json({ msg: "Error al obtener usuarios", error: error.message });
  }
});

// Actualizar usuario (solo admin)
router.put(
  "/:id",
  [auth, isAdmin],
  [
    check("nombre")
      .optional()
      .notEmpty()
      .withMessage("El nombre no puede estar vacío"),
    check("email").optional().isEmail().withMessage("Email inválido"),
    check("rol")
      .optional()
      .isIn(["USER_ROLE", "ADMIN_ROLE"])
      .withMessage("Rol inválido"),
    check("estado")
      .optional()
      .isBoolean()
      .withMessage("Estado debe ser booleano"),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    try {
      const { id } = req.params;
      const { nombre, email, rol, estado } = req.body;

      // No permitir que se edite a sí mismo
      if (id === req.uid) {
        return res
          .status(400)
          .json({ msg: "No puedes editarte a ti mismo desde aquí" });
      }

      const usuario = await Usuario.findByIdAndUpdate(
        id,
        { nombre, email, rol, estado },
        { new: true, runValidators: true }
      ).select("-password");

      if (!usuario)
        return res.status(404).json({ msg: "Usuario no encontrado" });
      res.json(usuario);
    } catch (error) {
      res
        .status(500)
        .json({ msg: "Error al actualizar usuario", error: error.message });
    }
  }
);

// Eliminar usuario (solo admin)
router.delete("/:id", [auth, isAdmin], async (req, res) => {
  try {
    const { id } = req.params;

    // No permitir que se elimine a sí mismo
    if (id === req.uid) {
      return res.status(400).json({ msg: "No puedes eliminarte a ti mismo" });
    }

    const usuario = await Usuario.findByIdAndDelete(id);
    if (!usuario) return res.status(404).json({ msg: "Usuario no encontrado" });
    res.json({ msg: "Usuario eliminado correctamente" });
  } catch (error) {
    res
      .status(500)
      .json({ msg: "Error al eliminar usuario", error: error.message });
  }
});

// Crear usuario admin (solo admins pueden crear otros admins)
router.post(
  "/create-admin",
  [auth, isAdmin],
  [
    check("nombre").notEmpty().withMessage("El nombre es obligatorio"),
    check("email").isEmail().withMessage("Email inválido"),
    check("password")
      .isLength({ min: 6 })
      .withMessage("La contraseña debe tener al menos 6 caracteres"),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    try {
      const { nombre, email, password, rol } = req.body;
      let usuario = await Usuario.findOne({ email });
      if (usuario)
        return res.status(400).json({ msg: "El email ya está registrado" });
      usuario = new Usuario({
        nombre,
        email,
        password,
        rol: rol || "ADMIN_ROLE",
      });
      await usuario.save();
      const usuarioResp = usuario.toObject();
      delete usuarioResp.password;
      res.status(201).json({ usuario: usuarioResp });
    } catch (error) {
      res
        .status(500)
        .json({ msg: "Error al crear usuario admin", error: error.message });
    }
  }
);

module.exports = router;
