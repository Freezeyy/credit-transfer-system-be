# Postman Testing Guide for Credit Transfer Application API

## Prerequisites
1. Run migrations: `npx sequelize-cli db:migrate`
2. Get authentication token by logging in as a student/coordinator

---

## 1. Create Draft Application (Save for Later)

**Endpoint**: `POST /api/credit-applications`

**Headers**:
```
Authorization: Bearer <student_token>
```

**⚠️ IMPORTANT**: Use `form-data` (NOT `raw` JSON). In Postman:
1. Click the **Body** tab
2. Select **form-data** (NOT raw/json)
3. Add your fields below

**Fields**:

| Key | Type | Value | Description |
|-----|------|-------|-------------|
| `programCode` | Text | `BSE` | Program code |
| `status` | Text | `draft` | **Required** - set to "draft" |
| `mappings` | Text | See JSON below | Application mappings as JSON string |
| `syllabus` | File | (upload file) | **Important**: For multiple files, use DIFFERENT field names |
| `syllabus_1` | File | (upload file 2) | Use unique field names: `syllabus_0`, `syllabus_1`, `file1`, `file2`, etc. |

**⚠️ CRITICAL**: When uploading multiple files in Postman form-data:
- **DO NOT** use the same field name multiple times (Postman may overwrite them)
- **DO** use different field names: `syllabus`, `syllabus_1`, `file1`, `file2`, etc.
- Files are matched by **order** (first file → first pastSubject, second file → second pastSubject)

**mappings JSON** (paste as **Text** in the `mappings` field):
```json
[
  {
    "currentSubject": "Discrete Mathematics",
    "pastSubjects": [
      {
        "code": "DM101",
        "name": "Intro Discrete",
        "grade": "A",
        "syllabus": "discrete.pdf"
      }
    ]
  }
]
```

**Important Notes**:
- **Files are matched by order**: Upload files in the same order as `pastSubjects` appear in your mappings
- Use any field name you want (e.g., `syllabus`, `file`, `syllabus_0`, etc.) - it doesn't matter!
- The `syllabus` value in JSON is just for reference - files are matched by index/order
- For drafts, files are optional (can be added later)

---

## 2. Submit Application Immediately (Not Draft)

**Endpoint**: `POST /api/credit-applications`

**Headers**:
```
Authorization: Bearer <student_token>
```

**Body Type**: `form-data`

**Fields**:

| Key | Type | Value |
|-----|------|-------|
| `programCode` | Text | `BSE` |
| `coordinatorId` | Text | `2` (PC user ID) |
| `mappings` | Text | See JSON below |
| `syllabus` | File | (upload file 1) |
| `syllabus` | File | (upload file 2) |
| `syllabus` | File | (upload file 3) |

**Note**: You can use the same field name `syllabus` multiple times, or use different names like `file`, `syllabus_0`, etc. Files are matched by **order**.

**mappings JSON**:
```json
[
  {
    "currentSubject": "Discrete Mathematics",
    "pastSubjects": [
      {
        "code": "DM101",
        "name": "Intro Discrete",
        "grade": "A",
        "syllabus": "discrete.pdf"
      }
    ]
  },
  {
    "currentSubject": "Math",
    "pastSubjects": [
      {
        "code": "bw12",
        "name": "mathematics",
        "grade": "A",
        "syllabus": "math.pdf"
      },
      {
        "code": "bq22",
        "name": "discrete",
        "grade": "A",
        "syllabus": "discrete.pdf"
      }
    ]
  }
]
```

**Note**: `coordinatorId` is required for non-draft submissions. Get the PC's user ID from the users table.

---

## 3. Update Draft Application

**Endpoint**: `PATCH /api/credit-applications/:id/draft`

**Headers**:
```
Authorization: Bearer <student_token>
```

**URL Params**: Replace `:id` with the application ID

**Body Type**: `form-data`

**Fields**:

| Key | Type | Value |
|-----|------|-------|
| `programCode` | Text | `BSE` (optional, if changing program) |
| `mappings` | Text | Updated mappings JSON (replaces all previous) |
| `discrete.pdf` | File | (upload new/updated files) |
| `programming.pdf` | File | (upload new/updated files) |

**To Submit Draft**: Add field `submit` = `true` and `coordinatorId` = `<PC user ID>`

---

## 4. View My Applications

**Endpoint**: `GET /api/credit-applications/mine`

**Headers**:
```
Authorization: Bearer <student_token>
```

**Response**: Returns all applications (drafts and submitted) for the student

---

## 5. View Coordinator Inbox

**Endpoint**: `GET /api/credit-applications/inbox?status=pending`

**Headers**:
```
Authorization: Bearer <coordinator_token>
```

**Query Params**:
- `status` (optional): `pending`, `under_review`, `awaiting_sme`, etc.

---

## 6. Approve/Reject Application (Coordinator)

**Endpoint**: `PATCH /api/credit-applications/:id`

**Headers**:
```
Authorization: Bearer <coordinator_token>
Content-Type: application/json
```

**Body** (JSON):
```json
{
  "status": "approved",
  "notes": "All documents verified. Credit transfer approved."
}
```

**Status Options**: `approved`, `rejected`, `under_review`, `awaiting_sme`, `cancelled`

---

## File Upload Tips for Postman

### Simple Approach (Recommended)
- **Files are matched by order** - upload files in the same order as `pastSubjects` appear in your mappings
- **Field names don't matter** - use any name you want: `syllabus`, `file`, `syllabus_0`, `document`, etc.
- **Example**: If your mappings have 3 pastSubjects, upload 3 files in the same order

### Example with Multiple Files
If your mappings look like:
```json
[
  {
    "currentSubject": "Math",
    "pastSubjects": [
      { "code": "M101", "name": "Algebra", "syllabus": "any-name.pdf" },
      { "code": "M102", "name": "Calculus", "syllabus": "any-name.pdf" }
    ]
  },
  {
    "currentSubject": "Physics",
    "pastSubjects": [
      { "code": "P101", "name": "Mechanics", "syllabus": "any-name.pdf" }
    ]
  }
]
```

Upload 3 files in this order:
1. First file → matches first pastSubject (Algebra)
2. Second file → matches second pastSubject (Calculus)  
3. Third file → matches third pastSubject (Mechanics)

Field names can all be `syllabus` or different - it doesn't matter!

---

## Example: Complete Draft with Multiple Subjects

**Endpoint**: `POST /api/credit-applications`

**Form Data**:
```
programCode: BSE
status: draft
mappings: [{"currentSubject":"Physics","pastSubjects":[{"code":"bg23","name":"physics","grade":"A","syllabus":"physics.pdf"}]},{"currentSubject":"Math","pastSubjects":[{"code":"bw12","name":"mathematics","grade":"A","syllabus":"math.pdf"},{"code":"bq22","name":"discrete","grade":"A","syllabus":"discrete.pdf"}]}]
syllabus: [FILE 1 - for physics]
syllabus: [FILE 2 - for mathematics]
syllabus: [FILE 3 - for discrete]
```

**Note**: The `syllabus` values in JSON (`"physics.pdf"`, `"math.pdf"`, etc.) are just for reference. Files are matched by **order**:
- File 1 → first pastSubject (physics)
- File 2 → second pastSubject (mathematics)
- File 3 → third pastSubject (discrete)

You can use any field name - `syllabus`, `file`, `document`, etc. - it doesn't matter!

---

## Troubleshooting

### Issue: "Only first file is used for all pastSubjects"

**Cause**: Files might not be uploaded correctly, or you're using JSON instead of form-data.

**Solution**:
1. ✅ Make sure you're using **form-data** (NOT raw JSON) in Postman
2. ✅ Upload files as **File** type (not Text) in Postman
3. ✅ Upload files in the **same order** as pastSubjects appear in mappings
4. ✅ Check that you uploaded the correct number of files (one per pastSubject)

**Example Postman Setup**:
```
Body → form-data (NOT raw/json)
├─ programCode: Text → "BSE"
├─ status: Text → "draft"  
├─ mappings: Text → [your JSON]
├─ syllabus: File → [Select File 1] ← First pastSubject
└─ syllabus: File → [Select File 2] ← Second pastSubject
```

**Note**: The `syllabus` value in your JSON (`"discrete.pdf"`) is just for reference - it doesn't need to match the filename or field name!

