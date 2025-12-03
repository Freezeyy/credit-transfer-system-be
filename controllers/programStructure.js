const m = require('../models');
const helper = require('../helper');
const { ROLE_IDS } = require('../constants/roles');

const { ProgramStructure, ProgramCourse } = m;

function isCoordinator(req) {
  return req.user.RoleId === ROLE_IDS.PROGRAM_COORDINATOR;
}

function isAdmin(req) {
  return req.user.RoleId === ROLE_IDS.ADMINISTRATOR;
}

function ensureCoordinatorOrAdmin(req, res) {
  if (!isCoordinator(req) && !isAdmin(req)) {
    res.status(403).json({ error: 'Only program coordinators or admins can perform this action' });
    return false;
  }
  return true;
}

function resolveProgramCode(req, res, { allowAdminBody = false } = {}) {
  if (isCoordinator(req)) {
    if (!req.user.program_code) {
      res.status(400).json({ error: 'Coordinator profile is missing program_code' });
      return null;
    }
    return req.user.program_code;
  }
  if (allowAdminBody && isAdmin(req)) {
    if (!req.body.program_code) {
      res.status(400).json({ error: 'program_code is required' });
      return null;
    }
    return req.body.program_code;
  }
  return null;
}

async function attachCourses(structure) {
  const data = structure.toJSON();
  const courses = await ProgramCourse.findAll({
    where: { ProgramStructureId: structure.id },
    order: [['code', 'ASC']],
  });
  return { ...data, courses };
}

async function create(req, res) {
  if (!ensureCoordinatorOrAdmin(req, res)) return;

  const {
    description,
    courses: coursesRaw,
  } = req.body;

  const programCode = resolveProgramCode(req, res, { allowAdminBody: true });
  if (!programCode) return;

  const file = (req.files || []).find((f) => f.fieldname === 'program_structure') || (req.files || [])[0];
  const courses = helper.parseJsonField(coursesRaw) || [];

  try {
    const existing = await ProgramStructure.findOne({ where: { program_code: programCode } });
    if (!existing && !file) {
      res.status(400).json({ error: 'Program structure PDF is required for new uploads' });
      return;
    }

    let structure = existing;
    const payload = {
      description,
      uploaded_by: req.user.id,
      uploaded_at: new Date(),
    };
    if (file) payload.pdf_path = helper.saveUploadedFile(file, 'program-structures');

    if (structure) {
      await structure.update(payload);
    } else {
      structure = await ProgramStructure.create({
        program_code: programCode,
        description,
        pdf_path: payload.pdf_path,
        uploaded_by: req.user.id,
        uploaded_at: payload.uploaded_at,
      });
    }

    if (Array.isArray(courses) && courses.length) {
      const mapped = courses.map((course) => ({
        ProgramStructureId: structure.id,
        code: course.code,
        name: course.name,
        credits: course.credits,
        transfer_notes: course.transfer_notes,
        allow_transfer: course.allow_transfer !== false,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      await ProgramCourse.bulkCreate(mapped);
    }

    res.status(201).json({ data: await attachCourses(structure) });
  } catch (error) {
    res.status(500).json({ error });
  }
}

async function update(req, res) {
  if (!ensureCoordinatorOrAdmin(req, res)) return;

  const { id } = req.params;
  const file = (req.files || []).find((f) => f.fieldname === 'program_structure');
  const {
    description,
  } = req.body;

  try {
    const structure = await ProgramStructure.findByPk(id);
    if (!structure) {
      res.status(404).json({ error: 'Program structure not found' });
      return;
    }
    if (isCoordinator(req) && structure.program_code !== req.user.program_code) {
      res.status(403).json({ error: 'You are not allowed to modify this program structure' });
      return;
    }
    const payload = {};
    if (description) payload.description = description;
    if (file) payload.pdf_path = helper.saveUploadedFile(file, 'program-structures');
    payload.updatedAt = new Date();

    await structure.update(payload);
    res.json({ data: await attachCourses(structure) });
  } catch (error) {
    res.status(500).json({ error });
  }
}

async function upsertCourses(req, res) {
  if (!ensureCoordinatorOrAdmin(req, res)) return;

  const { id } = req.params;
  const courses = helper.parseJsonField(req.body.courses) || req.body.courses;

  if (!Array.isArray(courses)) {
    res.status(400).json({ error: 'courses must be an array' });
    return;
  }

  try {
    const structure = await ProgramStructure.findByPk(id);
    if (!structure) {
      res.status(404).json({ error: 'Program structure not found' });
      return;
    }
    if (isCoordinator(req) && structure.program_code !== req.user.program_code) {
      res.status(403).json({ error: 'You are not allowed to modify this program structure' });
      return;
    }

    await ProgramCourse.destroy({ where: { ProgramStructureId: id } });
    if (courses.length) {
      await ProgramCourse.bulkCreate(courses.map((course) => ({
        ProgramStructureId: Number(id),
        code: course.code,
        name: course.name,
        credits: course.credits,
        transfer_notes: course.transfer_notes,
        allow_transfer: course.allow_transfer !== false,
        createdAt: new Date(),
        updatedAt: new Date(),
      })));
    }

    res.json({ data: await attachCourses(structure) });
  } catch (error) {
    res.status(500).json({ error });
  }
}

async function list(req, res) {
  const { program_code: programCode } = req.query;
  const where = {};
  if (programCode) where.program_code = programCode;

  try {
    const structures = await ProgramStructure.findAll({
      where,
      order: [['updatedAt', 'DESC']],
      include: [{ model: ProgramCourse, as: 'courses' }],
    });
    res.json({ data: structures });
  } catch (error) {
    res.status(500).json({ error });
  }
}

module.exports = {
  create,
  update,
  upsertCourses,
  list,
};

