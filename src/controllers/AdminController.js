// CORRIGIDO: Importa o objeto de modelos do index.js e desestrutura o modelo Admin instanciado.
const { Admin } = require("../models"); 
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

module.exports = {
  async login(req, res) {
    try {
      const { email, password } = req.body;

      // Verifica se enviou email e senha
      if (!email || !password) {
        return res
          .status(400)
          .json({ error: "Email e senha são obrigatórios." });
      }

      // Busca admin no banco - AGORA FUNCIONA porque Admin é um modelo Sequelize válido
      const admin = await Admin.findOne({ where: { email } });

      if (!admin) {
        return res.status(404).json({ error: "Administrador não encontrado." });
      }

      // Compara senha
      const senhaCorreta = await bcrypt.compare(password, admin.senha_hash);

      if (!senhaCorreta) {
        return res.status(401).json({ error: "Senha incorreta." });
      }

      // Gera JWT
      const token = jwt.sign(
        {
          id: admin.id,
          email: admin.email,
          role: "admin",
        },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
      );

      return res.json({
        message: "Login realizado com sucesso!",
        admin: {
          id: admin.id,
          nome: admin.nome,
          email: admin.email,
        },
        token,
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: "Erro interno no servidor." });
    }
  },
};