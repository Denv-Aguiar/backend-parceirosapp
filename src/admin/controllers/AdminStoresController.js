const { User, Store } = require("../../models");

module.exports = {
  // ======================================
  // LISTAR LOJAS CADASTRADAS / APROVADAS
  // ======================================
  async listarLojas(req, res) {
    try {
      const lojas = await Store.findAll({
        where: { status: "aprovado" }, // somente lojas aprovadas
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id", "nome", "email", "telefone", "cpf"]
          }
        ],
        order: [["id", "DESC"]],
      });

      return res.json({
        ok: true,
        total: lojas.length,
        lojas,
      });

    } catch (error) {
      console.error("Erro ao buscar lojas cadastradas:", error);
      return res.status(500).json({ ok: false, error: "Erro interno." });
    }
  }
};
