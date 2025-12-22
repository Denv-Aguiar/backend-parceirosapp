const { Op } = require("sequelize");
const { sequelize, Order, OrderItem, OrderStatusEvent, Store, Product, AppSettings } = require("../models");
const { ClientUser, ClientAddress } = require("../models");
const { buildFileUrl } = require("../utils/fileUrl");

const allowedStatus = ["novo", "preparando", "a-caminho", "entregue", "cancelado"];
const allowedDelivery = ["entrega", "retirada"];

const formatTime = (date) => {
  if (!date) return "--";
  const d = new Date(date);
  const h = d.getHours().toString().padStart(2, "0");
  const m = d.getMinutes().toString().padStart(2, "0");
  return `${h}:${m}`;
};

const bucketFromDate = (placedAt) => {
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startPlaced = new Date(placedAt.getFullYear(), placedAt.getMonth(), placedAt.getDate());
  const diffDays = Math.floor((startToday - startPlaced) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "hoje";
  if (diffDays === 1) return "ontem";
  if (diffDays <= 7) return "7d";
  return "todos";
};

const getStoreByUser = async (userId) => {
  if (!userId) return null;
  return Store.findOne({ where: { user_id: userId } });
};

const buildPeriodFilter = (period) => {
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === "hoje") return { [Op.gte]: startToday };
  if (period === "ontem") {
    const startYesterday = new Date(startToday);
    startYesterday.setDate(startYesterday.getDate() - 1);
    return { [Op.gte]: startYesterday, [Op.lt]: startToday };
  }
  if (period === "7d") {
    const start = new Date(startToday);
    start.setDate(start.getDate() - 7);
    return { [Op.gte]: start };
  }
  return null;
};

const mapOrderBase = (orderInstance) => {
  const placedAt = new Date(orderInstance.placed_at);
  return {
    id: orderInstance.id,
    code: orderInstance.code || String(orderInstance.id),
    customer: orderInstance.customer_name,
    total: Number(orderInstance.total_amount || 0),
    status: orderInstance.status,
    bucket: bucketFromDate(placedAt),
    placedAt: placedAt,
    slaMinutes: orderInstance.sla_minutes,
    eta: orderInstance.eta_at,
    deliveryMethod: orderInstance.delivery_method,
    payment: orderInstance.payment_method,
    address: orderInstance.address_line,
  };
};

module.exports = {
  // Criacao de pedido pelo cliente (public)
  async createPublic(req, res) {
    const t = await sequelize.transaction();
    try {
      const {
        store_id,
        customer_name,
        customer_phone,
        delivery_method,
        payment_method,
        address_line,
        items = [],
        total_amount,
        delivery_fee = 0,
        service_fee = 0,
        sla_minutes,
        eta_at,
        placed_at,
      } = req.body;

      if (!store_id || !customer_name || !delivery_method || !payment_method) {
        await t.rollback();
        return res.status(400).json({
          error: "Campos obrigatorios: store_id, customer_name, delivery_method, payment_method.",
        });
      }

      if (!allowedDelivery.includes(delivery_method)) {
        await t.rollback();
        return res.status(400).json({ error: "delivery_method invalido." });
      }

      const store = await Store.findByPk(store_id);
      if (!store) {
        await t.rollback();
        return res.status(404).json({ error: "Loja nao encontrada." });
      }

      if (!Array.isArray(items) || items.length === 0) {
        await t.rollback();
        return res.status(400).json({ error: "Itens do pedido sao obrigatorios." });
      }

      const normalizedItems = items.map((it) => ({
        name: it.name,
        qty: Number(it.qty || 0),
        unit_price: Number(it.unit_price || it.price || 0),
        note: it.note || null,
      }));

      if (normalizedItems.some((it) => !it.name || !it.qty || it.qty <= 0)) {
        await t.rollback();
        return res.status(400).json({ error: "Itens invalidos: informe nome e quantidade > 0." });
      }

      const itemsTotal = normalizedItems.reduce((sum, it) => sum + it.qty * Number(it.unit_price || 0), 0);
      const deliveryFeeNum = Number(delivery_fee || 0);
      const serviceFeeNum = Number(service_fee || 0);
      const total = Number(total_amount || itemsTotal + deliveryFeeNum + serviceFeeNum || 0);

      const clientUser = req.userId ? await ClientUser.findByPk(req.userId) : null;

      const order = await Order.create(
        {
          store_id,
          client_id: clientUser ? clientUser.id : null,
          code: String(Date.now()),
          customer_name,
          customer_phone: customer_phone || clientUser?.phone || null,
          delivery_method,
          payment_method,
          address_line: address_line || null,
          total_amount: total,
          status: "novo",
          sla_minutes: sla_minutes || 30,
          eta_at: eta_at || null,
          placed_at: placed_at || new Date(),
        },
        { transaction: t }
      );

      await OrderItem.bulkCreate(
        normalizedItems.map((it) => ({
          order_id: order.id,
          name: it.name,
          qty: it.qty,
          unit_price: it.unit_price,
          note: it.note,
        })),
        { transaction: t }
      );

      await OrderStatusEvent.create(
        {
          order_id: order.id,
          status: "novo",
          occurred_at: new Date(),
        },
        { transaction: t }
      );

      await t.commit();

      return res.status(201).json({ ok: true, order_id: order.id, code: order.code });
    } catch (err) {
      await t.rollback();
      console.error("Erro em OrderController.createPublic:", err);
      return res.status(500).json({ error: "Erro ao criar pedido." });
    }
  },

  async create(req, res) {
    const t = await sequelize.transaction();
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) {
        await t.rollback();
        return res.status(404).json({ error: "Loja não encontrada para o usuário." });
      }

      const {
        code,
        customer_name,
        customer_phone,
        delivery_method,
        payment_method,
        address_line,
        sla_minutes,
        eta_at,
        placed_at,
        items = [],
      } = req.body;

      if (!customer_name || !delivery_method || !payment_method) {
        await t.rollback();
        return res
          .status(400)
          .json({ error: "Campos obrigatórios: customer_name, delivery_method, payment_method." });
      }

      if (!allowedDelivery.includes(delivery_method)) {
        await t.rollback();
        return res.status(400).json({ error: "delivery_method inválido." });
      }

      if (!Array.isArray(items) || items.length === 0) {
        await t.rollback();
        return res.status(400).json({ error: "Itens do pedido são obrigatórios." });
      }

      const normalizedItems = items.map((it) => ({
        name: it.name,
        qty: Number(it.qty || 0),
        unit_price: Number(it.unit_price || it.price || 0),
        note: it.note || null,
      }));

      if (normalizedItems.some((it) => !it.name || !it.qty || it.qty <= 0)) {
        await t.rollback();
        return res.status(400).json({ error: "Itens inválidos: informe nome e quantidade > 0." });
      }

      const itemsTotal = normalizedItems.reduce((sum, it) => sum + it.qty * Number(it.unit_price || 0), 0);
      const total_amount = Number(req.body.total_amount || req.body.total || itemsTotal || 0);

      const order = await Order.create(
        {
          store_id: store.id,
          code: code || String(Date.now()),
          customer_name,
          customer_phone: customer_phone || null,
          delivery_method,
          payment_method,
          address_line: address_line || null,
          total_amount,
          status: "novo",
          sla_minutes: sla_minutes || 15,
          eta_at: eta_at || null,
          placed_at: placed_at || new Date(),
        },
        { transaction: t }
      );

      await OrderItem.bulkCreate(
        normalizedItems.map((it) => ({
          order_id: order.id,
          name: it.name,
          qty: it.qty,
          unit_price: it.unit_price,
          note: it.note,
        })),
        { transaction: t }
      );

      await OrderStatusEvent.create(
        {
          order_id: order.id,
          status: "novo",
          occurred_at: new Date(),
        },
        { transaction: t }
      );

      await t.commit();

      const created = await Order.findOne({
        where: { id: order.id },
        include: [
          { model: OrderItem, as: "items" },
          { model: OrderStatusEvent, as: "events" },
        ],
      });

      const base = mapOrderBase(created);
      const timeline = (created.events || []).map((e) => ({
        label: e.status,
        time: formatTime(e.occurred_at),
        done: true,
      }));

      const response = {
        ...base,
        placedAt: base.placedAt.toISOString(),
        eta: base.eta ? new Date(base.eta).toISOString() : null,
        items: (created.items || []).map((item) => ({
          name: item.name,
          qty: item.qty,
          note: item.note,
          price: Number(item.unit_price || 0),
        })),
        timeline,
      };

      return res.status(201).json(response);
    } catch (err) {
      await t.rollback();
      console.error("Erro ao criar pedido:", err);
      return res.status(500).json({ error: "Erro interno ao criar pedido" });
    }
  },

  async list(req, res) {
    try {
      const { status = "todos", period = "hoje" } = req.query;

      const store = await getStoreByUser(req.userId);
      if (!store) {
        return res.status(404).json({ error: "Loja n\u00e3o encontrada para o usu\u00e1rio." });
      }

      const where = { store_id: store.id };
      if (status !== "todos") where.status = status;

      const periodFilter = buildPeriodFilter(period);
      if (periodFilter) where.placed_at = periodFilter;

      const orders = await Order.findAll({
        where,
        order: [["placed_at", "DESC"]],
      });

      const payload = orders.map((o) => {
        const base = mapOrderBase(o);
        return {
          ...base,
          placedAt: base.placedAt.toISOString(),
          eta: base.eta ? new Date(base.eta).toISOString() : null,
        };
      });

      return res.json(payload);
    } catch (err) {
      console.error("Erro ao listar pedidos:", err);
      return res.status(500).json({ error: "Erro interno ao listar pedidos" });
    }
  },

  async detail(req, res) {
    try {
      const store = await getStoreByUser(req.userId);
      if (!store) {
        return res.status(404).json({ error: "Loja n\u00e3o encontrada para o usu\u00e1rio." });
      }

      const order = await Order.findOne({
        where: { id: req.params.id, store_id: store.id },
        include: [
          { model: OrderItem, as: "items" },
          { model: OrderStatusEvent, as: "events" },
          { 
            model: ClientUser, 
            as: "client", 
            required: false, // Importante: permite que o pedido seja retornado mesmo sem cliente
            attributes: ["id", "name", "email", "phone", "profile_image"],
            include: [
              {
                model: ClientAddress,
                as: "addresses",
                required: false,
                attributes: ["id", "label", "street", "number", "complement", "neighborhood", "city", "state", "zipcode", "reference", "is_default"],
              }
            ]
          },
        ],
        order: [
          ["placed_at", "DESC"],
          [{ model: OrderStatusEvent, as: "events" }, "occurred_at", "ASC"],
        ],
      });

      if (!order) {
        return res.status(404).json({ error: "Pedido n\u00e3o encontrado" });
      }

      const base = mapOrderBase(order);
      const timeline = (order.events || []).map((e) => ({
        label: e.status,
        time: formatTime(e.occurred_at),
        done: true,
      }));

      const items = (order.items || []).map((item) => ({
        name: item.name,
        qty: item.qty,
        note: item.note,
        price: Number(item.unit_price || 0),
      }));

      // Dados do cliente se disponível
      let clientData = null;
      if (order.client) {
        const profileImageUrl = order.client.profile_image ? buildFileUrl(order.client.profile_image) : null;
        
        // Busca o endereço do cliente (pode vir do include ou precisa buscar)
        let clientAddress = null;
        if (order.client.addresses && order.client.addresses.length > 0) {
          // Se o include trouxe endereços, busca o padrão ou o primeiro
          const defaultAddr = order.client.addresses.find((a) => a.is_default) || order.client.addresses[0];
          clientAddress = {
            label: defaultAddr.label,
            street: defaultAddr.street,
            number: defaultAddr.number,
            complement: defaultAddr.complement,
            neighborhood: defaultAddr.neighborhood,
            city: defaultAddr.city,
            state: defaultAddr.state,
            zipcode: defaultAddr.zipcode,
            reference: defaultAddr.reference,
          };
        } else if (order.client_id) {
          // Se não trouxe pelo include, busca manualmente o endereço padrão
          const defaultAddress = await ClientAddress.findOne({
            where: { client_id: order.client_id, is_default: true },
            attributes: ["id", "label", "street", "number", "complement", "neighborhood", "city", "state", "zipcode", "reference"],
          });
          if (defaultAddress) {
            clientAddress = {
              label: defaultAddress.label,
              street: defaultAddress.street,
              number: defaultAddress.number,
              complement: defaultAddress.complement,
              neighborhood: defaultAddress.neighborhood,
              city: defaultAddress.city,
              state: defaultAddress.state,
              zipcode: defaultAddress.zipcode,
              reference: defaultAddress.reference,
            };
          }
        }
        
        clientData = {
          id: order.client.id,
          name: order.client.name,
          email: order.client.email,
          phone: order.client.phone,
          profile_image_url: profileImageUrl,
          address: clientAddress,
        };
        console.log("✅ Cliente encontrado e processado:", {
          clientId: clientData.id,
          clientName: clientData.name,
          hasProfileImage: !!order.client.profile_image,
          profileImagePath: order.client.profile_image,
          profileImageUrl: profileImageUrl,
          hasAddress: !!clientAddress,
        });
      } else if (order.client_id) {
        // Se tem client_id mas o include não trouxe o cliente, busca manualmente
        console.log("⚠️ Pedido tem client_id mas include não trouxe cliente. Buscando manualmente...");
        const client = await ClientUser.findByPk(order.client_id);
        if (client) {
          const profileImageUrl = client.profile_image ? buildFileUrl(client.profile_image) : null;
          
          // Busca o endereço padrão do cliente
          const defaultAddress = await ClientAddress.findOne({
            where: { client_id: client.id, is_default: true },
            attributes: ["id", "label", "street", "number", "complement", "neighborhood", "city", "state", "zipcode", "reference"],
          });
          
          let clientAddress = null;
          if (defaultAddress) {
            clientAddress = {
              label: defaultAddress.label,
              street: defaultAddress.street,
              number: defaultAddress.number,
              complement: defaultAddress.complement,
              neighborhood: defaultAddress.neighborhood,
              city: defaultAddress.city,
              state: defaultAddress.state,
              zipcode: defaultAddress.zipcode,
              reference: defaultAddress.reference,
            };
          }
          
          clientData = {
            id: client.id,
            name: client.name,
            email: client.email,
            phone: client.phone,
            profile_image_url: profileImageUrl,
            address: clientAddress,
          };
          console.log("✅ Cliente encontrado manualmente:", {
            clientId: clientData.id,
            clientName: clientData.name,
            hasProfileImage: !!client.profile_image,
            profileImagePath: client.profile_image,
            profileImageUrl: profileImageUrl,
            hasAddress: !!clientAddress,
          });
        } else {
          console.log("❌ Cliente não encontrado no banco com ID:", order.client_id);
        }
      } else {
        console.log("⚠️ Pedido não tem client_id associado");
      }

      // Log para debug
      console.log("🔍 OrderController.detail - Dados do pedido e cliente:", {
        orderId: order.id,
        orderClientId: order.client_id,
        hasClient: !!order.client,
        clientRaw: order.client ? {
          id: order.client.id,
          name: order.client.name,
          email: order.client.email,
          phone: order.client.phone,
          profile_image: order.client.profile_image,
        } : null,
        clientData: clientData,
        buildFileUrlResult: order.client?.profile_image ? buildFileUrl(order.client.profile_image) : null,
      });

      return res.json({
        ...base,
        placedAt: base.placedAt.toISOString(),
        eta: base.eta ? new Date(base.eta).toISOString() : null,
        timeline,
        items,
        client: clientData,
      });
    } catch (err) {
      console.error("Erro ao buscar pedido:", err);
      return res.status(500).json({ error: "Erro interno ao buscar pedido" });
    }
  },

  async updateStatus(req, res) {
    try {
      const { status } = req.body;
      if (!status || !allowedStatus.includes(status)) {
        return res.status(400).json({ error: "Status inv\u00e1lido" });
      }

      const store = await getStoreByUser(req.userId);
      if (!store) {
        return res.status(404).json({ error: "Loja n\u00e3o encontrada para o usu\u00e1rio." });
      }

      const order = await Order.findOne({ where: { id: req.params.id, store_id: store.id } });
      if (!order) {
        return res.status(404).json({ error: "Pedido n\u00e3o encontrado" });
      }

      order.status = status;
      await order.save();

      await OrderStatusEvent.create({
        order_id: order.id,
        status,
      });

      return res.json({ ok: true, status });
    } catch (err) {
      console.error("Erro ao atualizar status do pedido:", err);
      return res.status(500).json({ error: "Erro interno ao atualizar status do pedido" });
    }
  },

  // Detalhe do pedido para cliente (público, autenticado)
  async detailPublic(req, res) {
    try {
      const { id } = req.params;
      const clientId = req.userId; // ID do cliente autenticado

      const order = await Order.findOne({
        where: { id, client_id: clientId },
        include: [
          { model: OrderItem, as: "items" },
          { model: OrderStatusEvent, as: "events" },
          { model: Store, as: "store", attributes: ["id", "nome_fantasia", "profile_image", "cover_image", "rating"] },
        ],
        order: [[{ model: OrderStatusEvent, as: "events" }, "occurred_at", "ASC"]],
      });

      if (!order) {
        return res.status(404).json({ error: "Pedido não encontrado" });
      }

      const base = mapOrderBase(order);
      const timeline = (order.events || []).map((e) => ({
        label: e.status,
        time: formatTime(e.occurred_at),
        occurred_at: e.occurred_at,
        status: e.status,
      }));

      // Busca imagens dos produtos baseado no nome
      const itemsWithImages = await Promise.all(
        (order.items || []).map(async (item) => {
          // Tenta encontrar o produto pelo nome (pode haver múltiplos, pega o primeiro)
          const product = await Product.findOne({
            where: {
              name: item.name,
              store_id: order.store_id,
            },
            attributes: ["id", "image"],
            limit: 1,
          });

          const imageUrl = product?.image ? buildFileUrl(product.image) : null;

          return {
            name: item.name,
            qty: item.qty,
            note: item.note,
            price: Number(item.unit_price || 0),
            unit_price: Number(item.unit_price || 0),
            product_id: product?.id || null,
            image_url: imageUrl,
          };
        })
      );

      // Dados da loja se disponível
      const storeData = order.store
        ? {
            id: order.store.id,
            nome_fantasia: order.store.nome_fantasia,
            profile_image_url: order.store.profile_image
              ? buildFileUrl(order.store.profile_image)
              : null,
            rating: order.store.rating || 0,
          }
        : null;

      // Calcula delivery_fee e service_fee aproximados (não salvos no modelo)
      const itemsTotal = itemsWithImages.reduce((sum, it) => sum + it.price * it.qty, 0);
      const calculatedTotal = Number(order.total_amount || 0);
      const difference = Math.max(0, calculatedTotal - itemsTotal);
      
      // Busca taxa de serviço das configurações do app ou usa padrão de 8%
      let serviceFeeRate = 0.08; // 8% padrão
      try {
        const appSettings = await AppSettings.findOne();
        if (appSettings && appSettings.service_fee !== undefined) {
          serviceFeeRate = Number(appSettings.service_fee) / 100; // Converte de porcentagem para decimal
        }
      } catch (err) {
        console.log("Erro ao buscar configurações do app:", err);
      }
      
      // Calcula service_fee baseado na taxa configurada
      const estimatedServiceFee = Math.round((itemsTotal * serviceFeeRate) * 100) / 100;
      const estimatedDeliveryFee = Math.max(0, difference - estimatedServiceFee);

      return res.json({
        ...base,
        id: order.id,
        store_id: order.store_id,
        placedAt: base.placedAt.toISOString(),
        eta: base.eta ? new Date(base.eta).toISOString() : null,
        timeline,
        items: itemsWithImages,
        store: storeData,
        delivery_fee: estimatedDeliveryFee,
        service_fee: estimatedServiceFee,
      });
    } catch (err) {
      console.error("Erro ao buscar pedido público:", err);
      return res.status(500).json({ error: "Erro interno ao buscar pedido" });
    }
  },

  // Lista pedidos do cliente autenticado (público)
  async listPublic(req, res) {
    try {
      const clientId = req.userId; // ID do cliente autenticado
      if (!clientId) {
        return res.status(401).json({ error: "Usuário não autenticado" });
      }

      const orders = await Order.findAll({
        where: { client_id: clientId },
        include: [
          { model: Store, as: "store", attributes: ["id", "nome_fantasia", "profile_image"] },
        ],
        order: [["placed_at", "DESC"]],
        limit: 50,
      });

      const payload = orders.map((order) => {
        const base = mapOrderBase(order);
        const storeData = order.store
          ? {
              id: order.store.id,
              nome_fantasia: order.store.nome_fantasia,
              profile_image_url: order.store.profile_image
                ? buildFileUrl(order.store.profile_image)
                : null,
            }
          : null;

        return {
          ...base,
          id: order.id,
          store_id: order.store_id,
          placedAt: base.placedAt.toISOString(),
          eta: base.eta ? new Date(base.eta).toISOString() : null,
          store: storeData,
        };
      });

      return res.json(payload);
    } catch (err) {
      console.error("Erro ao listar pedidos do cliente:", err);
      return res.status(500).json({ error: "Erro interno ao listar pedidos" });
    }
  },
};
