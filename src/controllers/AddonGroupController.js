const { AddonGroup, AddonItem } = require("../models");

module.exports = {
  // Criar grupo
  async create(req, res) {
    try {
      const { store_id, name, min, max } = req.body;

      if (!store_id || !name) {
        return res.status(400).json({ error: "store_id e name são obrigatórios" });
      }

      const group = await AddonGroup.create({
        store_id,
        name,
        min: min ?? 0,
        max: max ?? 1,
        required: false,
        active: true,
      });

      return res.status(201).json(group);
    } catch (err) {
      console.error("Erro ao criar grupo:", err);
      return res.status(500).json({ error: "Erro ao criar grupo" });
    }
  },

  // Listar grupos de uma loja (com itens)
  async listByStore(req, res) {
    try {
      const { store_id } = req.params;

      const list = await AddonGroup.findAll({
        where: { store_id },
        order: [["id", "DESC"]],
        include: [
          {
            model: AddonItem,
            as: "items",
            required: false,
          },
        ],
      });

      return res.json(list);
    } catch (err) {
      console.error("Erro ao listar grupos:", err);
      return res.status(500).json({ error: "Erro ao listar grupos" });
    }
  },

  // Atualizar grupo
  async update(req, res) {
    try {
      const { id } = req.params;
      const { name, required, min, max, active } = req.body;

      const group = await AddonGroup.findByPk(id);
      if (!group) return res.status(404).json({ error: "Group not found" });

      await group.update({ name, required, min, max, active });
      return res.json(group);
    } catch (err) {
      console.error("Erro ao atualizar grupo:", err);
      return res.status(500).json({ error: "Failed to update addon group" });
    }
  },

  // Excluir grupo (hard delete) + itens do grupo
  async delete(req, res) {
    try {
      const { id } = req.params;
      const group = await AddonGroup.findByPk(id);

      if (!group) return res.status(404).json({ error: "Group not found" });

      await AddonItem.destroy({ where: { group_id: id } });
      await group.destroy();

      return res.json({ success: true });
    } catch (err) {
      console.error("Erro ao excluir grupo:", err);
      return res.status(500).json({ error: "Failed to delete addon group" });
    }
  },
};
