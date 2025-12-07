const { Category, Product } = require("../models");
const { Op } = require("sequelize");

module.exports = {
  // ============================================================
  // CRIAR CATEGORIA (COM VALIDAÇÃO + POSICIONAMENTO)
  // ============================================================
  async create(req, res) {
    try {
      const store_id = req.body.store_id || req.params.store_id;
      const { name } = req.body;

      if (!store_id || !name) {
        return res.status(400).json({
          error: "store_id e name são obrigatórios",
        });
      }

      const exists = await Category.findOne({
        where: {
          store_id,
          name: { [Op.like]: name },
          active: true,
        },
      });

      if (exists) {
        return res.status(400).json({
          error: "Já existe uma categoria com este nome nesta loja",
        });
      }

      const maxOrder = await Category.max("order", {
        where: { store_id },
      });

      const category = await Category.create({
        store_id,
        name,
        order: isNaN(maxOrder) ? 1 : maxOrder + 1,
      });

      return res.json({
        ok: true,
        category,
      });
    } catch (err) {
      console.error("Erro ao criar categoria:", err);
      return res.status(500).json({ error: "Erro interno ao criar categoria" });
    }
  },

  // ============================================================
  // LISTAR TODAS AS CATEGORIAS DA LOJA (COM PRODUTOS)
  // ============================================================
  async listByStore(req, res) {
    try {
      const { store_id } = req.params;

      const categories = await Category.findAll({
        where: { store_id, active: true },
        order: [["order", "ASC"]],
        include: [
          {
            model: Product,
            as: "products",
            where: { active: true },
            required: false,
            attributes: [
              "id",
              "name",
              "description",
              "price",
              "image",
              "active",
              "stockControl",
              "stockQty",
              "featured",
              "category_id",
              "store_id",
            ],
          },
        ],
      });

      const formatted = categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        order: cat.order,
        active: cat.active,
        products: cat.products.map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          price: p.price,
          image: p.image,
          active: p.active,
          stockControl: p.stockControl,
          stockQty: p.stockQty,
          featured: p.featured,
          category_id: p.category_id,
          store_id: p.store_id,
        })),
      }));

      return res.json(formatted);
    } catch (err) {
      console.error("Erro ao listar categorias:", err);
      return res.status(500).json({ error: "Erro ao listar categorias" });
    }
  },

  // ============================================================
  // ATUALIZAR CATEGORIA (NOME, ORDER, STATUS)
  // ============================================================
  async update(req, res) {
    try {
      const { id } = req.params;
      const { name, order, active } = req.body;

      const category = await Category.findByPk(id);

      if (!category) {
        return res.status(404).json({ error: "Categoria não encontrada" });
      }

      if (name && name !== category.name) {
        const exists = await Category.findOne({
          where: {
            store_id: category.store_id,
            name: { [Op.like]: name },
            id: { [Op.ne]: id },
            active: true,
          },
        });

        if (exists) {
          return res.status(400).json({
            error: "Já existe outra categoria com este nome",
          });
        }
      }

      await category.update({
        name: name ?? category.name,
        order: order ?? category.order,
        active: active ?? category.active,
      });

      return res.json({
        ok: true,
        category,
      });
    } catch (err) {
      console.error("Erro ao atualizar categoria:", err);
      return res.status(500).json({ error: "Erro ao atualizar categoria" });
    }
  },

  // ============================================================
  // DESATIVAR CATEGORIA (SOFT DELETE)
  // ============================================================
  async delete(req, res) {
    try {
      const { id } = req.params;

      const category = await Category.findByPk(id);

      if (!category) {
        return res.status(404).json({ error: "Categoria não encontrada" });
      }

      await category.update({ active: false });

      return res.json({ ok: true });
    } catch (err) {
      console.error("Erro ao remover categoria:", err);
      return res.status(500).json({ error: "Erro ao remover categoria" });
    }
  },
};
