const { Op } = require('sequelize');
const m = require('../models');
const helper = require('../helper');
const { ROLE_IDS } = require('../constants/roles');

const {
  CreditTransferApplication,
  ApplicationSubject,
  ApplicationPastSubject,
  User,
  ProgramStructure,
} = m;

const { STATUSES } = CreditTransferApplication;
const { STATUSES: SUBJECT_STATUSES } = ApplicationSubject;

function isStudent(req) {
  return req.user.RoleId === ROLE_IDS.STUDENT;
}

function isCoordinator(req) {
  return req.user.RoleId === ROLE_IDS.PROGRAM_COORDINATOR;
}

function isAdmin(req) {
  return req.user.RoleId === ROLE_IDS.ADMINISTRATOR;
}

function buildFileArray(files = []) {
  // Convert files to a simple array, handling both array and object formats
  if (Array.isArray(files)) {
    // Already an array - filter to ensure valid file objects
    const result = files.filter(item => item && (item.buffer || item.originalname));
    console.log('[buildFileArray] Input was array, returning', result.length, 'files');
    return result;
  }
  if (typeof files === 'object' && files !== null) {
    // If it's an object, we need to flatten it properly
    // Multer can return: { fieldname: [file1, file2] } or { fieldname: file1 }
    const result = [];
    Object.keys(files).forEach((key) => {
      const value = files[key];
      if (Array.isArray(value)) {
        // Multiple files with same field name
        console.log(`[buildFileArray] Found array for key "${key}" with ${value.length} files`);
        value.forEach(file => {
          if (file && (file.buffer || file.originalname)) {
            result.push(file);
          }
        });
      } else if (value && (value.buffer || value.originalname)) {
        // Single file
        console.log(`[buildFileArray] Found single file for key "${key}"`);
        result.push(value);
      } else {
        console.log(`[buildFileArray] Skipping invalid value for key "${key}":`, typeof value);
      }
    });
    console.log('[buildFileArray] Returning', result.length, 'files from object');
    return result;
  }
  console.log('[buildFileArray] Input was neither array nor object, returning empty array');
  return [];
}

async function validateCoordinator(coordinatorId) {
  if (!coordinatorId) return null;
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
    res.status(403).json({ error: 'Only students can submit applications' });
    return;
  }

  const {
    programCode,
    coordinatorId,
    mappings: mappingsRaw,
    status: requestedStatus,
  } = req.body;

  if (!programCode || (!coordinatorId && requestedStatus !== STATUSES.DRAFT)) {
    res.status(400).json({ error: 'programCode and coordinatorId are required' });
    return;
  }

  const mappings = helper.parseJsonField(mappingsRaw) || mappingsRaw;
  if (!Array.isArray(mappings) || !mappings.length) {
    res.status(400).json({ error: 'mappings must be a non-empty array' });
    return;
  }

  let coordinator;
  if (coordinatorId) {
    coordinator = await validateCoordinator(coordinatorId);
    if (!coordinator) {
      res.status(404).json({ error: 'Coordinator not found' });
      return;
    }
  }

  const structure = await ProgramStructure.findOne({ where: { program_code: programCode } });
  if (!structure) {
    res.status(404).json({ error: 'Program structure not found for provided code' });
    return;
  }

  // VALIDATION 1: Check for duplicate current_subject in mappings
  const currentSubjects = mappings.map(m => m.currentSubject);
  const uniqueCurrentSubjects = new Set(currentSubjects);
  if (currentSubjects.length !== uniqueCurrentSubjects.size) {
    res.status(400).json({ error: 'Duplicate current subjects found in mappings' });
    return;
  }

  // VALIDATION 2: Check for duplicate current_subject in existing applications
  const existingApplications = await CreditTransferApplication.findAll({
    where: {
      StudentId: req.user.id,
      program_code: programCode,
      status: { [Op.notIn]: ['rejected', 'cancelled'] },
    },
    include: [{
      model: ApplicationSubject,
      as: 'subjects',
      attributes: ['current_subject'],
    }],
  });

  const existingCurrentSubjects = existingApplications.flatMap(app => 
    app.subjects.map(s => s.current_subject)
  );

  const duplicateSubjects = currentSubjects.filter(subject => 
    existingCurrentSubjects.includes(subject)
  );

  if (duplicateSubjects.length > 0) {
    res.status(400).json({ 
      error: `You already have applications for: ${duplicateSubjects.join(', ')}` 
    });
    return;
  }

  // VALIDATION 3: Check for duplicate pastSubjects within each mapping
  for (const mapping of mappings) {
    if (mapping.pastSubjects && mapping.pastSubjects.length > 0) {
      const pastSubjectKeys = mapping.pastSubjects.map(ps => `${ps.code}-${ps.name}`);
      const uniquePastSubjects = new Set(pastSubjectKeys);
      
      if (pastSubjectKeys.length !== uniquePastSubjects.size) {
        res.status(400).json({ 
          error: `Duplicate past subjects found for ${mapping.currentSubject}` 
        });
        return;
      }
    }
  }

  // Collect all files in order - they'll be matched by index to pastSubjects
  // Log raw req.files structure first
  console.log('[UPDATE DRAFT] Raw req.files type:', Array.isArray(req.files) ? 'array' : typeof req.files);
  console.log('[UPDATE DRAFT] Raw req.files keys:', req.files ? Object.keys(req.files) : 'null/undefined');
  if (req.files && !Array.isArray(req.files)) {
    Object.keys(req.files).forEach(key => {
      console.log(`[UPDATE DRAFT] req.files["${key}"] type:`, Array.isArray(req.files[key]) ? 'array' : typeof req.files[key]);
      if (Array.isArray(req.files[key])) {
        console.log(`[UPDATE DRAFT] req.files["${key}"] length:`, req.files[key].length);
      }
    });
  }
  
  const fileArray = buildFileArray(req.files);
  
  // Debug: Log file array for troubleshooting
  console.log('[UPDATE DRAFT] Processed fileArray length:', fileArray.length);
  console.log('[UPDATE DRAFT] File details:', fileArray.map((f, idx) => ({ 
    index: idx,
    fieldname: f?.fieldname, 
    originalname: f?.originalname,
    size: f?.size,
    hasBuffer: !!f?.buffer
  })));
  
  let fileIndex = 0;

  try {
    const application = await CreditTransferApplication.create({
      StudentId: req.user.id,
      CoordinatorId: coordinatorId || null,
      program_code: programCode,
      status: requestedStatus === STATUSES.DRAFT ? STATUSES.DRAFT : STATUSES.PENDING,
      submittedAt: requestedStatus === STATUSES.DRAFT ? null : new Date(),
    });

    // Process mappings SEQUENTIALLY to avoid race condition with fileIndex across mappings
    const subjectRecords = [];
    for (const mapping of mappings) {
      const subject = await ApplicationSubject.create({
        ApplicationId: application.id,
        current_subject: mapping.currentSubject,
        status: SUBJECT_STATUSES.PENDING,
      });

      // Process pastSubjects SEQUENTIALLY to avoid race condition with fileIndex
      for (const pastSubject of (mapping.pastSubjects || [])) {
        // Match files by index order - files should be uploaded in the same order as pastSubjects
        const file = fileArray[fileIndex];
        
        // Debug logging
        if (process.env.APPLICATION_DEBUG === 'true') {
          console.log(`Processing pastSubject (fileIndex: ${fileIndex}):`, {
            code: pastSubject.code,
            name: pastSubject.name,
            hasFile: !!file,
            fileFieldname: file?.fieldname,
            fileOriginalname: file?.originalname,
          });
        }
        
        // For drafts, allow missing files (they can be added later via update)
        if (!file) {
          if (requestedStatus === STATUSES.DRAFT) {
            await ApplicationPastSubject.create({
              ApplicationSubjectId: subject.id,
              code: pastSubject.code,
              name: pastSubject.name,
              grade: pastSubject.grade,
              syllabus_path: null, // Will be updated when file is provided
            });
            fileIndex += 1; // Still increment to maintain order
            continue;
          }
          // For non-drafts, file is required
          throw new Error(
            `File not provided for past subject "${pastSubject.name}" (${pastSubject.code}). ` +
            `Please upload files in the same order as pastSubjects appear in your mappings. ` +
            `Received ${fileArray.length} files total, but need file at index ${fileIndex}.`
          );
        }
        
        // Validate it's actually a file object, not a string
        if (typeof file === 'string' || !file.buffer) {
          throw new Error(
            `Invalid file format for past subject "${pastSubject.name}". ` +
            `Please use multipart/form-data and upload actual files, not JSON strings.`
          );
        }
        
        const savedPath = helper.saveUploadedFile(file, 'syllabus');
        await ApplicationPastSubject.create({
          ApplicationSubjectId: subject.id,
          code: pastSubject.code,
          name: pastSubject.name,
          grade: pastSubject.grade,
          syllabus_path: savedPath,
        });
        fileIndex += 1; // IMPORTANT: Increment after each file is used
      }

      subjectRecords.push(subject);
    }

    res.status(201).json({
      data: {
        application,
        subjects: subjectRecords,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message || error });
  }
}

async function mine(req, res) {
  if (!isStudent(req)) {
    res.status(403).json({ error: 'Only students can view their applications' });
    return;
  }

  try {
    const applications = await CreditTransferApplication.findAll({
      where: { StudentId: req.user.id },
      include: [{
        model: ApplicationSubject,
        as: 'subjects',
        include: [{
          model: ApplicationPastSubject,
          as: 'pastSubjects',
        }],
      }, {
        model: User,
        as: 'coordinator',
        attributes: ['id', 'name', 'email'],
      }],
      order: [['submittedAt', 'DESC']],
    });
    res.json({ data: applications });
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
  if (status) where.status = status;

  try {
    const applications = await CreditTransferApplication.findAll({
      where,
      include: [{
        model: ApplicationSubject,
        as: 'subjects',
        include: [{
          model: ApplicationPastSubject,
          as: 'pastSubjects',
        }],
      }, {
        model: User,
        as: 'student',
        attributes: ['id', 'name', 'email'],
      }],
      order: [['submittedAt', 'ASC']],
    });
    res.json({ data: applications });
  } catch (error) {
    res.status(500).json({ error });
  }
}

async function updateStatus(req, res) {
  if (!isCoordinator(req) && !isAdmin(req)) {
    res.status(403).json({ error: 'Only coordinators or admins can update applications' });
    return;
  }

  const { id } = req.params;
  const { status, notes } = req.body;

  if (!status || !Object.values(STATUSES).includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }

  try {
    const application = await CreditTransferApplication.findByPk(id);
    if (!application) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }

    if (!isAdmin(req) && application.CoordinatorId !== req.user.id) {
      res.status(403).json({ error: 'You are not assigned to this application' });
      return;
    }

    await application.update({
      status,
      notes,
    });

    res.json({ data: application });
  } catch (error) {
    res.status(500).json({ error });
  }
}

async function summary(req, res) {
  if (!isCoordinator(req) && !isAdmin(req)) {
    res.status(403).json({ error: 'Access denied' });
    return;
  }

  try {
    const where = isAdmin(req) ? {} : { CoordinatorId: req.user.id };
    const counts = await CreditTransferApplication.findAll({
      where,
      attributes: ['status', [m.Sequelize.fn('COUNT', m.Sequelize.col('status')), 'total']],
      group: ['status'],
    });
    res.json({ data: counts });
  } catch (error) {
    res.status(500).json({ error });
  }
}

async function updateDraft(req, res) {
  if (!isStudent(req)) {
    res.status(403).json({ error: 'Only students can update drafts' });
    return;
  }

  const { id } = req.params;
  const {
    programCode,
    mappings: mappingsRaw,
    submit,
    coordinatorId,
  } = req.body;

  try {
    const application = await CreditTransferApplication.findByPk(id, {
      include: [{ model: ApplicationSubject, as: 'subjects', include: [{ model: ApplicationPastSubject, as: 'pastSubjects' }] }],
    });

    if (!application || application.StudentId !== req.user.id) {
      res.status(404).json({ error: 'Draft not found' });
      return;
    }
    if (application.status !== STATUSES.DRAFT) {
      res.status(400).json({ error: 'Only draft applications can be edited' });
      return;
    }

    if (programCode) application.program_code = programCode;

    const mappings = helper.parseJsonField(mappingsRaw) || mappingsRaw;
    const fileArray = buildFileArray(req.files);
    let fileIndex = 0;

    if (Array.isArray(mappings)) {
      // VALIDATION 1: Check for duplicate current_subject in mappings
      const currentSubjects = mappings.map(m => m.currentSubject);
      const uniqueCurrentSubjects = new Set(currentSubjects);
      if (currentSubjects.length !== uniqueCurrentSubjects.size) {
        res.status(400).json({ error: 'Duplicate current subjects found in mappings' });
        return;
      }

      // Note: When updating a draft, we allow the user to modify subjects freely.
      // The duplicate check against other applications is only enforced when creating new applications.
      // This allows users to update/replace files and modify their draft without restrictions.

      // VALIDATION 2: Check for duplicate pastSubjects within each mapping
      for (const mapping of mappings) {
        if (mapping.pastSubjects && mapping.pastSubjects.length > 0) {
          const pastSubjectKeys = mapping.pastSubjects.map(ps => `${ps.code}-${ps.name}`);
          const uniquePastSubjects = new Set(pastSubjectKeys);
          
          if (pastSubjectKeys.length !== uniquePastSubjects.size) {
            res.status(400).json({ 
              error: `Duplicate past subjects found for ${mapping.currentSubject}` 
            });
            return;
          }
        }
      }

      // Delete old subjects and create new ones
      await ApplicationPastSubject.destroy({
        where: { ApplicationSubjectId: { [Op.in]: application.subjects.map((s) => s.id) } },
      });
      await ApplicationSubject.destroy({ where: { ApplicationId: application.id } });

      // Process mappings SEQUENTIALLY
      // Files are matched only to pastSubjects that need new files
      // Frontend sends files in order for pastSubjects that have File objects
      let fileIndex = 0; // Tracks which file to use next (only increments when a file is used)
      
      for (const mapping of mappings) {
        const subject = await ApplicationSubject.create({
          ApplicationId: application.id,
          current_subject: mapping.currentSubject,
          status: SUBJECT_STATUSES.PENDING,
        });
        
        // Process pastSubjects SEQUENTIALLY
        for (const pastSubject of (mapping.pastSubjects || [])) {
          // Check if this pastSubject has an existing file
          // Try multiple matching strategies to handle various changes:
          // 1. Code + Name (exact match) - handles no changes or grade-only changes
          // 2. Code only - handles name changes
          // 3. Name only - handles code changes
          let existingPastSubject = application.subjects
            .flatMap(s => s.pastSubjects || [])
            .find(ps => ps.code === pastSubject.code && ps.name === pastSubject.name);
          
          // If not found by exact match, try by code only (handles name changes)
          if (!existingPastSubject) {
            existingPastSubject = application.subjects
              .flatMap(s => s.pastSubjects || [])
              .find(ps => ps.code === pastSubject.code);
          }
          
          // If still not found, try by name only (handles code changes)
          if (!existingPastSubject) {
            existingPastSubject = application.subjects
              .flatMap(s => s.pastSubjects || [])
              .find(ps => ps.name === pastSubject.name);
          }
          
          const existingFileName = existingPastSubject?.syllabus_path 
            ? existingPastSubject.syllabus_path.split("/").pop() 
            : null;
          
          // Determine if this pastSubject needs a new file
          // It needs a new file if:
          // 1. There's a syllabus value in JSON AND
          // 2. The syllabus value doesn't match the existing file name (or there's no existing file)
          const needsNewFile = pastSubject.syllabus && 
            pastSubject.syllabus !== existingFileName &&
            fileIndex < fileArray.length;
          
          let file = null;
          if (needsNewFile) {
            file = fileArray[fileIndex];
          }
          
          // Debug logging
          console.log(`[UPDATE DRAFT] Processing pastSubject:`, {
            currentSubject: mapping.currentSubject,
            code: pastSubject.code,
            name: pastSubject.name,
            syllabusInJson: pastSubject.syllabus,
            existingFileName,
            needsNewFile,
            fileIndex,
            totalFiles: fileArray.length,
            hasFile: !!file,
            fileOriginalname: file?.originalname,
            fileFieldname: file?.fieldname,
          });
          
          // If no new file needed, keep existing file
          // But we must have either a new file or an existing file - syllabus_path cannot be null
          if (!needsNewFile || !file) {
            // If we have an existing file path, use it
            if (existingPastSubject?.syllabus_path) {
              await ApplicationPastSubject.create({
                ApplicationSubjectId: subject.id,
                code: pastSubject.code,
                name: pastSubject.name,
                grade: pastSubject.grade,
                syllabus_path: existingPastSubject.syllabus_path,
              });
              continue;
            } else {
              // No existing file and no new file provided - this is an error for drafts too
              throw new Error(
                `No file provided for past subject "${pastSubject.name}" (${pastSubject.code}). ` +
                `Please provide a syllabus file or ensure the existing file is preserved.`
              );
            }
          }
          
          // Use the new file
          const savedPath = helper.saveUploadedFile(file, 'syllabus');
          await ApplicationPastSubject.create({
            ApplicationSubjectId: subject.id,
            code: pastSubject.code,
            name: pastSubject.name,
            grade: pastSubject.grade,
            syllabus_path: savedPath,
          });
          fileIndex += 1; // Only increment when a file is actually used
        }
      }
    }

    if (submit === 'true') {
      if (!coordinatorId) {
        res.status(400).json({ error: 'coordinatorId is required to submit draft' });
        return;
      }
      const coordinator = await validateCoordinator(coordinatorId);
      if (!coordinator) {
        res.status(404).json({ error: 'Coordinator not found' });
        return;
      }
      application.CoordinatorId = coordinatorId;
      application.status = STATUSES.PENDING;
      application.submittedAt = new Date();
    }

    await application.save();

    res.json({ data: application });
  } catch (error) {
    res.status(500).json({ error: error.message || error });
  }
}

module.exports = {
  create,
  mine,
  inbox,
  updateStatus,
  summary,
  updateDraft,
};

