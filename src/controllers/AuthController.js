const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { User, Store, ServiceProvider } = require("../models");

module.exports = {
  // =========================================================================
  // REGISTER (criar usuário + loja ou prestador)
  // =========================================================================
  async register(req, res) {
    try {
      const {
        nome,
        email,
        telefone,
        cpf,
        senha,
        tipo_usuario, // comercio | servico
        categoria,
        nome_fantasia,
        cep,
        estado,
        cidade,
        bairro,
        rua,
        numero,
        descricao,
      } = req.body;

      // Validação inicial
      if (!nome || !email || !telefone || !cpf || !senha || !tipo_usuario) {
        return res.status(400).json({ ok: false, error: "Campos obrigatórios faltando." });
      }

      if (!["comercio", "servico"].includes(tipo_usuario)) {
        return res.status(400).json({ ok: false, error: "tipo_usuario deve ser comercio ou servico." });
      }

      if (
        tipo_usuario === "comercio" &&
        (!categoria || !nome_fantasia || !estado || !cidade || !bairro || !rua || !numero)
      ) {
        return res.status(400).json({
          ok: false,
          error: "Dados obrigatórios da loja ausentes.",
        });
      }

      // Verificar se já existe email
      const existingUser = await User.findOne({ where: { email } });
      if (existingUser) {
        return res.status(400).json({ ok: false, error: "E-mail já cadastrado." });
      }

      // Criptografar senha
      const senha_hash = await bcrypt.hash(senha, 10);

      const user = await User.create({
        nome,
        email,
        telefone,
        cpf,
        senha_hash,
        tipo_usuario,
      });

      let store = null;
      let provider = null;

      // Criar loja
      if (tipo_usuario === "comercio") {
        store = await Store.create({
          user_id: user.id,
          categoria,
          nome_fantasia,
          cep: cep || null,
          estado,
          cidade,
          bairro,
          rua,
          numero,
        });
      }

      // Criar prestador de serviço
      if (tipo_usuario === "servico") {
        // Se a categoria for entregador, armazenamos "entregador" para integrar com listagem de entregadores
        const categoriaSlug =
          categoria && (categoria.startsWith("Entregador") || categoria.toLowerCase().includes("motoboy"))
            ? "entregador"
            : categoria || null;

        provider = await ServiceProvider.create({
          user_id: user.id,
          categoria: categoriaSlug,
          nome_fantasia: nome_fantasia || null,
          estado: estado || null,
          cidade: cidade || null,
          bairro: bairro || null,
          rua: rua || null,
          numero: numero || null,
          descricao: descricao || null,
        });
      }

      return res.json({
        ok: true,
        message: "Cadastro concluído com sucesso!",
        user,
        store,
        provider,
      });
    } catch (err) {
      console.error("Erro no registro:", err);
      return res.status(500).json({ ok: false, error: "Erro interno ao cadastrar." });
    }
  },

  // =========================================================================
  // LOGIN
  // =========================================================================
  async login(req, res) {
    try {
      const { email, senha } = req.body;

      const user = await User.findOne({ where: { email } });

      if (!user) {
        return res.status(400).json({ ok: false, error: "Usuário não encontrado." });
      }

      const senhaCorreta = await bcrypt.compare(senha, user.senha_hash);
      if (!senhaCorreta) {
        return res.status(400).json({ ok: false, error: "Senha incorreta." });
      }

      // Buscar usuário + loja completa com include
      const fullUser = await User.findByPk(user.id, {
        include: [
          { model: Store, as: "store" },
          { model: ServiceProvider, as: "provider" },
        ],
      });

      // Gerar token com storeId se existir
      const tokenPayload = {
        id: user.id,
        email: user.email
      };

      if (fullUser.store) {
        tokenPayload.storeId = fullUser.store.id;
      }

      const token = jwt.sign(
        tokenPayload,
        process.env.JWT_SECRET || "super_secreto_2025",
        { expiresIn: "7d" }
      );

      return res.json({
        ok: true,
        message: "Login realizado com sucesso!",
        token,
        user: fullUser,
        store: fullUser.store || null,
        provider: fullUser.provider || null,
      });
    } catch (err) {
      console.error("Erro no login:", err);
      return res.status(500).json({ ok: false, error: "Erro interno no login." });
    }
  },

  // =========================================================================
  // /ME — PEGAR USUÁRIO LOGADO COM STORE COMPLETA
  // =========================================================================
  async me(req, res) {
    try {
      const user = await User.findByPk(req.userId, {
        include: [
          { model: Store, as: "store" },
          { model: ServiceProvider, as: "provider" },
        ],
      });

      if (!user) {
        return res.status(404).json({ ok: false, error: "Usuário não encontrado." });
      }

      // Garantir que a loja seja buscada mesmo se o include falhar
      let store = user.store;

      if (!store) {
        store = await Store.findOne({ where: { user_id: user.id } });
      }

      delete user.dataValues.senha_hash;

      return res.json({
        ok: true,
        user,
        store: store || null,
        provider: user.provider || null,
      });
    } catch (err) {
      console.error("Erro ao obter /me:", err);
      return res.status(500).json({ ok: false, error: "Erro interno." });
    }
  },
};
