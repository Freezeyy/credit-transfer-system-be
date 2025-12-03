# Frontend Fixes for Credit Transfer Application

## Problem
When updating a draft, files were being assigned to the wrong current subjects because:
1. All files were sent in a flat array regardless of which current subject they belonged to
2. Files from previous unsaved edits were being sent even when not needed
3. The order of files didn't match the order of pastSubjects within their respective current subjects

## Solution
Update the `prepareFormData` function in `ApplyCT.js` to:
1. Only send files for pastSubjects that have NEW File objects (not existing saved files)
2. Send files in the correct order matching the mappings structure
3. Track which files belong to which current subject

---

## How It Works Now

The backend now intelligently matches files by checking:
1. If a pastSubject has a `syllabus` value in the JSON
2. If that value is different from the existing saved file name
3. Only then assigns a file to that pastSubject

This means files are matched to the correct pastSubjects even when you only update one file!

## Updated `prepareFormData` Function

Replace the existing `prepareFormData` function in `ApplyCT.js` with this:

```javascript
const prepareFormData = (isDraft = false) => {
  const formData = new FormData();

  // Add program code
  formData.append("programCode", course);

  // Add status
  formData.append("status", isDraft ? "draft" : "submitted");

  // Add coordinator ID if submitting (not draft)
  if (!isDraft && coordinatorId) {
    formData.append("coordinatorId", coordinatorId);
  }

  // Prepare mappings JSON
  const mappings = tableData.map((row) => ({
    currentSubject: row.currentSubject,
    pastSubjects: row.pastSubjects.map((p) => ({
      code: p.code,
      name: p.name,
      grade: p.grade,
      // Include the filename for both new and existing files
      // For new files (File object), use the file name
      // For existing files (object with name property), use the name
      syllabus: p.syllabus 
        ? (p.syllabus instanceof File ? p.syllabus.name : p.syllabus.name)
        : null,
    })),
  }));

  formData.append("mappings", JSON.stringify(mappings));

  // Append files in the SAME ORDER as they appear in mappings
  // This ensures files are matched correctly to their respective current subjects
  tableData.forEach((row) => {
    row.pastSubjects.forEach((p) => {
      // Only append if it's a NEW File object (not an existing saved file)
      // Existing files are objects like { name: "filename.pdf" }
      // New files are File objects
      if (p.syllabus instanceof File) {
        // Use a unique field name to help with debugging, but backend matches by order
        formData.append("syllabus", p.syllabus);
      }
    });
  });

  return formData;
};
```

---

## Alternative: More Explicit File Tracking (Optional)

If you want even more control, you can use this version that tracks file indices:

```javascript
const prepareFormData = (isDraft = false) => {
  const formData = new FormData();

  // Add program code
  formData.append("programCode", course);

  // Add status
  formData.append("status", isDraft ? "draft" : "submitted");

  // Add coordinator ID if submitting (not draft)
  if (!isDraft && coordinatorId) {
    formData.append("coordinatorId", coordinatorId);
  }

  // Prepare mappings JSON and track which pastSubjects have new files
  const mappings = [];
  let fileIndex = 0;

  tableData.forEach((row) => {
    const pastSubjects = row.pastSubjects.map((p) => {
      const hasNewFile = p.syllabus instanceof File;
      
      return {
        code: p.code,
        name: p.name,
        grade: p.grade,
        syllabus: p.syllabus 
          ? (p.syllabus instanceof File ? p.syllabus.name : p.syllabus.name)
          : null,
        // Optional: track if this pastSubject has a new file
        _hasNewFile: hasNewFile,
      };
    });

    mappings.push({
      currentSubject: row.currentSubject,
      pastSubjects,
    });
  });

  formData.append("mappings", JSON.stringify(mappings));

  // Append files in the EXACT SAME ORDER as pastSubjects appear in mappings
  // This is critical: files must match the order of pastSubjects across all current subjects
  tableData.forEach((row) => {
    row.pastSubjects.forEach((p) => {
      // Only send NEW files (File objects), not existing saved files
      if (p.syllabus instanceof File) {
        formData.append("syllabus", p.syllabus);
        console.log(`[DEBUG] Appending file for ${row.currentSubject} -> ${p.name}:`, p.syllabus.name);
      }
    });
  });

  console.log(`[DEBUG] Total files to send:`, 
    tableData.flatMap(row => row.pastSubjects.filter(p => p.syllabus instanceof File)).length
  );

  return formData;
};
```

---

## Important: How File Matching Works

The backend now matches files intelligently:
1. **Checks if pastSubject needs a new file**: Compares the `syllabus` value in JSON with the existing saved filename
2. **Only assigns files to pastSubjects that need them**: If the filename matches the existing file, it keeps the existing file
3. **Files are used in order**: First file goes to first pastSubject that needs a new file, second file to second pastSubject that needs a new file, etc.

**Example**:
- Current Subject 1, PastSubject 1: Existing file "old-file.pdf", JSON has "old-file.pdf" → No new file needed, keeps existing
- Current Subject 2, PastSubject 1: Existing file "old-file2.pdf", JSON has "new-file.pdf" → Needs new file, gets first uploaded file ✅

## Key Changes Explained

### 1. File Detection
```javascript
// OLD: Sent all files regardless
if (p.syllabus) { ... }

// NEW: Only send NEW File objects
if (p.syllabus instanceof File) { ... }
```

**Why**: Existing saved files are objects like `{ name: "file.pdf" }`, not File objects. We only want to send newly uploaded files.

### 2. Filename in JSON
The `syllabus` field in the JSON mappings should contain:
- **For new files**: The actual filename of the uploaded File object (e.g., "Invoice Fareez.pdf")
- **For existing files**: The filename from the existing saved file (e.g., "1764749653446-Invoice_-_0001.pdf")

The backend compares these to determine if a new file is needed.

### 2. Order Preservation
Files are appended in the same order as `tableData` and `pastSubjects`, which matches the order in the `mappings` JSON. This ensures:
- First file → First pastSubject of first current subject
- Second file → Second pastSubject of first current subject (or first pastSubject of second current subject)
- And so on...

### 3. Debug Logging (Optional)
The alternative version includes console logs to help debug file ordering issues.

---

## Testing Checklist

After applying the fix, test these scenarios:

1. ✅ **Create new draft with multiple current subjects**
   - Add 2 current subjects, each with 1 pastSubject
   - Upload files for both
   - Save draft
   - Verify files are assigned correctly

2. ✅ **Update only one current subject**
   - Load existing draft with 2 current subjects
   - Only change the file for the second current subject's pastSubject
   - Save draft
   - Verify only the second current subject's file is updated

3. ✅ **Update multiple pastSubjects in one current subject**
   - Load existing draft
   - Update files for multiple pastSubjects in the same current subject
   - Save draft
   - Verify all files are assigned to the correct pastSubjects

4. ✅ **Add new pastSubject with file**
   - Load existing draft
   - Add a new pastSubject to an existing current subject
   - Upload a file for it
   - Save draft
   - Verify the new file is assigned correctly

---

## Additional Notes

- The backend matches files by **strict order** - first file goes to first pastSubject, second file to second pastSubject, etc.
- Files are matched **across all current subjects** in the order they appear in the `mappings` array
- If a pastSubject doesn't have a new file, the backend will keep the existing file (for drafts)
- Make sure to only send `File` objects, not file path strings or objects with `name` property

---

## If Issues Persist

If files are still being assigned incorrectly:

1. **Check the console logs** (if using the alternative version with debug logging)
2. **Verify file order**: Count how many `File` objects you're sending and ensure they match the order of pastSubjects in your mappings
3. **Check backend logs**: The backend now logs which file is being assigned to which pastSubject (when `APPLICATION_DEBUG=true`)

Example debug output to check:
```
[DEBUG] Appending file for Emerging Trends -> Trending Tech: file1.pdf
[DEBUG] Appending file for Linear Algebra -> MBMB: file2.pdf
[DEBUG] Total files to send: 2
```

This should match what the backend receives and processes.

