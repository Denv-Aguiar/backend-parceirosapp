const { User, Store, ServiceProvider } = require("../../models");

module.exports = {
  // ======================================
  // LISTAR CADASTROS PENDENTES
  // ======================================
  async listarPendentes(req, res) {
    try {
      const pendentes = await User.findAll({
        where: { status: "pendente" },
        include: [
          {
            model: Store,
            as: "store",
            required: false
          },
          {
            model: ServiceProvider,
            as: "provider",
            required: false
          }
        ],
        order: [["id", "DESC"]],
      });

      return res.json({
        ok: true,
        total: pendentes.length,
        pendentes,
      });

    } catch (error) {
      console.error("Erro ao buscar pendentes:", error);
      return res.status(500).json({ ok: false, error: "Erro interno." });
    }
  },

  // ======================================
  // APROVAR CADASTRO
  // ======================================
  async aprovar(req, res) {
    try {
      const { id } = req.params;

      await User.update({ status: "aprovado" }, { where: { id } });
      await Store.update({ status: "aprovado" }, { where: { user_id: id } });
      await ServiceProvider.update({ status: "aprovado" }, { where: { user_id: id } });

      return res.json({
        ok: true,
        message: "Cadastro aprovado com sucesso!"
      });

    } catch (error) {
      console.error("Erro ao aprovar cadastro:", error);
      return res.status(500).json({ ok: false, error: "Erro interno." });
    }
  },

  // ======================================
  // REPROVAR CADASTRO
  // ======================================
  async reprovar(req, res) {
    try {
      const { id } = req.params;

      await User.update({ status: "reprovado" }, { where: { id } });
      await Store.update({ status: "reprovado" }, { where: { user_id: id } });
      await ServiceProvider.update({ status: "reprovado" }, { where: { user_id: id } });

      return res.json({
        ok: true,
        message: "Cadastro reprovado com sucesso!"
      });

    } catch (error) {
      console.error("Erro ao reprovar cadastro:", error);
      return res.status(500).json({ ok: false, error: "Erro interno." });
    }
  },

  // ======================================
  // DETALHES DO CADASTRO
  // ======================================
  async detalhes(req, res) {
    try {
      const { id } = req.params;

      const user = await User.findOne({
        where: { id },
        include: [
          {
            model: Store,
            as: "store",
            required: false
          },
          {
            model: ServiceProvider,
            as: "provider",
            required: false
          }
        ],
      });

    if (!user)
      return res.status(404).json({ ok: false, error: "Usuário não encontrado." });

      return res.json({
        ok: true,
        user,
      });

    } catch (error) {
      console.error("Erro ao buscar detalhes:", error);
      return res.status(500).json({ ok: false, error: "Erro interno." });
    }
  },
};
