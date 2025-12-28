const { Op } = require("sequelize");
const { ClientAddress, ClientUser } = require("../models");

module.exports = {
  // Listar endereços do cliente
  async list(req, res) {
    try {
      const userId = req.userId;
      if (!userId) {
        return res.status(401).json({ ok: false, error: "Usuário não autenticado." });
      }

      const addresses = await ClientAddress.findAll({
        where: { client_id: userId },
        order: [["is_default", "DESC"], ["created_at", "DESC"]],
      });

      return res.json({ ok: true, addresses });
    } catch (err) {
      console.error("Erro list client addresses:", err);
      return res.status(500).json({ ok: false, error: "Erro interno ao listar endereços." });
    }
  },

  // Criar novo endereço
  async create(req, res) {
    try {
      const userId = req.userId;
      if (!userId) {
        return res.status(401).json({ ok: false, error: "Usuário não autenticado." });
      }

      const {
        label,
        street,
        number,
        complement,
        neighborhood,
        city,
        state,
        zipcode,
        reference,
        is_default,
      } = req.body;

      // Validação
      if (!label || !street || !number || !neighborhood || !city || !state || !zipcode) {
        return res.status(400).json({
          ok: false,
          error: "Campos obrigatórios: label, street, number, neighborhood, city, state, zipcode",
        });
      }

      // Se marcar como padrão, desmarca os outros
      if (is_default) {
        await ClientAddress.update(
          { is_default: false },
          { where: { client_id: userId } }
        );
      }

      const address = await ClientAddress.create({
        client_id: userId,
        label,
        street,
        number,
        complement: complement || null,
        neighborhood,
        city,
        state: state.toUpperCase(),
        zipcode: zipcode.replace(/\D/g, ""), // Remove caracteres não numéricos
        reference: reference || null,
        is_default: is_default || false,
      });

      return res.status(201).json({ ok: true, address });
    } catch (err) {
      console.error("Erro create client address:", err);
      return res.status(500).json({ ok: false, error: "Erro interno ao criar endereço." });
    }
  },

  // Atualizar endereço
  async update(req, res) {
    try {
      const userId = req.userId;
      const { id } = req.params;

      if (!userId) {
        return res.status(401).json({ ok: false, error: "Usuário não autenticado." });
      }

      const address = await ClientAddress.findOne({
        where: { id, client_id: userId },
      });

      if (!address) {
        return res.status(404).json({ ok: false, error: "Endereço não encontrado." });
      }

      const {
        label,
        street,
        number,
        complement,
        neighborhood,
        city,
        state,
        zipcode,
        reference,
        is_default,
      } = req.body;

      // Se marcar como padrão, desmarca os outros
      if (is_default && !address.is_default) {
        await ClientAddress.update(
          { is_default: false },
          { where: { client_id: userId, id: { [Op.ne]: id } } }
        );
      }

      if (label) address.label = label;
      if (street) address.street = street;
      if (number) address.number = number;
      if (complement !== undefined) address.complement = complement || null;
      if (neighborhood) address.neighborhood = neighborhood;
      if (city) address.city = city;
      if (state) address.state = state.toUpperCase();
      if (zipcode) address.zipcode = zipcode.replace(/\D/g, "");
      if (reference !== undefined) address.reference = reference || null;
      if (is_default !== undefined) address.is_default = is_default;

      await address.save();

      return res.json({ ok: true, address });
    } catch (err) {
      console.error("Erro update client address:", err);
      return res.status(500).json({ ok: false, error: "Erro interno ao atualizar endereço." });
    }
  },

  // Deletar endereço
  async delete(req, res) {
    try {
      const userId = req.userId;
      const { id } = req.params;

      if (!userId) {
        return res.status(401).json({ ok: false, error: "Usuário não autenticado." });
      }

      const address = await ClientAddress.findOne({
        where: { id, client_id: userId },
      });

      if (!address) {
        return res.status(404).json({ ok: false, error: "Endereço não encontrado." });
      }

      await address.destroy();

      return res.json({ ok: true, message: "Endereço removido com sucesso." });
    } catch (err) {
      console.error("Erro delete client address:", err);
      return res.status(500).json({ ok: false, error: "Erro interno ao remover endereço." });
    }
  },

  // Definir endereço como padrão
  async setDefault(req, res) {
    try {
      const userId = req.userId;
      const { id } = req.params;

      if (!userId) {
        return res.status(401).json({ ok: false, error: "Usuário não autenticado." });
      }

      const address = await ClientAddress.findOne({
        where: { id, client_id: userId },
      });

      if (!address) {
        return res.status(404).json({ ok: false, error: "Endereço não encontrado." });
      }

      // Desmarca todos os outros como padrão
      await ClientAddress.update(
        { is_default: false },
        { where: { client_id: userId } }
      );

      // Marca este como padrão
      address.is_default = true;
      await address.save();

      return res.json({ ok: true, address });
    } catch (err) {
      console.error("Erro setDefault client address:", err);
      return res.status(500).json({ ok: false, error: "Erro interno ao definir endereço padrão." });
    }
  },
};



