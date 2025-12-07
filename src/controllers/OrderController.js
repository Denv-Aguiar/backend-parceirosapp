const { Op } = require("sequelize");
const { Order, OrderItem, OrderStatusEvent, Store } = require("../models");

const allowedStatus = ["novo", "preparando", "a-caminho", "entregue", "cancelado"];

const formatTime = (date) => {
  if (!date) return "--";
  const d = new Date(date);
  const h = d.getHours().toString().padStart(2, "0");
  const m = d.getMinutes().toString().padStart(2, "0");
  return `${h}:${m}`;
};

const bucketFromDate = (placedAt) => {
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startPlaced = new Date(placedAt.getFullYear(), placedAt.getMonth(), placedAt.getDate());
  const diffDays = Math.floor((startToday - startPlaced) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "hoje";
  if (diffDays === 1) return "ontem";
  if (diffDays <= 7) return "7d";
  return "todos";
};

const getStoreByUser = async (userId) => {
  if (!userId) return null;
  return Store.findOne({ where: { user_id: userId } });
};

const buildPeriodFilter = (period) => {
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === "hoje") return { [Op.gte]: startToday };
  if (period === "ontem") {
    const startYesterday = new Date(startToday);
    startYesterday.setDate(startYesterday.getDate() - 1);
    return { [Op.gte]: startYesterday, [Op.lt]: startToday };
  }
  if (period === "7d") {
    const start = new Date(startToday);
    start.setDate(start.getDate() - 7);
    return { [Op.gte]: start };
  }
  return null;
};

const mapOrderBase = (orderInstance) => {
  const placedAt = new Date(orderInstance.placed_at);
  return {
    id: orderInstance.id,
    code: orderInstance.code || String(orderInstance.id),
    customer: orderInstance.customer_name,
    total: Number(orderInstance.total_amount || 0),
    status: orderInstance.status,
    bucket: bucketFromDate(placedAt),
    placedAt: placedAt,
    slaMinutes: orderInstance.sla_minutes,
    eta: orderInstance.eta_at,
    deliveryMethod: orderInstance.delivery_method,
    payment: orderInstance.payment_method,
    address: orderInstance.address_line,
  };
};

module.exports = {
  async list(req, res) {
    try {
      const { status = "todos", period = "hoje" } = req.query;

      const store = await getStoreByUser(req.userId);
      if (!store) {
        return res.status(404).json({ error: "Loja n\u00e3o encontrada para o usu\u00e1rio." });
      }

      const where = { store_id: store.id };
      if (status !== "todos") where.status = status;

      const periodFilter = buildPeriodFilter(period);
      if (periodFilter) where.placed_at = periodFilter;

      const orders = await Order.findAll({
        where,
        order: [["placed_at", "DESC"]],
      });

      const payload = orders.map((o) => {
        const base = mapOrderBase(o);
        return {
          ...base,
          placedAt: base.placedAt.toISOString(),
          eta: base.eta ? new Date(base.eta).toISOString() : null,
        };
      });

      return res.json(payload);
    } catch (err) {
      console.error("Erro ao listar pedidos:", err);
      return res.status(500).json({ error: "Erro interno ao listar pedidos" });
    }
  },

  async detail(req, res) {
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) {
        return res.status(404).json({ error: "Loja n\u00e3o encontrada para o usu\u00e1rio." });
      }

      const order = await Order.findOne({
        where: { id: req.params.id, store_id: store.id },
        include: [
          { model: OrderItem, as: "items" },
          { model: OrderStatusEvent, as: "events" },
        ],
        order: [
          ["placed_at", "DESC"],
          [{ model: OrderStatusEvent, as: "events" }, "occurred_at", "ASC"],
        ],
      });

      if (!order) {
        return res.status(404).json({ error: "Pedido n\u00e3o encontrado" });
      }

      const base = mapOrderBase(order);
      const timeline = (order.events || []).map((e) => ({
        label: e.status,
        time: formatTime(e.occurred_at),
        done: true,
      }));

      const items = (order.items || []).map((item) => ({
        name: item.name,
        qty: item.qty,
        note: item.note,
        price: Number(item.unit_price || 0),
      }));

      return res.json({
        ...base,
        placedAt: base.placedAt.toISOString(),
        eta: base.eta ? new Date(base.eta).toISOString() : null,
        timeline,
        items,
      });
    } catch (err) {
      console.error("Erro ao buscar pedido:", err);
      return res.status(500).json({ error: "Erro interno ao buscar pedido" });
    }
  },

  async updateStatus(req, res) {
    try {
      const { status } = req.body;
      if (!status || !allowedStatus.includes(status)) {
        return res.status(400).json({ error: "Status inv\u00e1lido" });
      }

      const store = await getStoreByUser(req.userId);
      if (!store) {
        return res.status(404).json({ error: "Loja n\u00e3o encontrada para o usu\u00e1rio." });
      }

      const order = await Order.findOne({ where: { id: req.params.id, store_id: store.id } });
      if (!order) {
        return res.status(404).json({ error: "Pedido n\u00e3o encontrado" });
      }

      order.status = status;
      await order.save();

      await OrderStatusEvent.create({
        order_id: order.id,
        status,
      });

      return res.json({ ok: true, status });
    } catch (err) {
      console.error("Erro ao atualizar status do pedido:", err);
      return res.status(500).json({ error: "Erro interno ao atualizar status do pedido" });
    }
  },
};
