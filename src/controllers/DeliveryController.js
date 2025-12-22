const { Delivery, Store, ServiceProvider } = require("../models");

const getStoreByUser = async (userId) => {
  if (!userId) return null;
  return Store.findOne({ where: { user_id: userId } });
};

module.exports = {
  async list(req, res) {
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) return res.status(404).json({ error: "Loja nÇœo encontrada." });

      const deliveries = await Delivery.findAll({ where: { store_id: store.id }, order: [["created_at", "DESC"]] });

      // Prestadores aprovados como entregadores (mesma cidade/estado)
      // Prestadores aprovados como entregadores; se cidade/estado da loja estiverem vazios, traz todos aprovados
      const providers = await ServiceProvider.findAll();

      const mappedDeliveries = deliveries.map((d) => ({
        ...d.toJSON(),
        origin: "store",
      }));

      const mappedProviders = providers.map((p) => ({
        id: `sp-${p.id}`,
        store_id: null,
        name: p.nome_fantasia || "Prestador",
        phone: null,
        document: null,
        avatar: null,
        mode: "Moto",
        fee: null,
        // Considera aprovado como disponível para exibição no filtro "Online"
        status: "online",
        completed: 0,
        rating: 0,
        origin: "provider",
      }));

      const data = [...mappedDeliveries, ...mappedProviders];

      console.log("[DeliveryController.list] store", store.id, "deliveries", deliveries.length, "providers", providers.length);

      const online = deliveries.filter((d) => d.status === "online").length;
      const inRoute = deliveries.filter((d) => d.status === "in_route").length;

      return res.json({ data, meta: { total: deliveries.length, online, in_route: inRoute } });
    } catch (err) {
      console.error("Erro ao listar entregadores:", err);
      return res.status(500).json({ error: "Erro interno" });
    }
  },

  async create(req, res) {
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) return res.status(404).json({ error: "Loja nÇœo encontrada." });

      const body = req.body || {};
      const photoPath = req.file ? `/uploads/entregadores/${req.file.filename}` : body.avatar || null;

      const normalizeFee = (value) => {
        if (value === undefined || value === null || value === "") return null;
        return String(value).replace(",", ".");
      };

      const payload = {
        store_id: store.id,
        name: body.name || "Entregador",
        phone: body.phone || null,
        document: body.document || null,
        mode: body.mode || "Moto",
        fee: normalizeFee(body.fee),
        status: body.status || "inactive",
        avatar: photoPath,
      };

      const created = await Delivery.create(payload);
      return res.status(201).json(created);
    } catch (err) {
      console.error("Erro ao criar entregador:", err);
      return res.status(500).json({ error: "Erro interno" });
    }
  },

  async update(req, res) {
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) return res.status(404).json({ error: "Loja nÇœo encontrada." });

      const body = req.body || {};
      const photoPath = req.file ? `/uploads/entregadores/${req.file.filename}` : body.avatar;
      const normalizeFee = (value) => {
        if (value === undefined || value === null || value === "") return null;
        return String(value).replace(",", ".");
      };

      const delivery = await Delivery.findOne({ where: { id: req.params.id, store_id: store.id } });
      if (!delivery) return res.status(404).json({ error: "Entregador nÇœo encontrado." });

      await delivery.update({
        name: body.name ?? delivery.name,
        phone: body.phone ?? delivery.phone,
        document: body.document ?? delivery.document,
        mode: body.mode ?? delivery.mode,
        fee: normalizeFee(body.fee) ?? delivery.fee,
        status: body.status ?? delivery.status,
        avatar: photoPath ?? delivery.avatar,
      });

      return res.json(delivery);
    } catch (err) {
      console.error("Erro ao atualizar entregador:", err);
      return res.status(500).json({ error: "Erro interno" });
    }
  },

  async remove(req, res) {
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) return res.status(404).json({ error: "Loja nÇœo encontrada." });

      const delivery = await Delivery.findOne({ where: { id: req.params.id, store_id: store.id } });
      if (!delivery) return res.status(404).json({ error: "Entregador nÇœo encontrado." });

      await delivery.destroy();
      return res.json({ ok: true });
    } catch (err) {
      console.error("Erro ao remover entregador:", err);
      return res.status(500).json({ error: "Erro interno" });
    }
  },

  async detail(req, res) {
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) return res.status(404).json({ error: "Loja nÇœo encontrada." });

      const delivery = await Delivery.findOne({ where: { id: req.params.id, store_id: store.id } });
      if (!delivery) return res.status(404).json({ error: "Entregador nÇœo encontrado." });

      return res.json(delivery);
    } catch (err) {
      console.error("Erro ao obter entregador:", err);
      return res.status(500).json({ error: "Erro interno" });
    }
  },

  async history(req, res) {
    // Placeholder: integrar com tabela de histÇürico no futuro
    return res.json({ id: req.params.id, history: [] });
  },

  async updateStatus(req, res) {
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) return res.status(404).json({ error: "Loja nÇœo encontrada." });

      const delivery = await Delivery.findOne({ where: { id: req.params.id, store_id: store.id } });
      if (!delivery) return res.status(404).json({ error: "Entregador nÇœo encontrado." });

      const status = req.body.status;
      if (!["online", "offline", "in_route", "inactive"].includes(status))
        return res.status(400).json({ error: "Status invÇ­lido." });

      await delivery.update({ status });
      return res.json(delivery);
    } catch (err) {
      console.error("Erro ao atualizar status do entregador:", err);
      return res.status(500).json({ error: "Erro interno" });
    }
  },
};
