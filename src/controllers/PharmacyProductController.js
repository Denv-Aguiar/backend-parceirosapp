const path = require("path");
const fs = require("fs");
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
  // LISTAR PRODUTOS DE FARMÁCIA POR LOJA
  // ============================================================
  async listByStore(req, res) {
    try {
      const { store_id } = req.params;
      const {
        category_id,
        requires_prescription,
        controlled_medication,
        is_available,
        page = 1,
        limit = 50,
      } = req.query;

      if (!store_id) {
        return res.status(400).json({
          error: "store_id é obrigatório",
        });
      }

      // Construir filtros
      const where = {
        store_id,
        is_active: true,
      };

      if (category_id) where.pharmacy_category_id = category_id;
      if (requires_prescription !== undefined)
        where.requires_prescription = requires_prescription === "true";
      if (controlled_medication !== undefined)
        where.controlled_medication = controlled_medication === "true";
      if (is_available !== undefined)
        where.is_available = is_available === "true";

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
        ],
        order: [["name", "ASC"]],
        limit: parseInt(limit),
        offset: parseInt(offset),
      });

      // Normalizar URLs de imagem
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
      console.error("Erro ao listar produtos de farmácia:", err);
      return res.status(500).json({
        error: "Erro ao listar produtos",
      });
    }
  },

  // ============================================================
  // BUSCAR PRODUTO POR ID
  // ============================================================
  async getById(req, res) {
    try {
      const { id } = req.params;

      const product = await PharmacyProduct.findByPk(id, {
        include: [
          {
            model: PharmacyCategory,
            as: "category",
            attributes: ["id", "name", "icon"],
          },
        ],
      });

      if (!product) {
        return res.status(404).json({
          error: "Produto não encontrado",
        });
      }

      // Normalizar URL da imagem
      const formatted = {
        ...product.toJSON(),
        image: buildImageUrl(product.image),
      };

      return res.json({
        product: formatted,
      });
    } catch (err) {
      console.error("Erro ao buscar produto de farmácia:", err);
      return res.status(500).json({
        error: "Erro ao buscar produto",
      });
    }
  },

  // ============================================================
  // LISTAR PRODUTOS POR CATEGORIA
  // ============================================================
  async listByCategory(req, res) {
    try {
      const { category_id } = req.params;
      const { is_available } = req.query;

      const where = {
        pharmacy_category_id: category_id,
        is_active: true,
      };

      if (is_available !== undefined) {
        where.is_available = is_available === "true";
      }

      const products = await PharmacyProduct.findAll({
        where,
        include: [
          {
            model: PharmacyCategory,
            as: "category",
            attributes: ["id", "name", "icon"],
          },
        ],
        order: [["name", "ASC"]],
      });

      // Normalizar URLs
      const formatted = products.map((p) => ({
        ...p.toJSON(),
        image: buildImageUrl(p.image),
      }));

      return res.json({
        products: formatted,
      });
    } catch (err) {
      console.error("Erro ao listar produtos por categoria:", err);
      return res.status(500).json({
        error: "Erro ao listar produtos",
      });
    }
  },

  // ============================================================
  // LISTAR APENAS MEDICAMENTOS (RECEITA/CONTROLADOS)
  // ============================================================
  async listMedications(req, res) {
    try {
      const { store_id } = req.query;

      if (!store_id) {
        return res.status(400).json({
          error: "store_id é obrigatório",
        });
      }

      const products = await PharmacyProduct.findAll({
        where: {
          store_id,
          is_active: true,
          [Op.or]: [
            { requires_prescription: true },
            { controlled_medication: true },
          ],
        },
        include: [
          {
            model: PharmacyCategory,
            as: "category",
            attributes: ["id", "name", "icon"],
          },
        ],
        order: [["name", "ASC"]],
      });

      // Normalizar URLs
      const formatted = products.map((p) => ({
        ...p.toJSON(),
        image: buildImageUrl(p.image),
      }));

      return res.json({
        medications: formatted,
      });
    } catch (err) {
      console.error("Erro ao listar medicamentos:", err);
      return res.status(500).json({
        error: "Erro ao listar medicamentos",
      });
    }
  },

  // ============================================================
  // CRIAR PRODUTO DE FARMÁCIA
  // ============================================================
  async create(req, res) {
    try {
      console.log("🔵 PharmacyProductController.create - Iniciando");
      console.log("🔵 req.body:", req.body);
      console.log("🔵 req.file:", req.file);
      console.log("🔵 req.file exists:", !!req.file);

      const {
        store_id,
        pharmacy_category_id,
        name,
        description,
        price,
        ean_code,
        active_ingredient,
        requires_prescription = false,
        controlled_medication = false,
        dosage,
        manufacturer,
        stock_quantity = 0,
        is_available = true,
      } = req.body;

      // Validações
      if (!store_id || !pharmacy_category_id || !name || !price) {
        return res.status(400).json({
          error:
            "Campos obrigatórios: store_id, pharmacy_category_id, name, price",
        });
      }

      // Verificar se loja existe
      const store = await Store.findByPk(store_id);
      if (!store) {
        return res.status(404).json({ error: "Loja não encontrada" });
      }

      // Verificar se categoria existe e pertence à loja
      const category = await PharmacyCategory.findByPk(pharmacy_category_id);
      if (!category) {
        return res.status(404).json({ error: "Categoria não encontrada" });
      }

      if (category.store_id !== Number(store_id)) {
        return res.status(400).json({
          error: "Categoria não pertence à loja fornecida",
        });
      }

      // Upload de imagem
      let image_url = null;
      if (req.file) {
        console.log("✅ Imagem recebida pelo Multer!");
        console.log("✅ Filename:", req.file.filename);
        console.log("✅ Path temporário:", req.file.path);
        console.log("🔍 Store object:", store);
        console.log("🔍 Store nome_fantasia:", store ? store.nome_fantasia : "STORE IS NULL");

        if (!store || !store.nome_fantasia) {
          console.error("❌ Store ou store.nome_fantasia é undefined/null!");
          throw new Error("Loja não encontrada ou sem nome");
        }

        // Sanitiza o nome da loja para criar a pasta
        const storeName = store.nome_fantasia
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "") // Remove acentos
          .replace(/[^a-z0-9]/g, "-") // Substitui não alfanuméricos por hífen
          .replace(/-+/g, "-") // Remove hífens duplicados
          .replace(/^-|-$/g, ""); // Remove hífens no início e fim

        console.log("📁 Nome da farmácia sanitizado:", storeName);

        // Cria o caminho final: src/uploads/pharmacy/{nome-farmacia}/products
        const pharmacyDir = path.join(
          __dirname,
          "..",
          "uploads",
          "pharmacy",
          storeName,
          "products"
        );

        // Cria o diretório se não existir
        if (!fs.existsSync(pharmacyDir)) {
          fs.mkdirSync(pharmacyDir, { recursive: true });
          console.log("✅ Diretório criado:", pharmacyDir);
        }

        // Move o arquivo da pasta temp para a pasta da farmácia
        const finalPath = path.join(pharmacyDir, req.file.filename);

        // Verifica se o arquivo temp existe antes de mover
        if (fs.existsSync(req.file.path)) {
          fs.renameSync(req.file.path, finalPath);
          console.log("✅ Arquivo movido para:", finalPath);
        } else {
          console.error("❌ Arquivo temporário não encontrado:", req.file.path);
          throw new Error("Arquivo temporário não encontrado");
        }

        // Monta a URL relativa
        image_url = `/uploads/pharmacy/${storeName}/products/${req.file.filename}`;

        console.log("✅ Image URL salva:", image_url);
      } else {
        console.log("⚠️ Nenhuma imagem foi recebida no req.file");
      }

      // Criar produto
      const product = await PharmacyProduct.create({
        store_id,
        pharmacy_category_id,
        name,
        description: description || null,
        price: parseFloat(price),
        image: image_url,
        ean_code: ean_code || null,
        active_ingredient: active_ingredient || null,
        requires_prescription:
          requires_prescription === "true" || requires_prescription === true,
        controlled_medication:
          controlled_medication === "true" || controlled_medication === true,
        dosage: dosage || null,
        manufacturer: manufacturer || null,
        stock_quantity: parseInt(stock_quantity) || 0,
        is_available: is_available === "true" || is_available === true,
        is_active: true,
      });

      // Buscar produto criado com categoria
      const createdProduct = await PharmacyProduct.findByPk(product.id, {
        include: [
          {
            model: PharmacyCategory,
            as: "category",
            attributes: ["id", "name", "icon"],
          },
        ],
      });

      // Normalizar URL
      const formatted = {
        ...createdProduct.toJSON(),
        image: buildImageUrl(createdProduct.image),
      };

      console.log("📤 Produto sendo retornado:");
      console.log("  - ID:", formatted.id);
      console.log("  - Nome:", formatted.name);
      console.log("  - Image (raw):", createdProduct.image);
      console.log("  - Image (formatted):", formatted.image);

      return res.status(201).json({
        ok: true,
        product: formatted,
        message: "Produto criado com sucesso",
      });
    } catch (err) {
      console.error("Erro ao criar produto de farmácia:", err);
      return res.status(500).json({
        error: "Erro ao criar produto",
      });
    }
  },

  // ============================================================
  // ATUALIZAR PRODUTO DE FARMÁCIA
  // ============================================================
  async update(req, res) {
    try {
      const { id } = req.params;
      const {
        name,
        description,
        price,
        pharmacy_category_id,
        ean_code,
        active_ingredient,
        requires_prescription,
        controlled_medication,
        dosage,
        manufacturer,
        stock_quantity,
        is_available,
        is_active,
      } = req.body;

      // Buscar produto
      const product = await PharmacyProduct.findByPk(id);

      if (!product) {
        return res.status(404).json({
          error: "Produto não encontrado",
        });
      }

      // Se estiver alterando categoria, validar
      if (pharmacy_category_id && pharmacy_category_id !== product.pharmacy_category_id) {
        const category = await PharmacyCategory.findByPk(pharmacy_category_id);
        if (!category) {
          return res.status(404).json({ error: "Categoria não encontrada" });
        }
        if (category.store_id !== product.store_id) {
          return res.status(400).json({
            error: "Categoria não pertence à mesma loja",
          });
        }
      }

      // Upload de nova imagem
      let image_url = product.image;
      if (req.file) {
        // Buscar a loja do produto
        const store = await Store.findByPk(product.store_id);

        if (!store || !store.nome_fantasia) {
          throw new Error("Loja não encontrada ou sem nome");
        }

        // Sanitiza o nome da loja
        const storeName = store.nome_fantasia
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-|-$/g, "");

        // Cria o caminho final: src/uploads/pharmacy/{nome-farmacia}/products
        const pharmacyDir = path.join(
          __dirname,
          "..",
          "uploads",
          "pharmacy",
          storeName,
          "products"
        );

        // Cria o diretório se não existir
        if (!fs.existsSync(pharmacyDir)) {
          fs.mkdirSync(pharmacyDir, { recursive: true });
        }

        // Move o arquivo da pasta temp para a pasta da farmácia
        const finalPath = path.join(pharmacyDir, req.file.filename);
        fs.renameSync(req.file.path, finalPath);
        console.log("✅ Arquivo movido para:", finalPath);

        // Deletar imagem antiga se existir
        if (product.image) {
          const oldImagePath = path.join(__dirname, "..", "..", product.image);
          if (fs.existsSync(oldImagePath)) {
            fs.unlinkSync(oldImagePath);
            console.log("🗑️ Imagem antiga deletada:", oldImagePath);
          }
        }

        // Monta a URL relativa
        image_url = `/uploads/pharmacy/${storeName}/products/${req.file.filename}`;

        console.log("✅ Nova imagem salva:", image_url);
      }

      // Atualizar produto
      await product.update({
        name: name ?? product.name,
        description: description !== undefined ? description : product.description,
        price: price !== undefined ? parseFloat(price) : product.price,
        pharmacy_category_id: pharmacy_category_id ?? product.pharmacy_category_id,
        image: image_url,
        ean_code: ean_code !== undefined ? ean_code : product.ean_code,
        active_ingredient:
          active_ingredient !== undefined
            ? active_ingredient
            : product.active_ingredient,
        requires_prescription:
          requires_prescription !== undefined
            ? requires_prescription === "true" || requires_prescription === true
            : product.requires_prescription,
        controlled_medication:
          controlled_medication !== undefined
            ? controlled_medication === "true" || controlled_medication === true
            : product.controlled_medication,
        dosage: dosage !== undefined ? dosage : product.dosage,
        manufacturer: manufacturer !== undefined ? manufacturer : product.manufacturer,
        stock_quantity:
          stock_quantity !== undefined
            ? parseInt(stock_quantity)
            : product.stock_quantity,
        is_available:
          is_available !== undefined
            ? is_available === "true" || is_available === true
            : product.is_available,
        is_active:
          is_active !== undefined
            ? is_active === "true" || is_active === true
            : product.is_active,
      });

      // Buscar produto atualizado com categoria
      const updatedProduct = await PharmacyProduct.findByPk(id, {
        include: [
          {
            model: PharmacyCategory,
            as: "category",
            attributes: ["id", "name", "icon"],
          },
        ],
      });

      // Normalizar URL
      const formatted = {
        ...updatedProduct.toJSON(),
        image: buildImageUrl(updatedProduct.image),
      };

      return res.json({
        ok: true,
        product: formatted,
        message: "Produto atualizado com sucesso",
      });
    } catch (err) {
      console.error("Erro ao atualizar produto de farmácia:", err);
      return res.status(500).json({
        error: "Erro ao atualizar produto",
      });
    }
  },

  // ============================================================
  // DELETAR PRODUTO DE FARMÁCIA
  // ============================================================
  async delete(req, res) {
    try {
      const { id } = req.params;

      // Buscar produto
      const product = await PharmacyProduct.findByPk(id);

      if (!product) {
        return res.status(404).json({
          error: "Produto não encontrado",
        });
      }

      // TODO: Verificar se produto está em pedidos
      // Por enquanto, apenas desativar (soft delete)

      // Deletar imagem do disco
      if (product.image) {
        const imagePath = path.join(__dirname, "..", "..", product.image);
        if (fs.existsSync(imagePath)) {
          fs.unlinkSync(imagePath);
        }
      }

      // Soft delete
      await product.update({ is_active: false });

      return res.json({
        ok: true,
        message: "Produto excluído com sucesso",
      });
    } catch (err) {
      console.error("Erro ao deletar produto de farmácia:", err);
      return res.status(500).json({
        error: "Erro ao deletar produto",
      });
    }
  },

  // ============================================================
  // ALTERNAR DISPONIBILIDADE
  // ============================================================
  async toggleAvailability(req, res) {
    try {
      const { id } = req.params;

      const product = await PharmacyProduct.findByPk(id);

      if (!product) {
        return res.status(404).json({
          error: "Produto não encontrado",
        });
      }

      await product.update({
        is_available: !product.is_available,
      });

      return res.json({
        ok: true,
        product,
        message: `Produto ${product.is_available ? "disponibilizado" : "indisponibilizado"} com sucesso`,
      });
    } catch (err) {
      console.error("Erro ao alternar disponibilidade:", err);
      return res.status(500).json({
        error: "Erro ao alternar disponibilidade",
      });
    }
  },

  // ============================================================
  // ATUALIZAR ESTOQUE
  // ============================================================
  async updateStock(req, res) {
    try {
      const { id } = req.params;
      const { stock_quantity } = req.body;

      if (stock_quantity === undefined || stock_quantity === null) {
        return res.status(400).json({
          error: "stock_quantity é obrigatório",
        });
      }

      const product = await PharmacyProduct.findByPk(id);

      if (!product) {
        return res.status(404).json({
          error: "Produto não encontrado",
        });
      }

      await product.update({
        stock_quantity: parseInt(stock_quantity),
      });

      return res.json({
        ok: true,
        product,
        message: "Estoque atualizado com sucesso",
      });
    } catch (err) {
      console.error("Erro ao atualizar estoque:", err);
      return res.status(500).json({
        error: "Erro ao atualizar estoque",
      });
    }
  },
};
