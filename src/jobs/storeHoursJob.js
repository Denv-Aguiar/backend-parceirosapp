const { Store, StoreSettings } = require("../models/index");

// Cache de alertas enviados (para evitar spam)
const alertCache = new Map();

/**
 * Job que verifica e atualiza automaticamente o status das lojas
 * baseado nos horários de funcionamento configurados
 * 
 * Executa a cada 3 segundos para atualização quase instantânea
 */
async function checkAndUpdateStoreHours() {
  try {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = domingo, 1 = segunda, etc.
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    // Mapeia dia da semana para chave do opening_hours
    const dayMap = {
      0: "sunday",
      1: "monday",
      2: "tuesday",
      3: "wednesday",
      4: "thursday",
      5: "friday",
      6: "saturday",
    };

    const dayKey = dayMap[dayOfWeek];
    const dayNames = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

    // Busca todas as lojas com agendamento automático habilitado
    // Primeiro busca as settings, depois as lojas
    const settingsWithAuto = await StoreSettings.findAll({
      where: { auto_open_close_enabled: true },
    });

    if (settingsWithAuto.length === 0) {
      return; // Nenhuma loja com agendamento automático
    }

    const storeIds = settingsWithAuto.map((s) => s.store_id);
    const stores = await Store.findAll({
      where: { id: storeIds },
    });

    // Mapeia settings por store_id
    const settingsMap = {};
    settingsWithAuto.forEach((s) => {
      settingsMap[s.store_id] = s;
    });

    for (const store of stores) {
      const settings = settingsMap[store.id];
      if (!settings || !settings.opening_hours) continue;

      const openingHours = settings.opening_hours;
      const dayConfig = openingHours[dayKey];

      // Se o dia não está habilitado, loja deve estar fechada
      if (!dayConfig || !dayConfig.enabled) {
        if (store.is_online) {
          store.is_online = false;
          await store.save();
          const timestamp = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
          console.log(`\n[${timestamp}] ==========================================`);
          console.log(`[FECHANDO LOJA] Loja ID: ${store.id} | Nome: ${store.nome_fantasia}`);
          console.log(`Motivo: ${dayNames[dayOfWeek]} não está habilitado nos horários`);
          console.log(`==========================================\n`);
        }
        continue;
      }

      // Converte horários para minutos
      const timeToMinutes = (time) => {
        const [hours, minutes] = time.split(":").map(Number);
        return hours * 60 + minutes;
      };

      const openMinutes = timeToMinutes(dayConfig.open);
      const closeMinutes = timeToMinutes(dayConfig.close);

      // Verifica se está dentro do horário
      const shouldBeOpen = currentMinutes >= openMinutes && currentMinutes < closeMinutes;

      // Calcula tempo até abrir/fechar
      let minutesUntilAction = 0;
      let actionType = "";

      if (currentMinutes < openMinutes) {
        minutesUntilAction = openMinutes - currentMinutes;
        actionType = "abrir";
      } else if (currentMinutes >= closeMinutes) {
        minutesUntilAction = 0;
        actionType = "fechar";
      } else {
        minutesUntilAction = closeMinutes - currentMinutes;
        actionType = "fechar";
      }

      // Log quando falta 2 minutos para abrir (verifica com margem de 3 segundos)
      // Verifica se está entre 2:00 e 1:57 minutos (para pegar no intervalo de 3 segundos)
      const alertKey = `alert_${store.id}_${dayConfig.open}`;
      const lastAlertTime = alertCache.get(alertKey) || 0;
      const nowTimestamp = Date.now();
      
      if (actionType === "abrir" && minutesUntilAction >= 1.95 && minutesUntilAction <= 2.05 && !store.is_online) {
        // Só envia alerta se não foi enviado nos últimos 60 segundos
        if (nowTimestamp - lastAlertTime > 60000) {
          const timestamp = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
          const minutesLeft = Math.floor(minutesUntilAction);
          console.log(`\n[${timestamp}] ==========================================`);
          console.log(`[ALERTA] Loja ID: ${store.id} | Nome: ${store.nome_fantasia}`);
          console.log(`Faltam ${minutesLeft} minuto(s) para a loja abrir (${dayConfig.open})`);
          console.log(`==========================================\n`);

          // Emite evento de alerta via Socket.IO
          if (global.io) {
            global.io.emit("store:opening:soon", {
              store_id: store.id,
              minutes_left: minutesLeft,
              opening_time: dayConfig.open,
              timestamp: new Date().toISOString(),
            });
            console.log(`[Socket.IO] Evento emitido: store:opening:soon para loja ${store.id}`);
          }
          
          // Marca que alerta foi enviado
          alertCache.set(alertKey, nowTimestamp);
        }
      }

      // Atualiza status se necessário
      if (shouldBeOpen !== store.is_online) {
        const previousStatus = store.is_online;
        store.is_online = shouldBeOpen;
        await store.save();

        const timestamp = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
        const action = shouldBeOpen ? "ABRINDO LOJA" : "FECHANDO LOJA";
        console.log(`\n[${timestamp}] ==========================================`);
        console.log(`[${action}] Loja ID: ${store.id} | Nome: ${store.nome_fantasia}`);
        console.log(`Status anterior: ${previousStatus ? "ABERTA" : "FECHADA"} → Status novo: ${shouldBeOpen ? "ABERTA" : "FECHADA"}`);
        console.log(`Horário: ${dayConfig.open} - ${dayConfig.close} | Horário atual: ${now.toLocaleTimeString("pt-BR")}`);
        console.log(`==========================================\n`);

        // Emite evento via Socket.IO para atualização em tempo real
        if (global.io) {
          global.io.emit("store:status:updated", {
            store_id: store.id,
            is_online: store.is_online,
            timestamp: new Date().toISOString(),
            reason: "auto_schedule",
          });
          console.log(`[Socket.IO] Evento emitido: store:status:updated para loja ${store.id} (automático)`);
        }
      }
    }
  } catch (error) {
    console.error("Erro no job de verificação de horários:", error);
  }
}

module.exports = { checkAndUpdateStoreHours };

