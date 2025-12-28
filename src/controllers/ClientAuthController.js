const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { ClientUser } = require("../models");
const { buildFileUrl } = require("../utils/fileUrl");

module.exports = {
  async register(req, res) {
    try {
      const { name, email, phone, password } = req.body;

      if (!name || !email || !password) {
        return res.status(400).json({ ok: false, error: "Nome, email e senha são obrigatórios." });
      }

       const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
       if (!emailRegex.test(email)) {
         return res.status(400).json({ ok: false, error: "Email inválido." });
       }

       const strong =
         password.length >= 8 &&
         /[A-Z]/.test(password) &&
         /[a-z]/.test(password) &&
         /\d/.test(password);
       if (!strong) {
         return res
           .status(400)
           .json({ ok: false, error: "Senha fraca. Use 8+ caracteres com maiúscula, minúscula e número." });
       }

      const existing = await ClientUser.findOne({ where: { email } });
      if (existing) {
        return res.status(409).json({ ok: false, error: "E-mail já cadastrado." });
      }

      const password_hash = await bcrypt.hash(password, 10);

      const user = await ClientUser.create({
        name,
        email,
        phone: phone || null,
        password_hash,
      });

      const token = jwt.sign(
        { clientId: user.id, sub: user.id, role: "CLIENT", email: user.email },
        process.env.JWT_SECRET || "super_secreto_2025",
        { expiresIn: "7d" }
      );

      const responseUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        profile_image: user.profile_image ? buildFileUrl(user.profile_image) : null,
      };

      return res.status(201).json({ ok: true, token, user: responseUser });
    } catch (err) {
      console.error("Erro register client:", err);
      return res.status(500).json({ ok: false, error: "Erro interno ao registrar cliente." });
    }
  },

  async login(req, res) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ ok: false, error: "Email e senha são obrigatórios." });
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ ok: false, error: "Email inválido." });
      }

      const user = await ClientUser.findOne({ where: { email } });
      if (!user) {
        return res.status(401).json({ ok: false, error: "Credenciais inválidas." });
      }

      const isValid = await bcrypt.compare(password, user.password_hash);
      if (!isValid) {
        return res.status(401).json({ ok: false, error: "Credenciais inválidas." });
      }

      const token = jwt.sign(
        { clientId: user.id, sub: user.id, role: "CLIENT", email: user.email },
        process.env.JWT_SECRET || "super_secreto_2025",
        { expiresIn: "7d" }
      );

      const responseUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        profile_image: user.profile_image ? buildFileUrl(user.profile_image) : null,
      };

      return res.json({ ok: true, token, user: responseUser });
    } catch (err) {
      console.error("Erro login client:", err);
      return res.status(500).json({ ok: false, error: "Erro interno no login de cliente." });
    }
  },

  async me(req, res) {
    try {
      const clientId = req.clientId;
      if (!clientId) {
        return res.status(401).json({ ok: false, error: "Usuário não autenticado." });
      }

      const user = await ClientUser.findByPk(clientId);
      if (!user) {
        return res.status(404).json({ ok: false, error: "Usuário não encontrado." });
      }

      const responseUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        cpf: user.cpf,
        profile_image: user.profile_image ? buildFileUrl(user.profile_image) : null,
      };

      return res.json({ ok: true, user: responseUser });
    } catch (err) {
      console.error("Erro /me client:", err);
      return res.status(500).json({ ok: false, error: "Erro interno ao buscar dados do cliente." });
    }
  },

  async updateProfile(req, res) {
    try {
      const clientId = req.clientId;
      if (!clientId) {
        return res.status(401).json({ ok: false, error: "Usuário não autenticado." });
      }

      console.log("UpdateProfile - clientId:", clientId);
      console.log("UpdateProfile - body:", req.body);
      console.log("UpdateProfile - file:", req.file ? { filename: req.file.filename, size: req.file.size } : "nenhum arquivo");

      const user = await ClientUser.findByPk(clientId);
      if (!user) {
        return res.status(404).json({ ok: false, error: "Usuário não encontrado." });
      }

      // Campos de texto
      if (req.body.name) {
        user.name = req.body.name;
        console.log("Nome atualizado para:", req.body.name);
      }
      if (req.body.phone !== undefined) {
        user.phone = req.body.phone || null;
        console.log("Telefone atualizado para:", user.phone);
      }

      // Upload de foto
      if (req.file) {
        const imagePath = `/uploads/clients/${req.file.filename}`;
        user.profile_image = imagePath;
        console.log("Foto de perfil salva em:", imagePath);
      }

      await user.save();
      console.log("Usuário salvo com sucesso");

      const responseUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        profile_image: user.profile_image ? buildFileUrl(user.profile_image) : null,
      };

      return res.json({ ok: true, user: responseUser });
    } catch (err) {
      console.error("Erro updateProfile client:", err);
      return res.status(500).json({ ok: false, error: "Erro interno ao atualizar perfil." });
    }
  },

  async refreshToken(req, res) {
    try {
      const clientId = req.clientId;
      if (!clientId) {
        return res.status(401).json({ ok: false, error: "Usuário não autenticado." });
      }

      const user = await ClientUser.findByPk(clientId);
      if (!user) {
        return res.status(404).json({ ok: false, error: "Usuário não encontrado." });
      }

      // Gerar novo token
      const newToken = jwt.sign(
        { clientId: user.id, sub: user.id, role: "CLIENT", email: user.email },
        process.env.JWT_SECRET || "super_secreto_2025",
        { expiresIn: "7d" }
      );

      const responseUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        profile_image: user.profile_image ? buildFileUrl(user.profile_image) : null,
      };

      console.log("Token renovado para cliente:", user.email);

      return res.json({ ok: true, token: newToken, user: responseUser });
    } catch (err) {
      console.error("Erro refresh token client:", err);
      return res.status(500).json({ ok: false, error: "Erro ao renovar token." });
    }
  },
};
