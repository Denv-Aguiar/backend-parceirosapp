const path = require("path");
const fs = require("fs");

const {
  Product,
  Category,
  Store,
  ProductAddonGroup,
  AddonGroup,
  AddonItem,
} = require("../models");

const parseArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return value ? [value] : [];
    }
  }
  return [];
};

module.exports = {
  // ======================================================
  // ÐY"¾ CRIAR PRODUTO (COM IMAGEM + COMPLEMENTOS)
  // ======================================================
  async create(req, res) {
    try {
      const {
        store_id,
        category_id,
        name,
        description,
        price,
        type,
        featured = false,
        stockControl = false,
        stockQty = null,
        serve,
        weight,
        weightUnit = "g",
        tags,
        drinks,
        addonGroups,
      } = req.body;

      // -----------------------
      // VALIDAÇÎÇŸO
      // -----------------------
      if (!store_id || !category_id || !name || !price) {
        return res.status(400).json({
          error: "Campos obrigatÇürios: store_id, category_id, name, price",
        });
      }

      const store = await Store.findByPk(store_id);
      if (!store) return res.status(404).json({ error: "Loja nÇœo encontrada" });

      const category = await Category.findByPk(category_id);
      if (!category)
        return res.status(404).json({ error: "Categoria nÇœo encontrada" });

      if (category.store_id !== Number(store_id))
        return res
          .status(400)
          .json({ error: "Categoria nÇœo pertence Çÿ loja fornecida" });

      // -----------------------
      // UPLOAD DE IMAGEM
      // -----------------------
      let image_url = null;

      if (req.file) {
        image_url = `/uploads/products/${req.file.filename}`;
      }

      // -----------------------
      // CRIAR PRODUTO
      // -----------------------
      const product = await Product.create({
        store_id,
        category_id,
        name,
        description,
        price,
        type,
        image: image_url,
        featured: featured === "true" || featured === true,
        stockControl: stockControl === "true" || stockControl === true,
        stockQty: stockQty !== undefined ? Number(stockQty) : null,
        serve,
        weight,
        weightUnit: weightUnit || "g",
        tags: parseArray(tags),
        drinks: parseArray(drinks),
      });

      // -----------------------
      // SALVAR COMPLEMENTOS (GRUPOS)
      // -----------------------
      const parsedGroups = parseArray(addonGroups);
      if (parsedGroups && Array.isArray(parsedGroups)) {
        for (let groupId of parsedGroups) {
          await ProductAddonGroup.create({
            product_id: product.id,
            addon_group_id: groupId,
          });
        }
      }

      return res.json({
        ok: true,
        message: "Produto criado com sucesso",
        product_id: product.id,
      });
    } catch (err) {
      console.error("Erro ao criar produto:", err);
      return res.status(500).json({ error: "Erro interno ao criar produto" });
    }
  },

  // ======================================================
  // ÐY"¾ OBTER UM PRODUTO COMPLETO (COM GRUPOS + ITENS)
  // ======================================================
  async getOne(req, res) {
    try {
      const { id } = req.params;

      const product = await Product.findByPk(id, {
        include: [
          {
            model: AddonGroup,
            as: "addonGroups",
            through: { attributes: [] },
            include: [
              {
                model: AddonItem,
                as: "items",
              },
            ],
          },
        ],
      });

      if (!product)
        return res.status(404).json({ error: "Produto nÇœo encontrado" });

      return res.json(product);
    } catch (err) {
      console.error("Erro ao buscar produto:", err);
      return res.status(500).json({ error: "Erro interno ao buscar produto" });
    }
  },

  // ======================================================
  // ÐY"¾ ATUALIZAR PRODUTO COMPLETO (IMAGEM + GRUPOS)
  // ======================================================
  async update(req, res) {
    try {
      const { id } = req.params;

      const {
        category_id,
        name,
        description,
        price,
        type,
        featured,
        stockControl,
        stockQty,
        serve,
        weight,
        weightUnit,
        tags,
        drinks,
        addonGroups,
      } = req.body;

      const product = await Product.findByPk(id);

      if (!product)
        return res.status(404).json({ error: "Produto nÇœo encontrado" });

      // Validar categoria nova (se enviada) pertence à mesma loja
      if (category_id && category_id !== product.category_id) {
        const category = await Category.findByPk(category_id);
        if (!category || category.store_id !== product.store_id) {
          return res
            .status(400)
            .json({ error: "Categoria invÇ­lida para esta loja" });
        }
      }

      // -----------------------
      // ATUALIZAÇÎÇŸO DE IMAGEM
      // -----------------------
      let newImage = product.image;

      if (req.file) {
        // deletar imagem antiga
        if (newImage) {
          const oldImagePath = path.join(
            __dirname,
            "..",
            "uploads",
            "products",
            path.basename(newImage)
          );

          if (fs.existsSync(oldImagePath)) {
            fs.unlinkSync(oldImagePath);
          }
        }

        newImage = `/uploads/products/${req.file.filename}`;
      }

      // -----------------------
      // ATUALIZAR PRODUTO
      // -----------------------
      await product.update({
        category_id: category_id ?? product.category_id,
        name: name ?? product.name,
        description: description ?? product.description,
        price: price ?? product.price,
        type: type ?? product.type,
        image: newImage,
        featured:
          featured === undefined ? product.featured : featured === "true" || featured === true,
        stockControl:
          stockControl === undefined
            ? product.stockControl
            : stockControl === "true" || stockControl === true,
        stockQty:
          stockQty === undefined || stockQty === null
            ? product.stockQty
            : Number(stockQty),
        serve,
        weight,
        weightUnit: weightUnit || product.weightUnit,
        tags: tags === undefined ? product.tags : parseArray(tags),
        drinks: drinks === undefined ? product.drinks : parseArray(drinks),
      });

      // -----------------------
      // ATUALIZAR COMPLEMENTOS
      // -----------------------
      if (addonGroups !== undefined) {
        const parsedGroups = parseArray(addonGroups);
        const validGroups = parsedGroups.filter(
          (gid) => !String(gid).startsWith("temp-")
        );
        await product.setAddonGroups(validGroups);
      }

      return res.json({
        ok: true,
        message: "Produto atualizado com sucesso",
      });
    } catch (err) {
      console.error("Erro ao atualizar produto:", err);
      return res
        .status(500)
        .json({ error: "Erro interno ao atualizar produto" });
    }
  },

  // ======================================================
  // ÐY"¾ LISTAR PRODUTOS POR LOJA
  // ======================================================
  async listByStore(req, res) {
    try {
      const { store_id } = req.params;

      const products = await Product.findAll({
        where: { store_id },
        order: [["id", "DESC"]],
      });

      return res.json(products);
    } catch (err) {
      console.error("Erro ao listar produtos:", err);
      return res.status(500).json({ error: "Erro ao listar produtos" });
    }
  },

  // ======================================================
  // ÐY"¾ LISTAR PRODUTOS POR CATEGORIA
  // ======================================================
  async listByCategory(req, res) {
    try {
      const { category_id } = req.params;

      const products = await Product.findAll({
        where: { category_id },
        order: [["id", "DESC"]],
      });

      return res.json(products);
    } catch (err) {
      console.error("Erro ao listar produtos:", err);
      return res.status(500).json({ error: "Erro ao listar produtos" });
    }
  },

  // ======================================================
  // ÐY"¾ REMOVER PRODUTO (SOFT DELETE)
  // ======================================================
  async delete(req, res) {
    try {
      const { id } = req.params;

      const product = await Product.findByPk(id);

      if (!product)
        return res.status(404).json({ error: "Produto nÇœo encontrado" });

      await product.update({ active: false });

      return res.json({ ok: true });
    } catch (err) {
      console.error("Erro ao remover produto:", err);
      return res.status(500).json({ error: "Erro ao remover produto" });
    }
  },
};
