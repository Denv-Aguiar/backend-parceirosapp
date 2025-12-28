const { Service, ServiceCategory, Store, Appointment, AvailabilitySchedule, BlockedDate } = require('../models');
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
  // LISTAR SERVICOS PUBLICOS (para clientes)
  // ===================================================
  async listPublicServices(req, res) {
    try {
      const { store_id } = req.query;

      if (!store_id) {
        return res.status(400).json({ error: 'store_id e obrigatorio' });
      }

      const services = await Service.findAll({
        where: {
          store_id,
          is_active: true,
        },
        include: [
          {
            model: ServiceCategory,
            as: 'category',
            attributes: ['id', 'name', 'icon'],
          },
        ],
        order: [['name', 'ASC']],
      });

      // Formatar imagens
      const formatted = services.map((s) => ({
        ...s.toJSON(),
        image: buildImageUrl(s.image),
      }));

      return res.json({ services: formatted });
    } catch (err) {
      console.error('Erro ao listar servicos publicos:', err);
      return res.status(500).json({ error: 'Erro ao listar servicos' });
    }
  },

  // ===================================================
  // BUSCAR DETALHES DO SERVICO
  // ===================================================
  async getServiceDetails(req, res) {
    try {
      const { id } = req.params;

      const service = await Service.findOne({
        where: { id, is_active: true },
        include: [
          {
            model: ServiceCategory,
            as: 'category',
            attributes: ['id', 'name', 'icon'],
          },
          {
            model: Store,
            as: 'store',
            attributes: ['id', 'nome_fantasia', 'categoria'],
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
  // CRIAR AGENDAMENTO (cliente autenticado)
  // ===================================================
  async createAppointment(req, res) {
    try {
      const clientId = req.clientId; // Vem do middleware de autenticacao do cliente
      const { store_id, service_id, appointment_date, appointment_time, notes } = req.body;

      // Validacoes
      if (!store_id || !service_id || !appointment_date || !appointment_time) {
        return res.status(400).json({ error: 'Dados incompletos' });
      }

      // Buscar servico
      const service = await Service.findOne({
        where: { id: service_id, store_id, is_active: true },
      });

      if (!service) {
        return res.status(404).json({ error: 'Servico nao encontrado' });
      }

      // Buscar dados do cliente
      const ClientUser = require('../models').ClientUser;
      const client = await ClientUser.findByPk(clientId, {
        include: [{ model: require('../models').ClientAddress, as: 'addresses', where: { is_default: true }, required: false }],
      });

      if (!client) {
        return res.status(404).json({ error: 'Cliente nao encontrado' });
      }

      // Verificar se ja existe agendamento no mesmo horario
      const existingAppointment = await Appointment.findOne({
        where: {
          store_id,
          appointment_date,
          appointment_time,
          status: { [Op.notIn]: ['cancelado', 'concluido'] },
        },
      });

      if (existingAppointment) {
        return res.status(400).json({ error: 'Horario ja reservado' });
      }

      // Verificar se a data esta bloqueada
      const blockedDate = await BlockedDate.findOne({
        where: { store_id, date: appointment_date },
      });

      if (blockedDate) {
        return res.status(400).json({ error: `Data indisponivel: ${blockedDate.reason || 'Bloqueada'}` });
      }

      // Pegar endereco padrao do cliente
      const defaultAddress = client.addresses && client.addresses.length > 0 ? client.addresses[0] : null;
      const clientAddress = defaultAddress
        ? `${defaultAddress.rua}, ${defaultAddress.numero} - ${defaultAddress.bairro}, ${defaultAddress.cidade}/${defaultAddress.estado}`
        : null;

      // Criar agendamento
      const appointment = await Appointment.create({
        store_id,
        client_id: clientId,
        service_id,
        appointment_date,
        appointment_time,
        client_name: client.name,
        client_phone: client.phone || '',
        client_address: clientAddress,
        status: 'pendente',
        notes,
      });

      // Buscar agendamento completo com includes
      const fullAppointment = await Appointment.findByPk(appointment.id, {
        include: [
          {
            model: Service,
            as: 'service',
          },
          {
            model: Store,
            as: 'store',
            attributes: ['id', 'nome_fantasia', 'categoria'],
          },
        ],
      });

      return res.status(201).json({ appointment: fullAppointment });
    } catch (err) {
      console.error('Erro ao criar agendamento:', err);
      return res.status(500).json({ error: 'Erro ao criar agendamento' });
    }
  },

  // ===================================================
  // LISTAR AGENDAMENTOS DO CLIENTE
  // ===================================================
  async listClientAppointments(req, res) {
    try {
      const clientId = req.clientId;

      const appointments = await Appointment.findAll({
        where: { client_id: clientId },
        include: [
          {
            model: Service,
            as: 'service',
          },
          {
            model: Store,
            as: 'store',
            attributes: ['id', 'nome_fantasia', 'categoria', 'profile_image_url'],
          },
        ],
        order: [
          ['appointment_date', 'DESC'],
          ['appointment_time', 'DESC'],
        ],
      });

      return res.json({ appointments });
    } catch (err) {
      console.error('Erro ao listar agendamentos do cliente:', err);
      return res.status(500).json({ error: 'Erro ao listar agendamentos' });
    }
  },

  // ===================================================
  // CANCELAR AGENDAMENTO (cliente)
  // ===================================================
  async cancelAppointment(req, res) {
    try {
      const { id } = req.params;
      const clientId = req.clientId;
      const { cancellation_reason } = req.body;

      const appointment = await Appointment.findOne({
        where: { id, client_id: clientId },
      });

      if (!appointment) {
        return res.status(404).json({ error: 'Agendamento nao encontrado' });
      }

      if (appointment.status === 'cancelado') {
        return res.status(400).json({ error: 'Agendamento ja cancelado' });
      }

      if (appointment.status === 'concluido') {
        return res.status(400).json({ error: 'Nao e possivel cancelar agendamento concluido' });
      }

      await appointment.update({
        status: 'cancelado',
        cancellation_reason,
      });

      return res.json({ appointment });
    } catch (err) {
      console.error('Erro ao cancelar agendamento:', err);
      return res.status(500).json({ error: 'Erro ao cancelar agendamento' });
    }
  },

  // ===================================================
  // OBTER HORARIOS DISPONIVEIS
  // ===================================================
  async getAvailableSlots(req, res) {
    try {
      const { store_id, date, service_id } = req.query;

      console.log('=== GET AVAILABLE SLOTS ===');
      console.log('store_id:', store_id);
      console.log('date:', date);
      console.log('service_id:', service_id);

      if (!store_id || !date || !service_id) {
        return res.status(400).json({ error: 'store_id, date e service_id sao obrigatorios' });
      }

      // Buscar servico para pegar duracao
      const service = await Service.findByPk(service_id);
      if (!service) {
        console.log('Servico nao encontrado');
        return res.status(404).json({ error: 'Servico nao encontrado' });
      }
      console.log('Servico encontrado:', service.name);

      // Verificar se data esta bloqueada
      const blockedDate = await BlockedDate.findOne({
        where: { store_id, date },
      });

      if (blockedDate) {
        console.log('Data bloqueada');
        return res.json({ available_slots: [], reason: blockedDate.reason || 'Data bloqueada' });
      }

      // Pegar dia da semana (0=Domingo, 1=Segunda, etc)
      const dayOfWeek = new Date(date).getDay();
      console.log('Dia da semana:', dayOfWeek);

      // Buscar horarios de funcionamento
      const schedule = await AvailabilitySchedule.findOne({
        where: { store_id, day_of_week: dayOfWeek, is_active: true },
      });

      console.log('Schedule encontrado:', schedule ? `${schedule.start_time} - ${schedule.end_time}` : 'NAO');

      if (!schedule) {
        console.log('Loja fechada neste dia');
        return res.json({ available_slots: [], reason: 'Loja fechada neste dia' });
      }

      // Buscar agendamentos ja marcados neste dia
      const existingAppointments = await Appointment.findAll({
        where: {
          store_id,
          appointment_date: date,
          status: { [Op.notIn]: ['cancelado'] },
        },
        attributes: ['appointment_time'],
      });

      const bookedTimes = existingAppointments.map((a) => a.appointment_time);
      console.log('Horarios ja reservados:', bookedTimes);

      // Gerar slots de horarios (a cada 30 minutos, por exemplo)
      const slots = [];
      const [startHour, startMinute] = schedule.start_time.split(':').map(Number);
      const [endHour, endMinute] = schedule.end_time.split(':').map(Number);

      console.log('Gerando slots de', startHour + ':' + startMinute, 'ate', endHour + ':' + endMinute);

      let currentHour = startHour;
      let currentMinute = startMinute;

      while (currentHour < endHour || (currentHour === endHour && currentMinute < endMinute)) {
        const timeSlot = `${String(currentHour).padStart(2, '0')}:${String(currentMinute).padStart(2, '0')}:00`;

        // Verificar se nao esta reservado
        if (!bookedTimes.includes(timeSlot)) {
          slots.push(timeSlot);
        }

        // Avancar 30 minutos
        currentMinute += 30;
        if (currentMinute >= 60) {
          currentMinute = 0;
          currentHour += 1;
        }
      }

      console.log('Total de slots gerados:', slots.length);
      console.log('Primeiros slots:', slots.slice(0, 5));

      return res.json({ available_slots: slots });
    } catch (err) {
      console.error('Erro ao buscar horarios disponiveis:', err);
      return res.status(500).json({ error: 'Erro ao buscar horarios' });
    }
  },

  // ===================================================
  // OBTER CALENDARIO (dias disponiveis/bloqueados)
  // ===================================================
  async getAvailableCalendar(req, res) {
    try {
      const { store_id, month, year } = req.query;

      if (!store_id || !month || !year) {
        return res.status(400).json({ error: 'store_id, month e year sao obrigatorios' });
      }

      // Buscar horarios de funcionamento
      const schedules = await AvailabilitySchedule.findAll({
        where: { store_id, is_active: true },
      });

      const workingDays = schedules.map((s) => s.day_of_week);

      // Calcular próximo mês corretamente (lidar com dezembro -> janeiro do próximo ano)
      const currentMonth = parseInt(month);
      const currentYear = parseInt(year);
      const nextMonth = currentMonth === 12 ? 1 : currentMonth + 1;
      const nextYear = currentMonth === 12 ? currentYear + 1 : currentYear;

      // Buscar datas bloqueadas
      const blockedDates = await BlockedDate.findAll({
        where: {
          store_id,
          date: {
            [Op.gte]: `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`,
            [Op.lt]: `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`,
          },
        },
      });

      const blockedDatesArray = blockedDates.map((d) => d.date);

      return res.json({
        working_days: workingDays,
        blocked_dates: blockedDatesArray,
      });
    } catch (err) {
      console.error('Erro ao buscar calendario:', err);
      return res.status(500).json({ error: 'Erro ao buscar calendario' });
    }
  },
};
