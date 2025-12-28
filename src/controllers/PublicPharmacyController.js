const { PharmacyProduct, PharmacyCategory, Store } = require("../models");
const { Op } = require("sequelize");

// Helper para construir URL completa da imagem
function buildImageUrl(imagePath) {
  if (!imagePath) return null;
  if (imagePath.startsWith("http")) return imagePath;
  const baseUrl = process.env.APP_URL || "http://localhost:3334";
  return `${baseUrl}${imagePath.startsWith("/") ? "" : "/"}${imagePath}`;
}

module.exports = {
  // ============================================================
  // LISTAR PRODUTOS DE FARMÁCIA PÚBLICOS (PARA CLIENTES)
  // ============================================================
  async listPublicProducts(req, res) {
    try {
      const {
        store_id,
        category_id,
        limit = 20,
        page = 1,
      } = req.query;

      // Filtros
      const where = {
        is_available: true,
        is_active: true,
      };

      if (store_id) where.store_id = store_id;
      if (category_id) where.pharmacy_category_id = category_id;

      // Paginação
      const offset = (page - 1) * limit;

      const { count, rows: products } = await PharmacyProduct.findAndCountAll({
        where,
        include: [
          {
            model: PharmacyCategory,
            as: "category",
            attributes: ["id", "name", "icon"],
          },
          {
            model: Store,
            as: "store",
            attributes: ["id", "nome_fantasia", "categoria"],
          },
        ],
        order: [["created_at", "DESC"]],
        limit: parseInt(limit),
        offset: parseInt(offset),
      });

      // Formatar produtos com URL completa da imagem
      const formatted = products.map((p) => ({
        ...p.toJSON(),
        image: buildImageUrl(p.image),
      }));

      return res.json({
        products: formatted,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: count,
          pages: Math.ceil(count / limit),
        },
      });
    } catch (err) {
      console.error("Erro ao listar produtos públicos de farmácia:", err);
      return res.status(500).json({
        error: "Erro ao listar produtos",
      });
    }
  },

  // ============================================================
  // LISTAR PRODUTOS EM DESTAQUE (PARA HOME)
  // ============================================================
  async listFeaturedProducts(req, res) {
    try {
      const { limit = 10 } = req.query;

      // Buscar produtos disponíveis com estoque e ordenar por mais recentes
      const products = await PharmacyProduct.findAll({
        where: {
          is_available: true,
          is_active: true,
          stock_quantity: {
            [Op.gt]: 0, // Apenas com estoque
          },
        },
        include: [
          {
            model: PharmacyCategory,
            as: "category",
            attributes: ["id", "name", "icon"],
          },
          {
            model: Store,
            as: "store",
            attributes: ["id", "nome_fantasia", "categoria"],
          },
        ],
        order: [["created_at", "DESC"]], // Mais recentes primeiro
        limit: parseInt(limit),
      });

      // Formatar produtos
      const formatted = products.map((p) => ({
        ...p.toJSON(),
        image: buildImageUrl(p.image),
      }));

      return res.json({
        products: formatted,
      });
    } catch (err) {
      console.error("Erro ao listar produtos em destaque:", err);
      return res.status(500).json({
        error: "Erro ao listar produtos em destaque",
      });
    }
  },

  // ============================================================
  // LISTAR CATEGORIAS DE FARMÁCIA PÚBLICAS
  // ============================================================
  async listPublicCategories(req, res) {
    try {
      const { store_id } = req.query;

      const where = {
        is_active: true,
      };

      if (store_id) where.store_id = store_id;

      const categories = await PharmacyCategory.findAll({
        where,
        include: [
          {
            model: Store,
            as: "store",
            attributes: ["id", "nome_fantasia"],
          },
        ],
        order: [["name", "ASC"]],
      });

      return res.json({
        categories,
      });
    } catch (err) {
      console.error("Erro ao listar categorias públicas:", err);
      return res.status(500).json({
        error: "Erro ao listar categorias",
      });
    }
  },

  // ============================================================
  // BUSCAR DETALHES DE UM PRODUTO ESPECÍFICO
  // ============================================================
  async getProductDetails(req, res) {
    try {
      const { id } = req.params;

      const product = await PharmacyProduct.findOne({
        where: {
          id,
          is_active: true,
        },
        include: [
          {
            model: PharmacyCategory,
            as: "category",
            attributes: ["id", "name", "icon"],
          },
          {
            model: Store,
            as: "store",
            attributes: ["id", "nome_fantasia", "categoria"],
          },
        ],
      });

      if (!product) {
        return res.status(404).json({
          error: "Produto não encontrado",
        });
      }

      // Formatar com URL completa
      const formatted = {
        ...product.toJSON(),
        image: buildImageUrl(product.image),
      };

      return res.json({
        product: formatted,
      });
    } catch (err) {
      console.error("Erro ao buscar detalhes do produto:", err);
      return res.status(500).json({
        error: "Erro ao buscar produto",
      });
    }
  },
};
