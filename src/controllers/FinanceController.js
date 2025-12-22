const { Op, fn, col } = require("sequelize");
const { Order, Store } = require("../models");

const FEE_RATE = 0.08; // 8% de taxa padrão

const getStoreByUser = async (userId) => {
  if (!userId) return null;
  return Store.findOne({ where: { user_id: userId } });
};

const buildDateRange = (days) => {
  const now = new Date();
  const start = new Date(now);
  start.setDate(start.getDate() - days);
  return { [Op.gte]: start };
};

const sumOrders = async (storeId, where = {}) => {
  const total = await Order.sum("total_amount", { where: { store_id: storeId, ...where } });
  return Number(total || 0);
};

module.exports = {
  async summary(req, res) {
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) return res.status(404).json({ error: "Loja não encontrada para o usuário." });

      const baseWhere = { store_id: store.id, status: { [Op.ne]: "cancelado" } };

      const [grossToday, gross7d, gross30d, grossPending] = await Promise.all([
        sumOrders(store.id, { ...baseWhere, placed_at: buildDateRange(1) }),
        sumOrders(store.id, { ...baseWhere, placed_at: buildDateRange(7) }),
        sumOrders(store.id, { ...baseWhere, placed_at: buildDateRange(30) }),
        sumOrders(store.id, { store_id: store.id, status: { [Op.in]: ["novo", "preparando", "a-caminho"] } }),
      ]);

      const fees7d = gross7d * FEE_RATE;
      const fees30d = gross30d * FEE_RATE;

      const net7d = gross7d - fees7d;
      const net30d = gross30d - fees30d;

      return res.json({
        store_id: store.id,
        gross: { today: grossToday, last7d: gross7d, last30d: gross30d, pending: grossPending },
        fees: { rate: FEE_RATE, last7d: fees7d, last30d: fees30d },
        net: { last7d: net7d, last30d: net30d },
      });
    } catch (err) {
      console.error("Erro ao obter resumo financeiro:", err);
      return res.status(500).json({ error: "Erro interno ao obter resumo financeiro" });
    }
  },

  async transactions(req, res) {
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) return res.status(404).json({ error: "Loja não encontrada para o usuário." });

      const { limit = 50 } = req.query;

      const rows = await Order.findAll({
        where: { store_id: store.id, placed_at: buildDateRange(60) },
        order: [["placed_at", "DESC"]],
        limit: Number(limit) || 50,
        attributes: ["id", "code", "status", "total_amount", "payment_method", "placed_at"],
      });

      const mapped = rows.map((o) => {
        const gross = Number(o.total_amount || 0);
        const fee = gross * FEE_RATE;
        const net = gross - fee;
        return {
          id: o.id,
          code: o.code || String(o.id),
          status: o.status,
          type: "sale",
          payment_method: o.payment_method,
          gross,
          fee,
          net,
          occurred_at: o.placed_at,
        };
      });

      return res.json(mapped);
    } catch (err) {
      console.error("Erro ao listar transações financeiras:", err);
      return res.status(500).json({ error: "Erro interno ao listar transações" });
    }
  },
};
