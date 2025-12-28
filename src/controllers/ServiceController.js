const { Service, ServiceCategory, Store } = require('../models');
const { Op } = require('sequelize');

// Helper para construir URL completa da imagem
function buildImageUrl(imagePath) {
  if (!imagePath) return null;
  if (imagePath.startsWith('http')) return imagePath;
  const baseUrl = process.env.APP_URL || 'http://localhost:3334';
  return `${baseUrl}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
}

module.exports = {
  // ===================================================
  // LISTAR SERVICOS DA LOJA LOGADA
  // ===================================================
  async listServices(req, res) {
    try {
      const storeId = req.storeId; // Vem do middleware de autenticacao

      const services = await Service.findAll({
        where: { store_id: storeId },
        include: [
          {
            model: ServiceCategory,
            as: 'category',
            attributes: ['id', 'name', 'icon'],
          },
        ],
        order: [['created_at', 'DESC']],
      });

      // Formatar imagens
      const formatted = services.map((s) => ({
        ...s.toJSON(),
        image: buildImageUrl(s.image),
      }));

      return res.json({ services: formatted });
    } catch (err) {
      console.error('Erro ao listar servicos:', err);
      return res.status(500).json({ error: 'Erro ao listar servicos' });
    }
  },

  // ===================================================
  // BUSCAR SERVICO POR ID
  // ===================================================
  async getService(req, res) {
    try {
      const { id } = req.params;
      const storeId = req.storeId;

      const service = await Service.findOne({
        where: { id, store_id: storeId },
        include: [
          {
            model: ServiceCategory,
            as: 'category',
            attributes: ['id', 'name', 'icon'],
          },
        ],
      });

      if (!service) {
        return res.status(404).json({ error: 'Servico nao encontrado' });
      }

      const formatted = {
        ...service.toJSON(),
        image: buildImageUrl(service.image),
      };

      return res.json({ service: formatted });
    } catch (err) {
      console.error('Erro ao buscar servico:', err);
      return res.status(500).json({ error: 'Erro ao buscar servico' });
    }
  },

  // ===================================================
  // CRIAR SERVICO
  // ===================================================
  async createService(req, res) {
    try {
      const storeId = req.storeId;
      const { category_id, name, description, price, duration_minutes } = req.body;

      // Validacoes
      if (!name || !price || !duration_minutes) {
        return res.status(400).json({ error: 'Nome, preco e duracao sao obrigatorios' });
      }

      // Se vier imagem do upload
      let imagePath = null;
      if (req.file) {
        imagePath = `/uploads/services/${req.file.filename}`;
      }

      const service = await Service.create({
        store_id: storeId,
        category_id: category_id || null,
        name,
        description,
        price,
        duration_minutes,
        image: imagePath,
        is_active: true,
      });

      const formatted = {
        ...service.toJSON(),
        image: buildImageUrl(service.image),
      };

      return res.status(201).json({ service: formatted });
    } catch (err) {
      console.error('Erro ao criar servico:', err);
      return res.status(500).json({ error: 'Erro ao criar servico' });
    }
  },

  // ===================================================
  // ATUALIZAR SERVICO
  // ===================================================
  async updateService(req, res) {
    try {
      const { id } = req.params;
      const storeId = req.storeId;
      const { category_id, name, description, price, duration_minutes, is_active } = req.body;

      const service = await Service.findOne({
        where: { id, store_id: storeId },
      });

      if (!service) {
        return res.status(404).json({ error: 'Servico nao encontrado' });
      }

      // Se vier nova imagem
      let imagePath = service.image;
      if (req.file) {
        imagePath = `/uploads/services/${req.file.filename}`;
      }

      await service.update({
        category_id: category_id !== undefined ? category_id : service.category_id,
        name: name || service.name,
        description: description !== undefined ? description : service.description,
        price: price !== undefined ? price : service.price,
        duration_minutes: duration_minutes !== undefined ? duration_minutes : service.duration_minutes,
        image: imagePath,
        is_active: is_active !== undefined ? is_active : service.is_active,
      });

      const formatted = {
        ...service.toJSON(),
        image: buildImageUrl(service.image),
      };

      return res.json({ service: formatted });
    } catch (err) {
      console.error('Erro ao atualizar servico:', err);
      return res.status(500).json({ error: 'Erro ao atualizar servico' });
    }
  },

  // ===================================================
  // DELETAR SERVICO
  // ===================================================
  async deleteService(req, res) {
    try {
      const { id } = req.params;
      const storeId = req.storeId;

      const service = await Service.findOne({
        where: { id, store_id: storeId },
      });

      if (!service) {
        return res.status(404).json({ error: 'Servico nao encontrado' });
      }

      await service.destroy();

      return res.json({ message: 'Servico deletado com sucesso' });
    } catch (err) {
      console.error('Erro ao deletar servico:', err);
      return res.status(500).json({ error: 'Erro ao deletar servico' });
    }
  },

  // ===================================================
  // LISTAR CATEGORIAS DE SERVICOS
  // ===================================================
  async listCategories(req, res) {
    try {
      const storeId = req.storeId;

      const categories = await ServiceCategory.findAll({
        where: { store_id: storeId, is_active: true },
        order: [['name', 'ASC']],
      });

      return res.json({ categories });
    } catch (err) {
      console.error('Erro ao listar categorias:', err);
      return res.status(500).json({ error: 'Erro ao listar categorias' });
    }
  },

  // ===================================================
  // CRIAR CATEGORIA DE SERVICO
  // ===================================================
  async createCategory(req, res) {
    try {
      const storeId = req.storeId;
      const { name, description, icon } = req.body;

      if (!name) {
        return res.status(400).json({ error: 'Nome da categoria e obrigatorio' });
      }

      const category = await ServiceCategory.create({
        store_id: storeId,
        name,
        description,
        icon,
        is_active: true,
      });

      return res.status(201).json({ category });
    } catch (err) {
      console.error('Erro ao criar categoria:', err);
      return res.status(500).json({ error: 'Erro ao criar categoria' });
    }
  },

  // ===================================================
  // ATUALIZAR CATEGORIA
  // ===================================================
  async updateCategory(req, res) {
    try {
      const { id } = req.params;
      const storeId = req.storeId;
      const { name, description, icon, is_active } = req.body;

      const category = await ServiceCategory.findOne({
        where: { id, store_id: storeId },
      });

      if (!category) {
        return res.status(404).json({ error: 'Categoria nao encontrada' });
      }

      await category.update({
        name: name || category.name,
        description: description !== undefined ? description : category.description,
        icon: icon !== undefined ? icon : category.icon,
        is_active: is_active !== undefined ? is_active : category.is_active,
      });

      return res.json({ category });
    } catch (err) {
      console.error('Erro ao atualizar categoria:', err);
      return res.status(500).json({ error: 'Erro ao atualizar categoria' });
    }
  },

  // ===================================================
  // DELETAR CATEGORIA
  // ===================================================
  async deleteCategory(req, res) {
    try {
      const { id } = req.params;
      const storeId = req.storeId;

      const category = await ServiceCategory.findOne({
        where: { id, store_id: storeId },
      });

      if (!category) {
        return res.status(404).json({ error: 'Categoria nao encontrada' });
      }

      await category.destroy();

      return res.json({ message: 'Categoria deletada com sucesso' });
    } catch (err) {
      console.error('Erro ao deletar categoria:', err);
      return res.status(500).json({ error: 'Erro ao deletar categoria' });
    }
  },
};
