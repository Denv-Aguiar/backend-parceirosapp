const { AppSettings } = require("../models");

async function getSingleton() {
  let settings = await AppSettings.findOne();
  if (!settings) {
    settings = await AppSettings.create({ service_fee: 0 });
  }
  return settings;
}

module.exports = {
  async get(_req, res) {
    try {
      const settings = await getSingleton();
      return res.json(settings);
    } catch (err) {
      console.error("Erro em AppSettingsController.get:", err);
      return res.status(500).json({ error: "Erro ao carregar configuracoes do app." });
    }
  },

  async update(req, res) {
    try {
      const settings = await getSingleton();
      if (req.body.service_fee !== undefined) {
        const fee = Number(String(req.body.service_fee).replace(",", "."));
        settings.service_fee = Number.isNaN(fee) ? settings.service_fee : fee;
      }
      await settings.save();
      return res.json(settings);
    } catch (err) {
      console.error("Erro em AppSettingsController.update:", err);
      return res.status(500).json({ error: "Erro ao salvar configuracoes do app." });
    }
  },
};
