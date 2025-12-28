const { Store } = require("../models");
const { slugify } = require("../utils/slugify");

// Carrega a loja do usuário autenticado e injeta um slug seguro para uso no multer
module.exports = async function storeContext(req, res, next) {
  try {
    console.log("[storeContext] userId:", req.userId);
    const store = await Store.findOne({ where: { user_id: req.userId } });
    if (!store) {
      console.error("[storeContext] Loja não encontrada para userId:", req.userId);
      return res.status(404).json({ error: "Loja não encontrada para o usuário." });
    }

    const baseSlug = slugify(store.nome_fantasia || `store-${store.id}`);
    req.store = store;
    req.storeSlug = `${baseSlug}-${store.id}`;

    console.log("[storeContext] Loja carregada:", { id: store.id, nome: store.nome_fantasia, slug: req.storeSlug });
    return next();
  } catch (err) {
    console.error("[storeContext] Erro:", err);
    return res.status(500).json({ error: "Erro ao carregar dados da loja." });
  }
};
