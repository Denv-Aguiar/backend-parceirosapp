const { Store, Product, Category, StoreSettings, AppSettings } = require("../models");
const { Op } = require("sequelize");
const { buildFileUrl } = require("../utils/fileUrl");

const mapProduct = (product) => ({
  id: product.id,
  name: product.name,
  description: product.description,
  price: Number(product.price),
  image_url: buildFileUrl(product.image),
  category_id: product.category_id,
  category_name: product.category?.name || null,
  store_id: product.store_id,
});

const mapStore = (store, withRelations = false, appSettings) => {
  const settings = store.settings || {};
  const appFee =
    appSettings?.service_fee !== undefined
      ? Number(appSettings.service_fee || 0)
      : 0;
  const base = {
    id: store.id,
    nome_fantasia: store.nome_fantasia,
    categoria: store.categoria,
    rating: store.rating ?? 4.8,
    rating_count: store.rating_count ?? 0,
    estimated_delivery_time: store.avg_prep_time ?? 30,
    delivery_fee: Number(settings.delivery_fee || 0),
    min_order_value: Number(settings.min_delivery_value || 0),
    service_fee: appFee,
    is_online: store.is_online ?? true,
    profile_image_url: buildFileUrl(store.profile_image),
    cover_image_url: buildFileUrl(store.cover_image),
    cidade: store.cidade,
    estado: store.estado,
  };

  if (withRelations && store.categories) {
    base.categories = store.categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      products: (cat.products || []).map(mapProduct),
    }));
  }

  return base;
};

module.exports = {
  async listStores(req, res) {
    try {
      const { category } = req.query;
      const where = {
        status: {
          [Op.ne]: "reprovado",
        },
      };

      if (category) {
        where.categoria = category;
      }

      const stores = await Store.findAll({
        where,
        include: [
          { model: StoreSettings, as: "settings" },
        ],
        order: [["id", "DESC"]],
      });

      const appSettings = await AppSettings.findOne();
      return res.json(stores.map((s) => mapStore(s, false, appSettings)));
    } catch (err) {
      console.error("Erro em PublicController.listStores:", err);
      return res.status(500).json({ error: "Erro ao listar lojas pÚblicas." });
    }
  },

  async searchStores(req, res) {
    try {
      const { q, category } = req.query;

      const where = {
        status: {
          [Op.ne]: "reprovado",
        },
      };

      if (category) {
        where.categoria = category;
      }

      if (q) {
        where.nome_fantasia = {
          [Op.like]: `%${q}%`,
        };
      }

      const stores = await Store.findAll({
        where,
        include: [
          { model: StoreSettings, as: "settings" },
        ],
        order: [["nome_fantasia", "ASC"]],
      });

      const appSettings = await AppSettings.findOne();
      return res.json(stores.map((s) => mapStore(s, false, appSettings)));
    } catch (err) {
      console.error("Erro em PublicController.searchStores:", err);
      return res.status(500).json({ error: "Erro ao buscar lojas." });
    }
  },

  async getStore(req, res) {
    try {
      const { id } = req.params;
      const store = await Store.findByPk(id, {
        include: [
          { model: StoreSettings, as: "settings" },
          {
            model: Category,
            as: "categories",
            include: [
              {
                model: Product,
                as: "products",
                include: [
                  {
                    model: Category,
                    as: "category",
                    attributes: ["id", "name"],
                  },
                ],
              },
            ],
          },
        ],
      });
      if (!store || store.status === "reprovado") {
        return res.status(404).json({ error: "Loja não encontrada." });
      }
      const appSettings = await AppSettings.findOne();
      return res.json(mapStore(store, true, appSettings));
    } catch (err) {
      console.error("Erro em PublicController.getStore:", err);
      return res.status(500).json({ error: "Erro ao buscar loja." });
    }
  },

  async listProducts(req, res) {
    try {
      const { store_id, limit = 50 } = req.query;
      const where = {};
      if (store_id) where.store_id = store_id;

      const products = await Product.findAll({
        where,
        include: [
          {
            association: "store",
            attributes: ["id", "nome_fantasia", "categoria"],
          },
          {
            model: Category,
            as: "category",
            attributes: ["id", "name"],
          },
        ],
        order: [["id", "DESC"]],
        limit: Number(limit) || 50,
      });

      const mapped = products.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        price: Number(p.price),
        image: p.image ? buildFileUrl(p.image) : null,
        store_id: p.store_id,
        store_name: p.store?.nome_fantasia || null,
        store_category: p.store?.categoria || null,
        category_id: p.category_id,
        category_name: p.category?.name || null,
      }));

      return res.json(mapped);
    } catch (err) {
      console.error("Erro em PublicController.listProducts:", err);
      return res.status(500).json({ error: "Erro ao listar produtos." });
    }
  },

  async getProduct(req, res) {
    try {
      const { id } = req.params;
      const product = await Product.findByPk(id, {
        include: [
          {
            association: "store",
            // sem atributos explicitados para evitar erro quando a coluna não existir na tabela
          },
          {
            model: Category,
            as: "category",
            attributes: ["id", "name"],
          },
          {
            association: "addonGroups",
            include: [{ association: "items" }],
          },
        ],
      });

      if (!product) return res.status(404).json({ error: "Produto não encontrado" });

      const mapped = mapProduct(product);
      mapped.store = product.store ? mapStore(product.store) : null;
      mapped.addonGroups =
        product.addonGroups?.map((group) => ({
          id: group.id,
          name: group.name,
          min: group.min || 0,
          max: group.max || group.items?.length || 0,
          required: group.required ?? false,
          items:
            group.items?.map((it) => ({
              id: it.id,
              name: it.name,
              price: Number(it.price),
              image_url: buildFileUrl(
                it.image
                  ? it.image.includes("uploads")
                    ? it.image
                    : `/uploads/addons/${it.image}`
                  : null
              ),
            })) || [],
        })) || [];

      return res.json(mapped);
    } catch (err) {
      console.error("Erro em PublicController.getProduct:", err);
      return res.status(500).json({ error: "Erro ao buscar produto." });
    }
  },
};
