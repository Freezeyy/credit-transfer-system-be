const { Op } = require('sequelize');
const m = require('../models');
const { ROLE_IDS } = require('../constants/roles');

const { Appointment, User } = m;
const { STATUSES } = Appointment;

const ACTIVE_STATUSES = [STATUSES.PENDING, STATUSES.APPROVED];

function isStudent(req) {
  return req.user.RoleId === ROLE_IDS.STUDENT;
}

function isCoordinator(req) {
  return req.user.RoleId === ROLE_IDS.PROGRAM_COORDINATOR;
}

function isAdmin(req) {
  return req.user.RoleId === ROLE_IDS.ADMINISTRATOR;
}

function parseDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

async function validateCoordinator(coordinatorId) {
  return User.findOne({
    where: {
      id: coordinatorId,
      RoleId: ROLE_IDS.PROGRAM_COORDINATOR,
    },
    attributes: ['id', 'name', 'email'],
  });
}

async function create(req, res) {
  if (!isStudent(req)) {
    res.status(403).json({ error: 'Only students can book appointments' });
    return;
  }

  const {
    coordinatorId, requestedStart, requestedEnd, reason,
  } = req.body;

  if (!coordinatorId || !requestedStart || !requestedEnd) {
    res.status(400).json({ error: 'coordinatorId, requestedStart and requestedEnd are required' });
    return;
  }

  const start = parseDate(requestedStart);
  const end = parseDate(requestedEnd);

  if (!start || !end || start >= end) {
    res.status(400).json({ error: 'Invalid date range' });
    return;
  }

  const coordinator = await validateCoordinator(coordinatorId);
  if (!coordinator) {
    res.status(404).json({ error: 'Coordinator not found' });
    return;
  }

  const activeAppointment = await Appointment.findOne({
    where: {
      StudentId: req.user.id,
      status: { [Op.in]: ACTIVE_STATUSES },
      requestedEnd: { [Op.gte]: new Date() },
    },
  });

  if (activeAppointment) {
    res.status(409).json({ error: 'You already have an active appointment' });
    return;
  }

  try {
    const appointment = await Appointment.create({
      StudentId: req.user.id,
      CoordinatorId: coordinatorId,
      requestedStart: start,
      requestedEnd: end,
      status: STATUSES.PENDING,
      reason,
    });
    res.status(201).json({ data: appointment });
  } catch (error) {
    res.status(500).json({ error });
  }
}

async function mine(req, res) {
  if (!isStudent(req)) {
    res.status(403).json({ error: 'Only students can view their appointments' });
    return;
  }

  const { status } = req.query;
  const where = { StudentId: req.user.id };
  if (status) {
    where.status = status;
  }
  
  try {
    const appointments = await Appointment.findAll({
      where,
      include: [{ model: User, as: 'coordinator', attributes: ['id', 'name', 'email'] }],
      order: [['requestedStart', 'DESC']],
    });
    res.json({ data: appointments });
  } catch (error) {
    res.status(500).json({ error });
  }
}

async function inbox(req, res) {
  if (!isCoordinator(req)) {
    res.status(403).json({ error: 'Only program coordinators can view inbox' });
    return;
  }

  const { status } = req.query;
  const where = { CoordinatorId: req.user.id };
  if (status) {
    where.status = status;
  }

  try {
    const appointments = await Appointment.findAll({
      where,
      include: [{ model: User, as: 'student', attributes: ['id', 'name', 'email'] }],
      order: [['requestedStart', 'ASC']],
    });
    res.json({ data: appointments });
  } catch (error) {
    res.status(500).json({ error });
  }
}

async function updateStatus(req, res) {
  if (!isCoordinator(req) && !isAdmin(req)) {
    res.status(403).json({ error: 'Only program coordinators or admins can update appointments' });
    return;
  }

  const { status, notes } = req.body;
  const { id } = req.params;

  if (!status || !Object.values(STATUSES).includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }

  try {
    const appointment = await Appointment.findByPk(id);
    if (!appointment) {
      res.status(404).json({ error: 'Appointment not found' });
      return;
    }

    if (!isAdmin(req) && appointment.CoordinatorId !== req.user.id) {
      res.status(403).json({ error: 'You are not assigned to this appointment' });
      return;
    }

    await appointment.update({
      status,
      notes,
      decisionBy: req.user.id,
      decisionAt: new Date(),
    });

    res.json({ data: appointment });
  } catch (error) {
    res.status(500).json({ error });
  }
}

async function cancel(req, res) {
  if (!isStudent(req)) {
    res.status(403).json({ error: 'Only students can cancel their appointments' });
    return;
  }

  const { id } = req.params;
  try {
    const appointment = await Appointment.findOne({
      where: {
        id,
        StudentId: req.user.id,
      },
    });

    if (!appointment) {
      res.status(404).json({ error: 'Appointment not found' });
      return;
    }

    if (![STATUSES.PENDING, STATUSES.APPROVED].includes(appointment.status)) {
      res.status(400).json({ error: 'Only pending or approved appointments can be cancelled' });
      return;
    }

    await appointment.update({
      status: STATUSES.CANCELLED,
      notes: req.body.notes || appointment.notes,
      decisionBy: req.user.id,
      decisionAt: new Date(),
    });

    res.json({ data: appointment });
  } catch (error) {
    res.status(500).json({ error });
  }
}

module.exports = {
  create,
  mine,
  inbox,
  updateStatus,
  cancel,
};

