const { Store, User } = require("../models");
const { buildFileUrl } = require("../utils/fileUrl");

module.exports = {
  // ============================================================
  // GET /store/me  => dados da loja logada + métricas básicas
  // ============================================================
  async me(req, res) {
    try {
      const userId = req.userId;

      const store = await Store.findOne({ where: { user_id: userId } });
      if (!store) {
        return res.status(404).json({ error: "Loja não encontrada para o usuário." });
      }

      // Garantir defaults para métricas (evita null no front)
      const payload = {
        ...store.toJSON(),
        is_online: store.is_online ?? true,
        since_year: store.since_year ?? 2024,
        rating: store.rating ?? 4.8,
        avg_prep_time: store.avg_prep_time ?? 20,
        orders_today: store.orders_today ?? 0,
        orders_week: store.orders_week ?? 0,
        logo_url: store.logo_url || null,
        banner_url: store.banner_url || null,
        description: store.description || null,
        profile_image_url: buildFileUrl(store.profile_image),
        cover_image_url: buildFileUrl(store.cover_image),
      };

      return res.json(payload);
    } catch (err) {
      console.error("Erro em StoreController.me:", err);
      return res.status(500).json({ error: "Erro ao buscar dados da loja." });
    }
  },

  // ============================================================
  // PATCH /store/status => abre/fecha loja
  // ============================================================
  async updateStatus(req, res) {
    try {
      const { is_online } = req.body;

      if (typeof is_online !== "boolean") {
        return res.status(400).json({ error: "is_online deve ser boolean (true/false)." });
      }

      const store = await Store.findOne({ where: { user_id: req.userId } });
      if (!store) {
        return res.status(404).json({ error: "Loja não encontrada para o usuário." });
      }

      const previousStatus = store.is_online;
      store.is_online = is_online;
      await store.save();

      // Log detalhado no servidor
      const timestamp = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
      const action = is_online ? "ABRINDO LOJA" : "FECHANDO LOJA";
      console.log(`\n[${timestamp}] ==========================================`);
      console.log(`[${action}] Loja ID: ${store.id} | Nome: ${store.nome_fantasia}`);
      console.log(`Status anterior: ${previousStatus ? "ABERTA" : "FECHADA"} → Status novo: ${is_online ? "ABERTA" : "FECHADA"}`);
      console.log(`Usuário ID: ${req.userId}`);
      console.log(`==========================================\n`);

      // Emite evento via Socket.IO para atualização em tempo real
      if (global.io) {
        global.io.emit("store:status:updated", {
          store_id: store.id,
          user_id: req.userId,
          is_online: store.is_online,
          timestamp: new Date().toISOString(),
        });
        console.log(`[Socket.IO] Evento emitido: store:status:updated para loja ${store.id}`);
      }

      return res.json({ ok: true, is_online: store.is_online });
    } catch (err) {
      console.error("Erro em StoreController.updateStatus:", err);
      return res.status(500).json({ error: "Erro ao atualizar status da loja." });
    }
  },

  // ============================================================
  // PUT /store/profile => atualiza perfil da loja
  // ============================================================
  async updateProfile(req, res) {
    try {
      console.log("\n=== UPDATE PROFILE REQUEST ===");
      console.log("userId:", req.userId);
      console.log("body:", req.body);
      console.log("files:", req.files);
      console.log("storeSlug:", req.storeSlug);
      console.log("store from context:", req.store ? { id: req.store.id, nome: req.store.nome_fantasia } : "null");

      const userId = req.userId;
      if (!userId) {
        console.error("Erro: userId não encontrado");
        return res.status(401).json({ error: "Usuário não autenticado." });
      }

      // storeContext já carrega a loja; fallback para garantir
      const store =
        req.store ||
        (await Store.findOne({
          where: { user_id: userId },
        }));

      if (!store) {
        console.error("Erro: loja não encontrada para userId:", userId);
        return res.status(404).json({ error: "Loja não encontrada para o usuário." });
      }

      console.log("Loja encontrada:", { id: store.id, nome: store.nome_fantasia, categoria: store.categoria });

      // Campos de texto
      if (req.body.nome_fantasia) {
        console.log("Atualizando nome_fantasia:", req.body.nome_fantasia);
        store.nome_fantasia = req.body.nome_fantasia;
      }
      if (req.body.description) {
        console.log("Atualizando description:", req.body.description);
        store.description = req.body.description;
      }
      // Endereço
      if (req.body.rua) store.rua = req.body.rua;
      if (req.body.numero) store.numero = req.body.numero;
      if (req.body.bairro) store.bairro = req.body.bairro;
      if (req.body.cidade) store.cidade = req.body.cidade;
      if (req.body.estado) store.estado = req.body.estado;
      if (req.body.cep) store.cep = req.body.cep;
      // categoria nunca é alterada aqui

      // Uploads
      const profileFile = req.files?.profile_image?.[0];
      const coverFile = req.files?.cover_image?.[0];
      const slug = req.storeSlug || `store-${store.id}`;

      console.log("Profile file:", profileFile ? profileFile.filename : "nenhum");
      console.log("Cover file:", coverFile ? coverFile.filename : "nenhum");
      console.log("Slug:", slug);

      if (profileFile) {
        const path = `/uploads/stores/${slug}/${profileFile.filename}`;
        console.log("Salvando profile_image:", path);
        store.profile_image = path;
      }

      if (coverFile) {
        const path = `/uploads/stores/${slug}/${coverFile.filename}`;
        console.log("Salvando cover_image:", path);
        store.cover_image = path;
      }

      console.log("Salvando loja no banco...");
      await store.save();
      console.log("Loja salva com sucesso!");

      const response = {
        success: true,
        id: store.id,
        nome_fantasia: store.nome_fantasia,
        categoria: store.categoria,
        description: store.description,
        profile_image_url: buildFileUrl(store.profile_image),
        cover_image_url: buildFileUrl(store.cover_image),
      };

      console.log("Resposta:", response);
      console.log("=== FIM UPDATE PROFILE ===\n");

      return res.json(response);
    } catch (err) {
      console.error("=== ERRO em StoreController.updateProfile ===");
      console.error("Erro completo:", err);
      console.error("Stack:", err.stack);
      return res.status(500).json({ error: "Erro ao atualizar perfil da loja." });
    }
  },
};
