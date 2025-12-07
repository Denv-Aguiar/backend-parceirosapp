const { AddonItem, AddonGroup } = require("../models");
const path = require("path");

module.exports = {
  // ==========================================
  // CREATE ITEM
  // ==========================================
  async create(req, res) {
    try {
      console.log("--------------------------------");
      console.log("DEBUG ADDON ITEM CREATE:");

      console.log("REQ.BODY (Campos de texto):", req.body);
      console.log("REQ.FILE (Dados da imagem):", req.file);

      let { group_id, name, price, active } = req.body;

      if (!group_id) {
        return res.status(400).json({ error: "group_id é obrigatório" });
      }

      // Normalizar preço
      price = price ? String(price).replace(",", ".") : "0";

      // Se veio arquivo, salvar o nome
      let image = null;
      if (req.file) {
        image = req.file.filename;
      }

      const item = await AddonItem.create({
        group_id,
        name,
        price,
        image,
        active: active ? 1 : 1,
      });

      return res.status(201).json(item);
    } catch (err) {
      console.error("ERRO AO CRIAR ADDON ITEM:", err);
      return res.status(500).json({ error: "Erro ao criar item" });
    }
  },

  // ==========================================
  // LISTAR POR GRUPO
  // ==========================================
  async list(req, res) {
    try {
      const { group_id } = req.params;
      const items = await AddonItem.findAll({ where: { group_id } });
      return res.json(items);
    } catch (err) {
      return res.status(500).json({ error: "Erro ao listar items" });
    }
  },

  // ==========================================
  // UPDATE
  // ==========================================
  async update(req, res) {
    try {
      const { id } = req.params;
      let { name, price, active } = req.body;

      price = price ? String(price).replace(",", ".") : undefined;

      let item = await AddonItem.findByPk(id);
      if (!item) return res.status(404).json({ error: "Item não encontrado" });

      // Atualiza imagem se veio nova
      if (req.file) {
        item.image = req.file.filename;
      }

      // Só atualiza campos enviados
      if (name !== undefined) item.name = name;
      if (price !== undefined) item.price = price;
      if (active !== undefined) item.active = active;

      await item.save();

      return res.json(item);
    } catch (err) {
      console.error("ERRO AO ATUALIZAR ITEM:", err);
      return res.status(500).json({ error: "Erro ao atualizar item" });
    }
  },

  // ==========================================
  // DELETE
  // ==========================================
  async delete(req, res) {
    try {
      const { id } = req.params;

      const item = await AddonItem.findByPk(id);
      if (!item) return res.status(404).json({ error: "Item não encontrado" });

      await item.destroy();

      return res.json({ success: true });
    } catch (err) {
      console.error("ERRO AO DELETAR ITEM:", err);
      return res.status(500).json({ error: "Erro ao deletar item" });
    }
  },
};
