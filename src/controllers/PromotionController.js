const { Op } = require("sequelize");
const { Promotion, Store, Product } = require("../models");

const allowedTypes = ["product_discount", "combo", "flash_sale", "category_discount", "featured"];
const allowedDiscountType = ["percentage", "fixed", null];

const getStoreByUser = async (userId) => {
  if (!userId) return null;
  return Store.findOne({ where: { user_id: userId } });
};

const normalizeBody = (body) => {
  const payload = {
    type: body.type,
    name: body.name?.trim(),
    products: body.products || null,
    category_id: body.category_id || null,
    discount_type: body.discount_type || null,
    discount_value: body.discount_value || null,
    combo_price: body.combo_price || null,
    start_at: body.start_at || null,
    end_at: body.end_at || null,
    days_of_week: body.days_of_week || null,
    time_start: body.time_start || null,
    time_end: body.time_end || null,
    duration_minutes: body.duration_minutes || null,
    active: body.active !== undefined ? body.active : true,
  };

  if (payload.products && typeof payload.products === "string") {
    try {
      payload.products = JSON.parse(payload.products);
    } catch (_) {
      payload.products = null;
    }
  }
  if (payload.days_of_week && typeof payload.days_of_week === "string") {
    try {
      payload.days_of_week = JSON.parse(payload.days_of_week);
    } catch (_) {
      payload.days_of_week = null;
    }
  }
  return payload;
};

const validatePayload = (payload) => {
  if (!payload.name) return "Nome é obrigatório.";
  if (!allowedTypes.includes(payload.type)) return "Tipo de promoção inválido.";

  if (payload.type === "product_discount" || payload.type === "flash_sale" || payload.type === "category_discount") {
    if (!allowedDiscountType.includes(payload.discount_type))
      return "discount_type deve ser percentage ou fixed para esse tipo.";
    if (!payload.discount_value) return "discount_value é obrigatório para essa promoção.";
  }

  if (payload.type === "combo" && !payload.combo_price) {
    return "combo_price é obrigatório para combos.";
  }

  if (payload.type === "featured") {
    payload.discount_type = null;
    payload.discount_value = null;
    payload.combo_price = null;
  }

  return null;
};

const mapStatus = (promo) => {
  const now = new Date();
  if (promo.active === false) return "desativada";
  if (promo.start_at && new Date(promo.start_at) > now) return "agendada";
  if (promo.end_at && new Date(promo.end_at) < now) return "expirada";
  return "ativa";
};

const parsePrice = (value) => {
  if (value === null || value === undefined) return 0;
  const num = Number(String(value).replace(",", "."));
  return Number.isNaN(num) ? 0 : num;
};

const calculateDiscountedPrice = (product, promo) => {
  const price = parsePrice(product.price);
  if (promo.discount_type === "percentage") {
    return Math.max(0, price * (1 - parsePrice(promo.discount_value) / 100));
  }
  if (promo.discount_type === "fixed") {
    return Math.max(0, price - parsePrice(promo.discount_value));
  }
  return price;
};

// Versão segura de ajuste: só reverte se houver preço original
const applyPriceAdjustmentSafe = async (promo, activate = true) => {
  if (!["product_discount", "flash_sale"].includes(promo.type)) return;
  if (!Array.isArray(promo.products) || promo.products.length === 0) return;

  const updatedProducts = [];
  for (const item of promo.products) {
    const productId = item.id || item.product_id;
    if (!productId) continue;

    const product = await Product.findByPk(productId);
    if (!product) continue;

    const original = item.original_price ?? parsePrice(product.price);
    if (activate) {
      const newPrice = calculateDiscountedPrice(product, promo);
      await product.update({ price: newPrice });
      updatedProducts.push({
        ...item,
        id: productId,
        original_price: original,
        promo_price: newPrice,
      });
    } else {
      if (original === undefined || original === null) continue;
      const revertPrice = parsePrice(original);
      await product.update({ price: revertPrice });
      updatedProducts.push({
        ...item,
        id: productId,
        original_price: original,
      });
    }
  }

  await promo.update({ products: updatedProducts });
};

const applyPriceAdjustment = async (promo, activate = true) => {
  // só altera preço para promoções de produto ou flash_sale com products
  if (!["product_discount", "flash_sale"].includes(promo.type)) return;
  if (!Array.isArray(promo.products) || promo.products.length === 0) return;

  const updatedProducts = [];
  for (const item of promo.products) {
    const productId = item.id || item.product_id;
    if (!productId) continue;

    const product = await Product.findByPk(productId);
    if (!product) continue;

    // guarda preço original apenas na primeira vez
    const original = item.original_price ?? Number(product.price || 0);
    if (activate) {
      const newPrice = calculateDiscountedPrice(product, promo);
      await product.update({ price: newPrice });
      updatedProducts.push({
        ...item,
        id: productId,
        original_price: original,
        promo_price: newPrice,
      });
    } else {
      const revertPrice = original ?? Number(product.price || 0);
      await product.update({ price: revertPrice });
      updatedProducts.push({
        ...item,
        id: productId,
        original_price: original,
      });
    }
  }

  // persiste o array products com preços originais/promo
  await promo.update({ products: updatedProducts });
};

module.exports = {
  async listByStore(req, res) {
    try {
      const { store_id } = req.params;
      const store = await getStoreByUser(req.userId);
      if (!store || String(store.id) !== String(store_id)) {
        return res.status(403).json({ error: "Loja inválida para o usuário." });
      }

      const promotions = await Promotion.findAll({
        where: { store_id: store.id },
        order: [["created_at", "DESC"]],
      });

      const mapped = promotions.map((p) => ({
        ...p.toJSON(),
        status_label: mapStatus(p),
      }));

      return res.json(mapped);
    } catch (err) {
      console.error("Erro ao listar promoções:", err);
      return res.status(500).json({ error: "Erro interno ao listar promoções" });
    }
  },

  async create(req, res) {
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) return res.status(404).json({ error: "Loja não encontrada para o usuário." });

      const payload = normalizeBody(req.body);
      const validationError = validatePayload(payload);
      if (validationError) return res.status(400).json({ error: validationError });

      const created = await Promotion.create({ ...payload, store_id: store.id });
      await applyPriceAdjustmentSafe(created, true);
      return res.status(201).json({ ...created.toJSON(), status_label: mapStatus(created) });
    } catch (err) {
      console.error("Erro ao criar promoção:", err);
      return res.status(500).json({ error: "Erro interno ao criar promoção" });
    }
  },

  async update(req, res) {
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) return res.status(404).json({ error: "Loja não encontrada para o usuário." });

      const promo = await Promotion.findOne({ where: { id: req.params.id, store_id: store.id } });
      if (!promo) return res.status(404).json({ error: "Promoção não encontrada" });

      const payload = normalizeBody(req.body);
      const validationError = validatePayload(payload);
      if (validationError) return res.status(400).json({ error: validationError });

      await promo.update(payload);
      await applyPriceAdjustmentSafe(promo, promo.active !== false);
      return res.json({ ...promo.toJSON(), status_label: mapStatus(promo) });
    } catch (err) {
      console.error("Erro ao atualizar promoção:", err);
      return res.status(500).json({ error: "Erro interno ao atualizar promoção" });
    }
  },

  async toggleStatus(req, res) {
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) return res.status(404).json({ error: "Loja não encontrada para o usuário." });

      const promo = await Promotion.findOne({ where: { id: req.params.id, store_id: store.id } });
      if (!promo) return res.status(404).json({ error: "Promoção não encontrada" });

      const newStatus = req.body.active;
      if (newStatus === undefined) return res.status(400).json({ error: "Campo 'active' é obrigatório." });

      await promo.update({ active: !!newStatus });
      await applyPriceAdjustmentSafe(promo, !!newStatus);
      return res.json({ ...promo.toJSON(), status_label: mapStatus(promo) });
    } catch (err) {
      console.error("Erro ao alterar status da promoção:", err);
      return res.status(500).json({ error: "Erro interno ao alterar status" });
    }
  },

  async remove(req, res) {
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) return res.status(404).json({ error: "Loja não encontrada para o usuário." });

      const promo = await Promotion.findOne({ where: { id: req.params.id, store_id: store.id } });
      if (!promo) return res.status(404).json({ error: "Promoção não encontrada" });

      await applyPriceAdjustmentSafe(promo, false);
      await promo.destroy();
      return res.json({ ok: true });
    } catch (err) {
      console.error("Erro ao excluir promoção:", err);
      return res.status(500).json({ error: "Erro interno ao excluir promoção" });
    }
  },
};
