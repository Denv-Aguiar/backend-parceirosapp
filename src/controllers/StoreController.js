const { Store, User } = require("../models");

module.exports = {
  // ============================================================
  // GET /store/me  => dados da loja logada + mÇ½tricas bÇ¼sicas
  // ============================================================
  async me(req, res) {
    try {
      const userId = req.userId;

      const store = await Store.findOne({ where: { user_id: userId } });
      if (!store) {
        return res.status(404).json({ error: "Loja nÇœo encontrada para o usuÇ­rio." });
      }

      // Garantir defaults para mÇ½tricas (evita null no front)
      const payload = {
        ...store.toJSON(),
        is_online: store.is_online ?? true,
        since_year: store.since_year ?? 2024,
        rating: store.rating ?? 4.8,
        avg_prep_time: store.avg_prep_time ?? 20,
        orders_today: store.orders_today ?? 0,
        orders_week: store.orders_week ?? 0,
        logo_url: store.logo_url || null,
        banner_url: store.banner_url || null,
      };

      return res.json(payload);
    } catch (err) {
      console.error("Erro em StoreController.me:", err);
      return res.status(500).json({ error: "Erro ao buscar dados da loja." });
    }
  },

  // ============================================================
  // PATCH /store/status => abre/fecha loja
  // ============================================================
  async updateStatus(req, res) {
    try {
      const { is_online } = req.body;

      if (typeof is_online !== "boolean") {
        return res
          .status(400)
          .json({ error: "is_online deve ser boolean (true/false)." });
      }

      const store = await Store.findOne({ where: { user_id: req.userId } });
      if (!store) {
        return res.status(404).json({ error: "Loja nÇœo encontrada para o usuÇ­rio." });
      }

      store.is_online = is_online;
      await store.save();

      return res.json({ ok: true, is_online: store.is_online });
    } catch (err) {
      console.error("Erro em StoreController.updateStatus:", err);
      return res.status(500).json({ error: "Erro ao atualizar status da loja." });
    }
  },
};
