const { Store, StoreSettings } = require("../models");

async function getStoreByUser(userId) {
  if (!userId) return null;
  return Store.findOne({ where: { user_id: userId } });
}

function parseDecimal(val, fallback = null) {
  if (val === undefined || val === null || val === "") return fallback;
  if (typeof val === "number") return val;
  if (typeof val === "string") {
    const parsed = Number(val.replace(",", "."));
    return Number.isNaN(parsed) ? fallback : parsed;
  }
  return fallback;
}

async function ensureSettings(storeId) {
  let settings = await StoreSettings.findOne({ where: { store_id: storeId } });
  if (!settings) {
    // Horários padrão (todos desabilitados)
    const defaultHours = {
      monday: { enabled: false, open: "08:00", close: "18:00" },
      tuesday: { enabled: false, open: "08:00", close: "18:00" },
      wednesday: { enabled: false, open: "08:00", close: "18:00" },
      thursday: { enabled: false, open: "08:00", close: "18:00" },
      friday: { enabled: false, open: "08:00", close: "18:00" },
      saturday: { enabled: false, open: "08:00", close: "18:00" },
      sunday: { enabled: false, open: "08:00", close: "18:00" },
    };

    settings = await StoreSettings.create({
      store_id: storeId,
      delivery_enabled: true,
      pickup_enabled: true,
      delivery_fee: 0,
      min_delivery_value: 0,
      delivery_radius_enabled: false,
      delivery_radius_km: null,
      delivery_time_label: "30-45 min",
      service_fee: 0,
      opening_hours: defaultHours,
      auto_open_close_enabled: false,
      closed_message: "Estamos fechados no momento, volte em breve!",
    });
  }
  return settings;
}

module.exports = {
  async get(req, res) {
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) return res.status(404).json({ error: "Loja nao encontrada." });

      const settings = await ensureSettings(store.id);
      return res.json(settings);
    } catch (err) {
      console.error("Erro em StoreSettingsController.get:", err);
      return res.status(500).json({ error: "Erro ao buscar configuracoes de entrega." });
    }
  },

  async update(req, res) {
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) return res.status(404).json({ error: "Loja nao encontrada." });

      const settings = await ensureSettings(store.id);

    const fields = [
      "delivery_enabled",
      "pickup_enabled",
      // numéricos serão tratados abaixo
      "delivery_time_label",
    ];

    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        settings[field] = req.body[field];
      }
    });

    // Campos numéricos com normalização de vírgula
    const numericFields = ["delivery_fee", "min_delivery_value", "delivery_radius_km", "service_fee"];
    numericFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        const value = parseDecimal(req.body[field], settings[field] ?? 0);
        settings[field] = value;
      }
    });

    if (req.body.delivery_radius_enabled !== undefined) {
      settings.delivery_radius_enabled = !!req.body.delivery_radius_enabled;
      if (!settings.delivery_radius_enabled) {
        settings.delivery_radius_km = null;
      }
    }

    // Horários de funcionamento
    if (req.body.opening_hours !== undefined) {
      settings.opening_hours = req.body.opening_hours;
    }

    // Abertura/fechamento automático
    if (req.body.auto_open_close_enabled !== undefined) {
      settings.auto_open_close_enabled = !!req.body.auto_open_close_enabled;
    }

    // Mensagem de loja fechada
    if (req.body.closed_message !== undefined) {
      settings.closed_message = req.body.closed_message;
    }

    await settings.save();
    return res.json(settings);
  } catch (err) {
    console.error("Erro em StoreSettingsController.update:", err);
      return res.status(500).json({ error: "Erro ao salvar configuracoes de entrega." });
    }
  },
};
