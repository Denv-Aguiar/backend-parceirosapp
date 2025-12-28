const { Appointment, Service, Store, ClientUser, AvailabilitySchedule, BlockedDate } = require('../models');
const { Op } = require('sequelize');

module.exports = {
  // ===================================================
  // LISTAR AGENDAMENTOS DA LOJA
  // ===================================================
  async listAppointments(req, res) {
    try {
      const storeId = req.storeId;
      const { status, date, period } = req.query;

      const where = { store_id: storeId };

      // Filtro por status
      if (status) {
        where.status = status;
      }

      // Filtro por data especifica
      if (date) {
        where.appointment_date = date;
      }

      // Filtro por periodo
      if (period === 'today') {
        where.appointment_date = new Date().toISOString().split('T')[0];
      } else if (period === 'week') {
        const today = new Date();
        const nextWeek = new Date(today);
        nextWeek.setDate(today.getDate() + 7);
        where.appointment_date = {
          [Op.between]: [today.toISOString().split('T')[0], nextWeek.toISOString().split('T')[0]],
        };
      } else if (period === 'month') {
        const today = new Date();
        const nextMonth = new Date(today);
        nextMonth.setMonth(today.getMonth() + 1);
        where.appointment_date = {
          [Op.between]: [today.toISOString().split('T')[0], nextMonth.toISOString().split('T')[0]],
        };
      }

      const appointments = await Appointment.findAll({
        where,
        include: [
          {
            model: Service,
            as: 'service',
            attributes: ['id', 'name', 'price', 'duration_minutes'],
          },
          {
            model: ClientUser,
            as: 'client',
            attributes: ['id', 'name', 'email', 'phone', 'profile_image'],
          },
        ],
        order: [
          ['appointment_date', 'ASC'],
          ['appointment_time', 'ASC'],
        ],
      });

      // Mapear os dados para o formato esperado pelo frontend
      const formattedAppointments = appointments.map(apt => ({
        id: apt.id,
        client_name: apt.client?.name || 'Cliente',
        client_phone: apt.client?.phone || '',
        client_email: apt.client?.email || '',
        client_photo_url: apt.client?.profile_image || null,
        service: apt.service,
        appointment_date: apt.appointment_date,
        appointment_time: apt.appointment_time,
        status: apt.status,
        notes: apt.notes,
        cancellation_reason: apt.cancellation_reason,
      }));

      return res.json({ appointments: formattedAppointments });
    } catch (err) {
      console.error('Erro ao listar agendamentos:', err);
      return res.status(500).json({ error: 'Erro ao listar agendamentos' });
    }
  },

  // ===================================================
  // BUSCAR AGENDAMENTO POR ID
  // ===================================================
  async getAppointment(req, res) {
    try {
      const { id } = req.params;
      const storeId = req.storeId;

      const appointment = await Appointment.findOne({
        where: { id, store_id: storeId },
        include: [
          {
            model: Service,
            as: 'service',
          },
          {
            model: ClientUser,
            as: 'client',
            attributes: ['id', 'name', 'email', 'phone', 'profile_image'],
          },
        ],
      });

      if (!appointment) {
        return res.status(404).json({ error: 'Agendamento nao encontrado' });
      }

      return res.json({ appointment });
    } catch (err) {
      console.error('Erro ao buscar agendamento:', err);
      return res.status(500).json({ error: 'Erro ao buscar agendamento' });
    }
  },

  // ===================================================
  // ATUALIZAR STATUS DO AGENDAMENTO
  // ===================================================
  async updateStatus(req, res) {
    try {
      const { id } = req.params;
      const storeId = req.storeId;
      const { status, cancellation_reason } = req.body;

      const validStatuses = ['pendente', 'confirmado', 'em-andamento', 'concluido', 'cancelado', 'nao-compareceu'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Status invalido' });
      }

      const appointment = await Appointment.findOne({
        where: { id, store_id: storeId },
      });

      if (!appointment) {
        return res.status(404).json({ error: 'Agendamento nao encontrado' });
      }

      await appointment.update({
        status,
        cancellation_reason: status === 'cancelado' ? cancellation_reason : null,
      });

      return res.json({ appointment });
    } catch (err) {
      console.error('Erro ao atualizar status:', err);
      return res.status(500).json({ error: 'Erro ao atualizar status' });
    }
  },

  // ===================================================
  // LISTAR CLIENTES DA LOJA (que ja agendaram)
  // ===================================================
  async listClients(req, res) {
    try {
      const storeId = req.storeId;

      // Buscar todos os clientes que ja agendaram nesta loja
      const appointments = await Appointment.findAll({
        where: { store_id: storeId },
        include: [
          {
            model: ClientUser,
            as: 'client',
            attributes: ['id', 'name', 'email', 'phone', 'profile_image'],
          },
        ],
        attributes: ['client_id'],
        group: ['client_id'],
      });

      // Extrair clientes unicos
      const clientIds = [...new Set(appointments.map((a) => a.client_id))];

      const clients = await ClientUser.findAll({
        where: { id: { [Op.in]: clientIds } },
        attributes: ['id', 'name', 'email', 'phone', 'profile_image', 'created_at'],
        order: [['name', 'ASC']],
      });

      // Adicionar quantidade de agendamentos por cliente
      const clientsWithStats = await Promise.all(
        clients.map(async (client) => {
          const totalAppointments = await Appointment.count({
            where: { store_id: storeId, client_id: client.id },
          });

          const lastAppointment = await Appointment.findOne({
            where: { store_id: storeId, client_id: client.id },
            order: [['appointment_date', 'DESC'], ['appointment_time', 'DESC']],
            attributes: ['appointment_date', 'appointment_time'],
          });

          return {
            ...client.toJSON(),
            total_appointments: totalAppointments,
            last_appointment: lastAppointment ? {
              date: lastAppointment.appointment_date,
              time: lastAppointment.appointment_time,
            } : null,
          };
        })
      );

      return res.json({ clients: clientsWithStats });
    } catch (err) {
      console.error('Erro ao listar clientes:', err);
      return res.status(500).json({ error: 'Erro ao listar clientes' });
    }
  },

  // ===================================================
  // GERENCIAR DISPONIBILIDADE (Horarios da loja)
  // ===================================================
  async getAvailability(req, res) {
    try {
      const storeId = req.storeId;

      const schedules = await AvailabilitySchedule.findAll({
        where: { store_id: storeId },
        order: [['day_of_week', 'ASC']],
      });

      return res.json({ schedules });
    } catch (err) {
      console.error('Erro ao buscar disponibilidade:', err);
      return res.status(500).json({ error: 'Erro ao buscar disponibilidade' });
    }
  },

  async setAvailability(req, res) {
    try {
      const storeId = req.storeId;
      const { schedules } = req.body; // Array de { day_of_week, start_time, end_time }

      if (!Array.isArray(schedules)) {
        return res.status(400).json({ error: 'Schedules deve ser um array' });
      }

      // Deletar schedules antigos
      await AvailabilitySchedule.destroy({ where: { store_id: storeId } });

      // Criar novos schedules
      const newSchedules = await Promise.all(
        schedules.map((s) =>
          AvailabilitySchedule.create({
            store_id: storeId,
            day_of_week: s.day_of_week,
            start_time: s.start_time,
            end_time: s.end_time,
            is_active: true,
          })
        )
      );

      return res.json({ schedules: newSchedules });
    } catch (err) {
      console.error('Erro ao definir disponibilidade:', err);
      return res.status(500).json({ error: 'Erro ao definir disponibilidade' });
    }
  },

  // ===================================================
  // GERENCIAR DATAS BLOQUEADAS
  // ===================================================
  async getBlockedDates(req, res) {
    try {
      const storeId = req.storeId;

      const blockedDates = await BlockedDate.findAll({
        where: { store_id: storeId },
        order: [['date', 'ASC']],
      });

      return res.json({ blocked_dates: blockedDates });
    } catch (err) {
      console.error('Erro ao buscar datas bloqueadas:', err);
      return res.status(500).json({ error: 'Erro ao buscar datas bloqueadas' });
    }
  },

  async addBlockedDate(req, res) {
    try {
      const storeId = req.storeId;
      const { date, reason } = req.body;

      if (!date) {
        return res.status(400).json({ error: 'Data e obrigatoria' });
      }

      const blockedDate = await BlockedDate.create({
        store_id: storeId,
        date,
        reason,
      });

      return res.status(201).json({ blocked_date: blockedDate });
    } catch (err) {
      console.error('Erro ao adicionar data bloqueada:', err);
      return res.status(500).json({ error: 'Erro ao adicionar data bloqueada' });
    }
  },

  async removeBlockedDate(req, res) {
    try {
      const { id } = req.params;
      const storeId = req.storeId;

      const blockedDate = await BlockedDate.findOne({
        where: { id, store_id: storeId },
      });

      if (!blockedDate) {
        return res.status(404).json({ error: 'Data bloqueada nao encontrada' });
      }

      await blockedDate.destroy();

      return res.json({ message: 'Data bloqueada removida com sucesso' });
    } catch (err) {
      console.error('Erro ao remover data bloqueada:', err);
      return res.status(500).json({ error: 'Erro ao remover data bloqueada' });
    }
  },
};
