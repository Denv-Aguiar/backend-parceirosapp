const { PharmacyCategory, PharmacyProduct } = require("../models");
const { Op } = require("sequelize");

module.exports = {
  // ============================================================
  // LISTAR CATEGORIAS DE FARMÁCIA POR LOJA
  // ============================================================
  async listByStore(req, res) {
    try {
      const { store_id } = req.params;

      if (!store_id) {
        return res.status(400).json({
          error: "store_id é obrigatório",
        });
      }

      const categories = await PharmacyCategory.findAll({
        where: { store_id, is_active: true },
        order: [
          ["display_order", "ASC"],
          ["name", "ASC"],
        ],
        include: [
          {
            model: PharmacyProduct,
            as: "products",
            where: { is_active: true },
            required: false,
            attributes: ["id"],
          },
        ],
      });

      // Formatar resposta com contagem de produtos
      const formatted = categories.map((cat) => ({
        id: cat.id,
        store_id: cat.store_id,
        name: cat.name,
        description: cat.description,
        icon: cat.icon,
        display_order: cat.display_order,
        is_active: cat.is_active,
        product_count: cat.products ? cat.products.length : 0,
        created_at: cat.created_at,
        updated_at: cat.updated_at,
      }));

      return res.json({
        categories: formatted,
      });
    } catch (err) {
      console.error("Erro ao listar categorias de farmácia:", err);
      return res.status(500).json({
        error: "Erro ao listar categorias de farmácia",
      });
    }
  },

  // ============================================================
  // CRIAR CATEGORIA DE FARMÁCIA
  // ============================================================
  async create(req, res) {
    try {
      const { store_id, name, description, icon, display_order, is_active } =
        req.body;

      // Validações
      if (!store_id || !name) {
        return res.status(400).json({
          error: "store_id e name são obrigatórios",
        });
      }

      // Verificar se já existe categoria com mesmo nome na loja
      const exists = await PharmacyCategory.findOne({
        where: {
          store_id,
          name: { [Op.like]: name },
          is_active: true,
        },
      });

      if (exists) {
        return res.status(400).json({
          error: "Já existe uma categoria com este nome nesta farmácia",
        });
      }

      // Se display_order não foi informado, pegar o próximo disponível
      let order = display_order;
      if (order === undefined || order === null) {
        const maxOrder = await PharmacyCategory.max("display_order", {
          where: { store_id },
        });
        order = isNaN(maxOrder) ? 0 : maxOrder + 1;
      }

      // Criar categoria
      const category = await PharmacyCategory.create({
        store_id,
        name,
        description: description || null,
        icon: icon || "folder",
        display_order: order,
        is_active: is_active !== undefined ? is_active : true,
      });

      return res.status(201).json({
        ok: true,
        category,
        message: "Categoria criada com sucesso",
      });
    } catch (err) {
      console.error("Erro ao criar categoria de farmácia:", err);
      return res.status(500).json({
        error: "Erro interno ao criar categoria",
      });
    }
  },

  // ============================================================
  // ATUALIZAR CATEGORIA DE FARMÁCIA
  // ============================================================
  async update(req, res) {
    try {
      const { id } = req.params;
      const { name, description, icon, display_order, is_active } = req.body;

      // Buscar categoria
      const category = await PharmacyCategory.findByPk(id);

      if (!category) {
        return res.status(404).json({
          error: "Categoria não encontrada",
        });
      }

      // Se estiver alterando o nome, verificar duplicidade
      if (name && name !== category.name) {
        const exists = await PharmacyCategory.findOne({
          where: {
            store_id: category.store_id,
            name: { [Op.like]: name },
            id: { [Op.ne]: id },
            is_active: true,
          },
        });

        if (exists) {
          return res.status(400).json({
            error: "Já existe outra categoria com este nome",
          });
        }
      }

      // Atualizar categoria
      await category.update({
        name: name ?? category.name,
        description: description !== undefined ? description : category.description,
        icon: icon ?? category.icon,
        display_order: display_order !== undefined ? display_order : category.display_order,
        is_active: is_active !== undefined ? is_active : category.is_active,
      });

      return res.json({
        ok: true,
        category,
        message: "Categoria atualizada com sucesso",
      });
    } catch (err) {
      console.error("Erro ao atualizar categoria de farmácia:", err);
      return res.status(500).json({
        error: "Erro ao atualizar categoria",
      });
    }
  },

  // ============================================================
  // DELETAR CATEGORIA DE FARMÁCIA
  // ============================================================
  async delete(req, res) {
    try {
      const { id } = req.params;

      // Buscar categoria
      const category = await PharmacyCategory.findByPk(id);

      if (!category) {
        return res.status(404).json({
          error: "Categoria não encontrada",
        });
      }

      // Verificar se há produtos nesta categoria
      const productCount = await PharmacyProduct.count({
        where: {
          pharmacy_category_id: id,
          is_active: true,
        },
      });

      if (productCount > 0) {
        return res.status(400).json({
          error: `Não é possível excluir esta categoria pois existem ${productCount} produto(s) vinculado(s)`,
        });
      }

      // Deletar categoria (soft delete)
      await category.update({ is_active: false });

      return res.json({
        ok: true,
        message: "Categoria excluída com sucesso",
      });
    } catch (err) {
      console.error("Erro ao deletar categoria de farmácia:", err);
      return res.status(500).json({
        error: "Erro ao deletar categoria",
      });
    }
  },
};
